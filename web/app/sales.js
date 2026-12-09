// Phần Sales ghi lý do (FD-03): xác định vai trò, đọc báo cáo tuần đang mở, lưu lý do, nối tên Sales với tài khoản,
// mở quyền cho Sales (và thu quyền tuần trước), gửi tin Teams 1-1. Đặc tả: handoff/docs/SPEC-sales-ly-do-tren-web.md.
// Mọi lệnh gọi SharePoint đi qua g (createGraph) và workbook (createWorkbook) để thử được bằng bản giả.
import { createWorkbook } from "./workbook.js";
import { CodedError } from "./debtor.js";
import { parseReceivables, rowsForNames, salesmenIn, summaryFor, noticeHtml, historyRow } from "./receivables.js";

const SHEET = "Receivables";
const lc = (s) => String(s ?? "").trim().toLowerCase();
const pad = (n) => String(n).padStart(2, "0");
const stamp = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** Excel coi chữ bắt đầu bằng = + - @ là công thức: thêm dấu ' để giữ nguyên là chữ. */
const asText = (s) => (/^[=+\-@]/.test(s) ? `'${s}` : s);

/** Ai được cấp một quyền: email, id, tên đăng nhập. Chỉ quyền cấp cho đúng một người. */
function grantees(p) {
  const out = new Set();
  const u = p.grantedToV2?.user || p.grantedTo?.user;
  if (u?.email) out.add(lc(u.email));
  if (u?.id) out.add(lc(u.id));
  const login = p.grantedToV2?.siteUser?.loginName;
  if (login) out.add(lc(login.split("|").pop()));
  return out;
}

export class SalesDesk {
  /** me: kết quả g.me() (id, displayName, mail, userPrincipalName). */
  constructor(cfg, g, me, { workbook = createWorkbook, now = () => new Date() } = {}) {
    this.sp = cfg.sharepoint;
    this.d = cfg.sharepoint.debtor;
    this.f = cfg.sharepoint.debtor.folders;
    this.g = g;
    this.me = me;
    this.myUpn = lc(me.userPrincipalName || me.mail);
    this.workbook = workbook;
    this.now = now;
    this.role = null;
    this.current = null;
    this.report = null;
  }

  get toolPath() { return `${this.d.workspace}/${this.f.master}/${this.f.tool}`; }
  get currentPath() { return `${this.d.workspace}/current.json`; }

  /** Vai trò "all" khi đọc được sổ ghi trong master/ (FIN, CEO, user); còn lại là "sales". */
  async open() {
    this.drive = await this.g.siteDrive(this.sp.host, this.sp.sitePath);
    this.ws = await this.g.itemByPath(this.drive.id, this.d.workspace);
    if (!this.ws) throw new CodedError("workspace_missing", { path: this.d.workspace });
    this.role = (await this.tryPath(`${this.toolPath}/so-ghi.json`)) ? "all" : "sales";
    await this.reloadCurrent();
    return { role: this.role, current: this.current };
  }

  async tryPath(path) {
    try {
      return await this.g.itemByPath(this.drive.id, path);
    } catch (e) {
      if (e.status === 403 || e.status === 404) return null;
      throw e;
    }
  }

  async readJson(path) {
    const it = await this.tryPath(path);
    return it ? this.g.getJson(this.drive.id, it) : null;
  }

  async reloadCurrent() {
    this.current = await this.readJson(this.currentPath);
    return this.current;
  }

  /** Tên Salesman (trong báo cáo) ứng với người đang đăng nhập, theo current.json. */
  myNames() {
    const s = this.current?.sales || {};
    const mine = s[this.myUpn] || Object.values(s).find((x) => x.id && lc(x.id) === lc(this.me.id));
    return mine?.salesmen || [];
  }

  /** Đọc sheet Receivables của một báo cáo, không đổi báo cáo đang mở để ghi. */
  async readReport(id) {
    const item = await this.g.itemById(this.drive.id, id);
    if (!item) throw new CodedError("report_missing", { id });
    const { firstRow, values } = await this.workbook(this.g, this.drive.id, id).values(SHEET);
    return { id, item, ...parseReceivables(values, firstRow) };
  }

