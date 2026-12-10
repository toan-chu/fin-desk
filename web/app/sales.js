// Phần Sales ghi lý do (FD-03): xác định vai trò, đọc báo cáo tuần đang mở, lưu lý do, nối tên Sales với tài khoản,
// mở quyền cho Sales (và thu quyền tuần trước), gửi tin Teams 1-1 và thư Outlook có CC (FD-05), đọc báo cáo cho Tổng quan (FD-06/07).
// Đặc tả: handoff/docs/SPEC-sales-ly-do-tren-web.md, handoff/docs/SPEC-dashboard-va-thong-bao.md.
// Mọi lệnh gọi SharePoint đi qua g (createGraph) và workbook (createWorkbook) để thử được bằng bản giả.
import { createWorkbook } from "./workbook.js";
import { CodedError } from "./debtor.js";
import { parseReceivables, rowsForNames, salesmenIn, summaryFor, noticeHtml, historyRow } from "./receivables.js";
import { CHAT_SCOPES, MAIL_SCOPES } from "./graph.js";
import { normTeam, mailPlan, address, groupSales, addTeams } from "./people.js";
import { salesMail, leadersMail, testNote, testSubject } from "./mail.js";
import { parseSummary } from "./credit-model.js";
import { dmy } from "./credit-labels.js";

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

  /** Dòng của người đang đăng nhập trong current.json (tìm theo UPN, rồi theo ID). */
  myEntry() {
    const s = this.current?.sales || {};
    return s[this.myUpn] || Object.values(s).find((x) => x.id && lc(x.id) === lc(this.me.id)) || null;
  }

  /** Tên Salesman đứng tên chính người đang đăng nhập. */
  ownNames() { return this.myEntry()?.salesmen || []; }

  /** Tên Salesman của team (người nhận mình làm Quản lý, FD-12); rỗng nếu không quản lý ai. */
  teamNames() { return this.myEntry()?.team || []; }

  /** Tên Salesman người đang đăng nhập được thấy và ghi lý do: của mình và của team. */
  myNames() { return [...new Set([...this.ownNames(), ...this.teamNames()])]; }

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

  /** Phân quyền nhận thư: Head FIN, quản lý của từng Sales, người nhận thư tổng hợp (master/_tool/team.json). */
  async loadTeam() {
    return normTeam(await this.readJson(`${this.toolPath}/team.json`));
  }

  async saveTeam(team) {
    const tool = await this.g.itemByPath(this.drive.id, this.toolPath);
    await this.g.putJson(this.drive.id, tool.id, "team.json", { ...normTeam(team), updated: this.now().toISOString(), by: this.myUpn });
  }

  /** Danh bạ công ty để FIN chọn tài khoản cho từng tên Salesman. */
  async directory() {
    return (await this.g.users())
      .map((u) => ({ id: u.id, name: u.displayName || "", upn: lc(u.userPrincipalName), mail: u.mail || "" }))
      .filter((u) => u.upn)
      .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }

  /** Các tuần đã chạy theo reports.json, mới nhất trước: [{week, id, name}]. */
  async reportWeeks() {
    const idx = await this.readJson(`${this.toolPath}/reports.json`);
    return Object.keys(idx?.weeks || {}).sort().reverse().map((w) => ({ week: w, id: idx.weeks[w].id, name: idx.weeks[w].name }));
  }

  /** Tuần mới nhất đã chạy, theo reports.json. */
  async latest() {
    return (await this.reportWeeks())[0] || null;
  }

  /**
   * Đọc nhiều sheet của một báo cáo để vẽ Tổng quan (chỉ đọc, song song). Trả về {item, sheets: {tên: mảng giá trị | null}}.
   */
  async readCredit(id, names) {
    const item = await this.g.itemById(this.drive.id, id);
    if (!item) throw new CodedError("report_missing", { id });
    const wb = this.workbook(this.g, this.drive.id, id);
    const grids = await Promise.all(names.map((n) => wb.grid(n)));
    return { item, sheets: Object.fromEntries(names.map((n, i) => [n, grids[i]])) };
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

    const sales = addTeams(groupSales(names, map), await this.loadTeam());
    const upns = Object.keys(sales).sort();
    const prev = await this.reloadCurrent();
    if (upns.length) await this.g.invite(this.drive.id, lt.id, upns, "write");
    let revoked = 0;
    const same = prev?.report?.id === lt.id;
    if (prev?.report?.id) {
      const gone = Object.entries(prev.sales || {}).filter(([k]) => !same || !sales[k]);
      if (gone.length) revoked = await this.revoke(prev.report.id, gone);
    }
    const keep = (o) => (same ? Object.fromEntries(Object.entries(o || {}).filter(([k]) => sales[k])) : {});
    const cur = {
      week: lt.week, report: { id: lt.id, name: item.name, webUrl: item.webUrl },
      published: this.now().toISOString(), by: this.myUpn,
      sales: Object.fromEntries(upns.map((k) => [k, sales[k]])), notified: keep(prev?.notified), mailed: keep(prev?.mailed),
      ...(same && prev?.leadersMailed ? { leadersMailed: prev.leadersMailed } : {}),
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

  isMe(upn, s) {
    return lc(upn) === this.myUpn || !!(s?.id && lc(s.id) === lc(this.me.id));
  }

  /** Ai nhận gì nếu bấm Gửi thông báo bây giờ (để xem trước): theo current.json và team.json. */
  async notifyPlan() {
    const cur = await this.reloadCurrent();
    if (!cur?.report?.id) return null;
    // quản lý không có khách đứng tên (chỉ thấy team) không nhận thư riêng; họ đã được CC thư của từng người trong team
    const entries = Object.entries(cur.sales || {}).filter(([, s]) => s.salesmen?.length);
    const others = Object.fromEntries(entries.filter(([u, s]) => !this.isMe(u, s)));
    return { ...mailPlan(others, await this.loadTeam(), this.myUpn), skipped: entries.filter(([u]) => !others[u]).map(([u]) => u) };
  }

  /** Dữ liệu chung cho tin và thư của tuần đang mở: dòng khách (Receivables), số chính (Summary, có thể thiếu), kỳ báo cáo. */
  async noticeContext(cur) {
    const { rows } = await this.readReport(cur.report.id);
    let summary = null;
    try {
      summary = parseSummary(await this.workbook(this.g, this.drive.id, cur.report.id).grid("Summary"));
    } catch (e) {
      if (e.code !== "credit_layout") throw e;
    }
    const range = summary?.range ? `${dmy(summary.range[0])} – ${dmy(summary.range[1])}` : "";
    return { rows, summary, range, by: this.me.displayName || this.myUpn };
  }

  /** Thư của một Sales, soạn đúng như lúc gửi thật. */
  salesMailFor(lang, url, cur, ctx, p) {
    const s = cur.sales[p.upn] || Object.entries(cur.sales).find(([k]) => lc(k) === p.upn)?.[1];
    const mine = rowsForNames(ctx.rows, s.salesmen);
    return { s, mine, mail: salesMail(lang, { week: cur.week, range: ctx.range, name: p.name, rows: mine, url, by: ctx.by }) };
  }

  /** Thư tổng hợp của tuần đang mở; báo cáo thiếu sheet Summary thì báo lỗi. */
  leadersMailFor(lang, url, cur, ctx) {
    if (!ctx.summary) throw new CodedError("credit_layout", { sheet: "Summary" });
    const top = [...ctx.rows].filter((r) => r.overdue > 0.5).sort((a, b) => b.overdue - a.overdue);
    return leadersMail(lang, { week: cur.week, range: ctx.range, now: ctx.summary.now, last: ctx.summary.last, top, url, by: ctx.by });
  }

  /** Xem trước khi gửi: người nhận và thư mẫu của Sales đầu tiên. Không gửi gì. */
  async notifySample(lang, url) {
    const plan = await this.notifyPlan();
    if (!plan) return null;
    const first = plan.sales[0];
    if (!first) return { plan, sample: null };
    const cur = this.current;
    const { mail } = this.salesMailFor(lang, url, cur, await this.noticeContext(cur), first);
    return { plan, sample: { name: first.name, ...mail } };
  }

  /**
   * Gửi thông báo tuần đang mở: mỗi Sales một tin Teams 1-1 và một thư Outlook (To Sales, CC quản lý + Head FIN),
   * rồi một thư tổng hợp cho người nhận thư tổng hợp (CC Head FIN). Thư đi từ hộp thư người bấm.
   * Kiểm quyền Teams và quyền gửi thư trước: thiếu một trong hai thì không gửi gì. Đã gửi rồi thì cần force.
   */
  async notify(lang, url, { force = false } = {}) {
    const cur = await this.reloadCurrent();
    if (!cur?.report?.id) return { status: "not_published" };
    const notified = { ...(cur.notified || {}) }, mailed = { ...(cur.mailed || {}) };
    if (!force && (Object.keys(notified).length || Object.keys(mailed).length || cur.leadersMailed)) {
      return { status: "already", notified, mailed, leadersMailed: cur.leadersMailed || null };
    }
    await this.g.ready(CHAT_SCOPES);
    await this.g.ready(MAIL_SCOPES);
    const plan = await this.notifyPlan();
    const ctx = await this.noticeContext(cur);
    const sent = [], mailedNow = [], failed = [];
    const attempt = async (upn, name, channel, fn) => {
      try {
        await fn();
        return true;
      } catch (e) {
        if (e.code === "consent_missing") throw e;
        failed.push({ upn, name, channel, message: String(e.message || e) });
        return false;
      }
    };
    for (const p of plan.sales) {
      const { s, mine, mail: m } = this.salesMailFor(lang, url, cur, ctx, p);
      if (await attempt(p.upn, p.name, "teams", async () => {
        const chat = await this.g.createChat(this.me.id, s.id);
        await this.g.sendChat(chat.id, noticeHtml(lang, { week: cur.week, ...summaryFor(mine), url }));
      })) { notified[p.upn] = this.now().toISOString(); sent.push(p.upn); }
      if (await attempt(p.upn, p.name, "mail", async () => {
        await this.g.sendMail({ subject: m.subject, body: { contentType: "HTML", content: m.html },
          toRecipients: p.to.map(address), ccRecipients: p.cc.map(address) });
      })) { mailed[p.upn] = this.now().toISOString(); mailedNow.push(p.upn); }
    }
    let leaders = false;
    if (plan.leaders) {
      leaders = await attempt("", "leaders", "mail", async () => {
        const m = this.leadersMailFor(lang, url, cur, ctx);
        await this.g.sendMail({ subject: m.subject, body: { contentType: "HTML", content: m.html },
          toRecipients: plan.leaders.to.map(address), ccRecipients: plan.leaders.cc.map(address) });
      });
      if (leaders) cur.leadersMailed = this.now().toISOString();
    }
    if (sent.length || mailedNow.length || leaders) {
      cur.notified = notified;
      cur.mailed = mailed;
      await this.g.putJson(this.drive.id, this.ws.id, "current.json", cur);
    }
    this.current = cur;
    return { status: "ok", sent, mailed: mailedNow, leaders, skipped: plan.skipped, failed, missingManager: plan.missingManager };
  }

  /** Người có thể chọn làm người nhận Gửi thử: chính người bấm trước, rồi Head FIN, người nhận thư tổng hợp, quản lý, Sales của tuần đang mở. */
  async testPeople() {
    const team = await this.loadTeam();
    const me = { upn: this.myUpn, id: this.me.id, name: this.me.displayName || this.myUpn, mail: this.me.mail, me: true };
    const sales = Object.entries(this.current?.sales || {}).map(([upn, s]) => ({ upn: lc(upn), id: s.id, name: s.name || upn, mail: s.mail }));
    const seen = new Set();
    return [me, ...team.headFin, ...team.leaders, ...Object.values(team.managers), ...sales].filter((p) => {
      const k = lc(p.upn);
      if (!k || seen.has(k) || (!p.me && this.isMe(k, p))) return false;
      seen.add(k);
      return true;
    });
  }

  /**
   * Gửi thử (FD-11): soạn đúng các tin và thư như Gửi thông báo, nhưng mọi tin Teams và thư chỉ tới một người thử, không CC ai;
   * tiêu đề có nhãn thử, đầu thư ghi bản thật gửi tới ai. Không ghi current.json, nên Gửi thật sau đó vẫn là lần gửi đầu.
   * Người thử là chính người bấm thì bỏ qua Teams, vì Teams không mở chat 1-1 với chính mình.
   */
  async notifyTest(lang, url, person) {
    const cur = await this.reloadCurrent();
    if (!cur?.report?.id) return { status: "not_published" };
    const target = { upn: lc(person.upn), id: person.id, name: person.name || person.upn, ...(person.mail ? { mail: person.mail } : {}) };
    const teams = !this.isMe(target.upn, target) && !!target.id;
    if (teams) await this.g.ready(CHAT_SCOPES);
    await this.g.ready(MAIL_SCOPES);
    const plan = await this.notifyPlan();
    const ctx = await this.noticeContext(cur);
    const failed = [];
    let chats = 0, mails = 0, chat = null;
    const attempt = async (name, channel, fn) => {
      try {
        await fn();
        return true;
      } catch (e) {
        if (e.code === "consent_missing") throw e;
        failed.push({ upn: target.upn, name, channel, message: String(e.message || e) });
        return false;
      }
    };
    const send = (subject, html) => this.g.sendMail({ subject: testSubject(lang, subject), body: { contentType: "HTML", content: html },
      toRecipients: [address(target)], ccRecipients: [] });
    for (const p of plan.sales) {
      const { mine, mail: m } = this.salesMailFor(lang, url, cur, ctx, p);
      if (teams && await attempt(p.name, "teams", async () => {
        chat ||= await this.g.createChat(this.me.id, target.id);
        await this.g.sendChat(chat.id, testNote(lang, p.to, null) + noticeHtml(lang, { week: cur.week, ...summaryFor(mine), url }));
      })) chats += 1;
      if (await attempt(p.name, "mail", () => send(m.subject, testNote(lang, p.to, p.cc) + m.html))) mails += 1;
    }
    let leaders = false;
    if (plan.leaders) {
      leaders = await attempt("leaders", "mail", async () => {
        const m = this.leadersMailFor(lang, url, cur, ctx);
        await send(m.subject, testNote(lang, plan.leaders.to, plan.leaders.cc) + m.html);
      });
    }
    return { status: "ok", to: target, total: plan.sales.length, chats, mails, leaders, teams, failed };
  }
}