  /** Mở một báo cáo để xem và ghi lý do (ghi được khi đó là tuần trong current.json). */
  async loadReport(id) {
    this.report = await this.readReport(id);
    return { item: this.report.item, rows: this.report.rows };
  }

  visibleRows(rows) {
    return this.role === "all" ? rows : rowsForNames(rows, this.myNames());
  }

  /** Tuần đang mở cho ghi lý do là tuần trong current.json; báo cáo khác chỉ để xem. */
  isOpenWeek() {
    return !!(this.report && this.current?.report?.id === this.report.id);
  }

  /**
   * Lưu lý do của một dòng khách. loadedText là lý do lúc tải trang: trong file khác đi nghĩa là có người vừa sửa.
   * Trả về status: saved | unchanged | conflict | locked | forbidden | missing | denied.
   */
  async saveReason(row, text, loadedText) {
    await this.reloadCurrent();
    if (!this.isOpenWeek()) return { status: "locked" };
    const value = String(text ?? "").trim();
    const wb = this.workbook(this.g, this.drive.id, this.report.id);
    try {
      await wb.open(true);
      const { firstRow, values } = await wb.values(SHEET);
      const p = parseReceivables(values, firstRow);
      const same = p.rows.filter((r) => r.code === row.code);
      const target = same.find((r) => r.row === row.row) || same[0];
      if (!target) return { status: "missing" };
      if (this.role !== "all" && !rowsForNames([target], this.myNames()).length) return { status: "forbidden" };
      if (target.reason.trim() !== String(loadedText ?? "").trim()) return { status: "conflict", reason: target.reason };
      if (target.reason.trim() === value) return { status: "unchanged", row: target.row, reason: value };
      await wb.write(SHEET, `${p.col.reason}${target.row}`, [[asText(value)]]);
      await wb.appendHistory(historyRow({
        time: stamp(this.now()), week: this.current.week, code: target.code, customer: target.name,
        old: target.reason, now: value, by: this.me.displayName || this.myUpn, email: this.me.mail || this.me.userPrincipalName,
      }));
      return { status: "saved", row: target.row, reason: value };
    } catch (e) {
      if (e.status === 403) return { status: "denied" };
      throw e;
    } finally {
      await wb.close();
    }
  }

  /** Bảng nối tên Salesman → {upn, id, name} hoặc {skip: true} (FIN tự ghi dòng đó). */
  async loadSalesmen() {
    return (await this.readJson(`${this.toolPath}/salesmen.json`))?.names || {};
  }

  async saveSalesmen(names) {
    const tool = await this.g.itemByPath(this.drive.id, this.toolPath);
    await this.g.putJson(this.drive.id, tool.id, "salesmen.json",
      { names, updated: this.now().toISOString(), by: this.myUpn });
  }

  /** Danh bạ công ty để FIN chọn tài khoản cho từng tên Salesman. */
  async directory() {
    return (await this.g.users())
      .map((u) => ({ id: u.id, name: u.displayName || "", upn: lc(u.userPrincipalName), mail: u.mail || "" }))
      .filter((u) => u.upn)
      .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }

  /** Tuần mới nhất đã chạy, theo reports.json. */
  async latest() {
    const idx = await this.readJson(`${this.toolPath}/reports.json`);
    const weeks = Object.keys(idx?.weeks || {}).sort();
    if (!weeks.length) return null;
    const w = weeks[weeks.length - 1];
    return { week: w, id: idx.weeks[w].id, name: idx.weeks[w].name };
  }

  /** Tuần mới nhất, tên Salesman trong báo cáo đó kèm số khách, và bảng nối tên đã lưu. */
  async publishInfo() {
    const latest = await this.latest();
    if (!latest) return null;
    const { item, rows } = await this.readReport(latest.id);
    const names = salesmenIn(rows);
    const counts = Object.fromEntries(names.map((n) => [n, rowsForNames(rows, [n]).length]));
    return { latest, item, names, counts, map: await this.loadSalesmen() };
  }

  /**
   * Mở tuần mới nhất cho Sales: cấp quyền sửa file cho Sales có tên, thu quyền Sales ở file tuần trước, ghi current.json.
   * Còn tên chưa nối thì dừng trước khi đụng quyền nào.
   */
  async publish() {
    const info = await this.publishInfo();
    if (!info) return { status: "no_report" };
    const { latest: lt, item, names, map } = info;
    const unmapped = names.filter((n) => !map[n]);
    if (unmapped.length) return { status: "unmapped", unmapped, names };

    const sales = {};
    for (const n of names) {
      const m = map[n];
      if (m.skip) continue;
      (sales[lc(m.upn)] ||= { name: m.name, id: m.id, salesmen: [] }).salesmen.push(n);
    }
    const upns = Object.keys(sales).sort();
    const prev = await this.reloadCurrent();
    if (upns.length) await this.g.invite(this.drive.id, lt.id, upns, "write");
    let revoked = 0;
    const same = prev?.report?.id === lt.id;
    if (prev?.report?.id) {
      const gone = Object.entries(prev.sales || {}).filter(([k]) => !same || !sales[k]);
      if (gone.length) revoked = await this.revoke(prev.report.id, gone);
    }
    const notified = same ? Object.fromEntries(Object.entries(prev.notified || {}).filter(([k]) => sales[k])) : {};
    const cur = {
      week: lt.week, report: { id: lt.id, name: item.name, webUrl: item.webUrl },
      published: this.now().toISOString(), by: this.myUpn,
      sales: Object.fromEntries(upns.map((k) => [k, sales[k]])), notified,
    };
    await this.g.putJson(this.drive.id, this.ws.id, "current.json", cur);
    this.current = cur;
    return { status: "ok", week: lt.week, granted: upns.length, revoked, sales: cur.sales };
  }

  /** Xoá quyền sửa cấp riêng cho các Sales trong gone; không đụng quyền kế thừa, link chia sẻ, nhóm, chủ sở hữu. */
  async revoke(itemId, gone) {
    let perms;
    try {
      perms = await this.g.permissions(this.drive.id, itemId);
    } catch (e) {
      if (e.status === 404) return 0;   // file tuần trước đã bị xoá
      throw e;
    }
    const want = new Set(gone.flatMap(([upn, s]) => [lc(upn), lc(s.id)]).filter(Boolean));
    let n = 0;
    for (const p of perms) {
      if (p.inheritedFrom || p.link || p.grantedToIdentitiesV2?.length || p.grantedToIdentities?.length) continue;
      const roles = p.roles || [];
      if (!roles.includes("write") || roles.includes("owner")) continue;
      if (![...grantees(p)].some((x) => want.has(x))) continue;
      await this.g.deletePermission(this.drive.id, itemId, p.id);
      n += 1;
    }
    return n;
  }

  /** Gửi tin Teams 1-1 cho từng Sales của tuần đang mở. Đã gửi rồi thì cần force. */
  async notify(lang, url, { force = false } = {}) {
    const cur = await this.reloadCurrent();
    if (!cur?.report?.id) return { status: "not_published" };
    const done = { ...(cur.notified || {}) };
    if (!force && Object.keys(done).length) return { status: "already", notified: done };
    const { rows } = await this.readReport(cur.report.id);
    const sent = [], skipped = [], failed = [];
    for (const [upn, s] of Object.entries(cur.sales || {})) {
      if (upn === this.myUpn || (s.id && lc(s.id) === lc(this.me.id))) {
        skipped.push(upn);
        continue;
      }
      const sum = summaryFor(rowsForNames(rows, s.salesmen));
      try {
        const chat = await this.g.createChat(this.me.id, s.id);
        await this.g.sendChat(chat.id, noticeHtml(lang, { week: cur.week, ...sum, url }));
        done[upn] = this.now().toISOString();
        sent.push(upn);
      } catch (e) {
        if (e.code === "consent_missing") throw e;
        failed.push({ upn, name: s.name, message: String(e.message || e) });
      }
    }
    if (sent.length) {
      cur.notified = done;
      await this.g.putJson(this.drive.id, this.ws.id, "current.json", cur);
    }
    this.current = cur;
    return { status: "ok", sent, skipped, failed };
  }
}
