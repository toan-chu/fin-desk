// Giao diện tab "Lý do Sales" (FD-03): bảng lý do trễ hạn của tuần đang mở, và khung mở tuần cho Sales
// (nối tên Salesman với tài khoản, cấp quyền, gửi tin Teams) chỉ hiện cho người thấy hết.
// Chữ của nền tảng có hai bản vi/en; tên khách, lý do do người dùng gõ là nội dung, giữ nguyên.

const T = {
  vi: {
    title: "Lý do trễ hạn — tuần {week}", titleNone: "Lý do trễ hạn",
    noWeek: "Chưa có tuần nào mở cho Sales ghi lý do.",
    noWeekSales: "Chưa có tuần nào mở để ghi lý do. FIN sẽ báo khi có báo cáo tuần mới.",
    noRows: "Tuần này không có khách nào ghi tên của bạn.", noMatch: "Không có khách nào khớp bộ lọc.",
    opened: "Mở lúc {at}, bởi {by}.", loading: "Đang đọc báo cáo…", openFile: "Mở file trên SharePoint", reload: "Tải lại",
    filterAll: "Tất cả Sales", search: "Tìm mã hoặc tên khách", count: "{n} khách",
    hintSales: "Gõ lý do trễ hạn cho từng khách rồi bấm Lưu. Lý do ghi thẳng vào báo cáo tuần trên SharePoint.",
    cols: { code: "Mã", customer: "Khách", salesman: "Sales", total: "Tổng nợ", overdue: "Quá hạn",
      last: "Lý do tuần trước", reason: "Lý do trễ hạn" },
    save: "Lưu", saving: "Đang lưu…", saved: "Đã lưu lúc {at}.", unchanged: "Không có gì thay đổi.",
    conflict: "Người khác vừa lưu: «{reason}». Lý do bạn gõ vẫn còn trong ô; bấm Lưu lần nữa để thay bằng lý do của bạn.",
    locked: "Tuần này vừa được khoá. Bấm Tải lại để vào tuần mới.",
    forbidden: "Dòng này không còn ghi tên của bạn. Bấm Tải lại.",
    missing: "Không còn thấy khách này trong báo cáo. Bấm Tải lại.",
    denied: "Tài khoản chưa có quyền sửa file báo cáo. Nhờ FIN bấm Mở cho Sales ghi lý do.",
    failed: "Lỗi, chưa lưu: {detail}",
    pubTitle: "Mở cho Sales ghi lý do", pubLatest: "Tuần mới nhất đã chạy: {week}.", pubCurrent: "Tuần đang mở cho Sales: {week}.",
    pubNone: "Chưa mở tuần nào cho Sales.", noReport: "Chưa có báo cáo tuần nào.",
    pubHint: "Nối mỗi tên Salesman trong báo cáo với tài khoản công ty, làm một lần, web nhớ cho các tuần sau. "
      + "Mở cho Sales: cấp quyền sửa file tuần mới cho từng Sales và thu quyền ở file tuần trước; không gửi email. "
      + "Gửi thông báo: mỗi Sales nhận một tin Teams riêng từ tài khoản của người bấm.",
    colName: "Tên trong báo cáo", colCount: "Số khách", colAccount: "Tài khoản",
    pick: "— Chọn tài khoản —", skip: "Bỏ qua — FIN tự ghi",
    saveMap: "Lưu bảng nối tên", publish: "Mở cho Sales ghi lý do", notify: "Gửi thông báo Teams", busy: "Đang làm…",
    mapSaved: "Đã lưu bảng nối tên.",
    unmapped: "Còn {n} tên chưa nối: {list}. Chưa cấp quyền cho ai.",
    published: "Đã mở {week} cho {n} Sales; thu {r} quyền ở tuần trước.",
    notifyFirst: "Bấm Mở cho Sales ghi lý do cho tuần {week} trước khi gửi thông báo.",
    notifyAgain: "Đã gửi thông báo tuần {week} rồi. Gửi lại cho tất cả Sales?",
    notified: "Đã gửi {n} tin Teams.", notifySelf: "Không gửi cho chính mình: {list}.", notifyFailed: "Gửi lỗi: {list}.",
    notPublished: "Chưa mở tuần nào cho Sales, chưa gửi được.",
    consent: "App fin-desk chưa được cấp quyền {scopes}. IT cần thêm quyền đó cho app và bấm Grant admin consent.",
    dirFailed: "Không đọc được danh bạ công ty: {detail}", raw: "{text}",
  },
  en: {
    title: "Late-payment reasons — week {week}", titleNone: "Late-payment reasons",
    noWeek: "No week is open for Sales to enter reasons.",
    noWeekSales: "No week is open for reasons yet. FIN will let you know when the new weekly report is ready.",
    noRows: "No customer this week lists you as Salesman.", noMatch: "No customer matches the filter.",
    opened: "Opened {at} by {by}.", loading: "Reading the report…", openFile: "Open file in SharePoint", reload: "Refresh",
    filterAll: "All Sales", search: "Search code or customer", count: "{n} customers",
    hintSales: "Type the late-payment reason for each customer and press Save. It goes straight into the weekly report on SharePoint.",
    cols: { code: "Code", customer: "Customer", salesman: "Sales", total: "Total", overdue: "Overdue",
      last: "Reason last week", reason: "Reason for late payment" },
    save: "Save", saving: "Saving…", saved: "Saved at {at}.", unchanged: "Nothing changed.",
    conflict: "Someone just saved: «{reason}». Your text is still in the box; press Save again to replace it with yours.",
    locked: "This week has just been locked. Press Refresh to open the new week.",
    forbidden: "This row no longer lists you. Press Refresh.",
    missing: "This customer is no longer in the report. Press Refresh.",
    denied: "Your account cannot edit the report file yet. Ask FIN to press Open for Sales.",
    failed: "Error, not saved: {detail}",
    pubTitle: "Open for Sales", pubLatest: "Latest week run: {week}.", pubCurrent: "Week open for Sales: {week}.",
    pubNone: "No week is open for Sales yet.", noReport: "No weekly report yet.",
    pubHint: "Link each Salesman name in the report to a company account once; the web remembers it for later weeks. "
      + "Open for Sales: give each Salesman edit access to the new week's file and remove it from last week's file; no email is sent. "
      + "Send notice: each Salesman gets a private Teams message from the account of whoever presses the button.",
    colName: "Name in report", colCount: "Customers", colAccount: "Account",
    pick: "— Pick an account —", skip: "Skip — FIN fills these in",
    saveMap: "Save name links", publish: "Open for Sales", notify: "Send Teams notice", busy: "Working…",
    mapSaved: "Name links saved.",
    unmapped: "{n} name(s) not linked yet: {list}. No access was given.",
    published: "Opened {week} for {n} Salesmen; removed {r} access entries from last week.",
    notifyFirst: "Press Open for Sales for week {week} before sending the notice.",
    notifyAgain: "The notice for week {week} was already sent. Send it again to every Salesman?",
    notified: "Sent {n} Teams message(s).", notifySelf: "Not sent to yourself: {list}.", notifyFailed: "Failed: {list}.",
    notPublished: "No week is open for Sales, nothing sent.",
    consent: "The fin-desk app has not been granted {scopes}. IT needs to add it to the app and press Grant admin consent.",
    dirFailed: "Could not read the company directory: {detail}", raw: "{text}",
  },
};

const fmt = (s, p = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => (p[k] ?? `{${k}}`));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const keyOf = (r) => `${r.code}|${r.row}`;
const fold = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

/**
 * root: phần tử chứa tab; sales: SalesDesk đã open(); getLang: () => "vi" | "en"; pageUrl: link gửi kèm tin Teams;
 * onError(e): báo lỗi chung của trang.
 */
export function createReasonsView(root, sales, { getLang, pageUrl, onError }) {
  const t = (k) => k.split(".").reduce((o, x) => o?.[x], T[getLang()]);
  const locale = () => (getLang() === "vi" ? "vi-VN" : "en-GB");
  const money = (n) => Math.round(n).toLocaleString(locale());
  const when = (iso) => (iso ? new Date(iso).toLocaleString(locale(), { dateStyle: "short", timeStyle: "short" }) : "");
  // Câu báo giữ dạng {key, params, cls} và chỉ dịch lúc vẽ, để đổi ngôn ngữ không để sót câu của thứ tiếng kia
  const say = (m) => fmt(t(m.key), Object.fromEntries(Object.entries(m.params || {})
    .map(([k, v]) => [k, v instanceof Date ? v.toLocaleTimeString(locale()) : v])));
  const msgHtml = (list) => list.map((m) => `<p class="${m.cls || ""}">${esc(say(m))}</p>`).join("");
  const errMsg = (e) => (e.code === "consent_missing" ? { key: "consent", params: e.params, cls: "bad" }
    : { key: "raw", params: { text: e.message || String(e) }, cls: "bad" });
  const st = {
    loading: false, item: null, rows: [], filter: "", search: "",
    edits: new Map(), notes: new Map(),
    pub: { info: null, dir: null, map: {}, dirty: false, busy: false, msg: null, dirError: null },
  };

  root.innerHTML = `<section class="card" id="rs-card"></section><section class="card" id="rs-pub" hidden></section>`;
  const card = root.querySelector("#rs-card");
  const pubBox = root.querySelector("#rs-pub");

  function filtered() {
    const q = fold(st.search.trim());
    return st.rows.filter((r) => (!st.filter || r.salesmen.includes(st.filter))
      && (!q || fold(r.code).includes(q) || fold(r.name).includes(q)));
  }

  function note(k) {
    const n = st.notes.get(k);
    return n ? `<div class="note ${n.cls || ""}">${esc(say(n))}</div>` : "";
  }

  function renderCard() {
    const cur = sales.current;
    const all = sales.role === "all";
    const head = `<h2><span>${esc(cur ? fmt(t("title"), { week: cur.week }) : t("titleNone"))}</span><span class="sp"></span>${
      st.item ? `<a href="${esc(st.item.webUrl)}" target="_blank" rel="noopener">${t("openFile")}</a>` : ""}
      <button type="button" data-act="reload">${t("reload")}</button></h2>`;
    if (st.loading) { card.innerHTML = `${head}<p class="muted">${t("loading")}</p>`; return; }
    if (!cur) { card.innerHTML = `${head}<p class="muted">${all ? t("noWeek") : t("noWeekSales")}</p>`; return; }
    const open = sales.isOpenWeek();
    const names = [...new Set(st.rows.flatMap((r) => r.salesmen))].sort((a, b) => a.localeCompare(b, "vi"));
    const rows = filtered();
    const tools = `<div class="row">${all ? `<select data-act="filter"><option value="">${t("filterAll")}</option>${
      names.map((n) => `<option ${n === st.filter ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>` : ""}
      <input type="search" data-act="search" placeholder="${esc(t("search"))}" value="${esc(st.search)}">
      <span class="muted">${fmt(t("count"), { n: rows.length })}</span></div>`;
    const meta = `<p class="muted">${esc(fmt(t("opened"), { at: when(cur.published), by: cur.by || "" }))}${
      all ? "" : " " + esc(t("hintSales"))}</p>`;
    const c = t("cols");
    const body = rows.length
      ? `<div class="scroll"><table class="reasons"><thead><tr><th>${c.code}</th><th>${c.customer}</th>${all ? `<th>${c.salesman}</th>` : ""}
        <th class="num">${c.overdue}</th><th class="num">${c.total}</th><th>${c.last}</th><th>${c.reason}</th></tr></thead><tbody>${
        rows.map((r) => {
          const k = keyOf(r);
          const val = st.edits.has(k) ? st.edits.get(k) : r.reason;
          const dirty = val.trim() !== r.reason.trim();
          return `<tr data-k="${esc(k)}"><td>${esc(r.code)}</td><td>${esc(r.name)}</td>${all ? `<td>${esc(r.salesmen.join(", "))}</td>` : ""}
            <td class="num">${r.overdue > 0.5 ? money(r.overdue) : ""}</td><td class="num">${money(r.total)}</td>
            <td class="last">${esc(r.last)}</td>
            <td class="reason"><textarea rows="2" data-act="edit" ${open ? "" : "readonly"}>${esc(val)}</textarea>
              ${open ? `<button type="button" class="primary" data-act="save" ${dirty ? "" : "disabled"}>${t("save")}</button>` : ""}
              ${note(k)}</td></tr>`;
        }).join("")}</tbody></table></div>`
      : `<p class="muted">${st.rows.length ? t("noMatch") : t("noRows")}</p>`;
    card.innerHTML = head + meta + tools + body;
  }

  function renderPub() {
    pubBox.hidden = sales.role !== "all";
    if (pubBox.hidden) return;
    const p = st.pub, info = p.info, cur = sales.current;
    const lines = [];
    if (!info) lines.push(`<p class="muted">${p.loaded ? t("noReport") : t("loading")}</p>`);
    else {
      lines.push(`<p>${esc(fmt(t("pubLatest"), { week: info.latest.week }))} ${
        esc(cur ? fmt(t("pubCurrent"), { week: cur.week }) : t("pubNone"))}</p>`);
      lines.push(`<p class="muted">${esc(t("pubHint"))}</p>`);
      if (p.dirError) lines.push(msgHtml([p.dirError]));
      const opts = (sel) => [`<option value="">${t("pick")}</option>`, `<option value="skip" ${sel?.skip ? "selected" : ""}>${t("skip")}</option>`,
        ...(p.dir || []).map((u) => `<option value="${esc(u.upn)}" ${sel?.upn === u.upn ? "selected" : ""}>${esc(u.name)} (${esc(u.upn)})</option>`),
        ...(sel?.upn && !(p.dir || []).some((u) => u.upn === sel.upn) ? [`<option value="${esc(sel.upn)}" selected>${esc(sel.name)} (${esc(sel.upn)})</option>`] : []),
      ].join("");
      lines.push(`<table><thead><tr><th>${t("colName")}</th><th class="num">${t("colCount")}</th><th>${t("colAccount")}</th></tr></thead><tbody>${
        info.names.map((n) => `<tr><td>${esc(n)}</td><td class="num">${info.counts[n]}</td><td>
          <select data-act="map" data-name="${esc(n)}" class="${p.map[n] ? "" : "need"}" ${p.busy ? "disabled" : ""}>${opts(p.map[n])}</select></td></tr>`).join("")
      }</tbody></table>`);
      const notifyReady = cur && cur.week === info.latest.week;
      lines.push(`<div class="row"><button type="button" data-act="savemap" ${p.busy || !p.dirty ? "disabled" : ""}>${t("saveMap")}</button>
        <button type="button" class="primary" data-act="publish" ${p.busy ? "disabled" : ""}>${t("publish")}</button>
        <button type="button" data-act="notify" ${p.busy ? "disabled" : ""} title="${esc(notifyReady ? "" : fmt(t("notifyFirst"), { week: info.latest.week }))}">${t("notify")}</button>
        ${p.busy ? `<span class="muted">${t("busy")}</span>` : ""}</div>`);
    }
    if (p.msg) lines.push(msgHtml(p.msg));
    pubBox.innerHTML = `<h2>${t("pubTitle")}</h2>${lines.join("")}`;
  }

  function render() { renderCard(); renderPub(); }

  async function load() {
    st.loading = true;
    st.notes.clear();
    renderCard();
    try {
      await sales.reloadCurrent();
      if (sales.current?.report?.id) {
        const { item, rows } = await sales.loadReport(sales.current.report.id);
        st.item = item;
        st.rows = sales.visibleRows(rows);
        // Giữ chữ đang gõ dở nếu dòng còn đó; bỏ chữ của dòng đã biến mất
        for (const k of [...st.edits.keys()]) if (!st.rows.some((r) => keyOf(r) === k)) st.edits.delete(k);
      } else {
        st.item = null;
        st.rows = [];
      }
    } finally {
      st.loading = false;
      renderCard();
    }
    if (sales.role === "all") await loadPub();
  }

  async function loadPub() {
    const p = st.pub;
    p.info = await sales.publishInfo();
    p.loaded = true;
    p.map = { ...(p.info?.map || {}) };
    p.dirty = false;
    renderPub();
    if (!p.dir && p.info) {
      try {
        p.dir = await sales.directory();
      } catch (e) {
        p.dirError = e.code === "consent_missing" ? errMsg(e) : { key: "dirFailed", params: { detail: e.message }, cls: "bad" };
      }
      renderPub();
    }
  }

  function rowOf(el) {
    const k = el.closest("tr")?.dataset.k;
    return { k, r: st.rows.find((x) => keyOf(x) === k) };
  }

  async function save(btn) {
    const { k, r } = rowOf(btn);
    if (!r) return;
    const text = st.edits.has(k) ? st.edits.get(k) : r.reason;
    btn.disabled = true;
    st.notes.set(k, { key: "saving" });
    btn.closest("td").querySelector(".note")?.remove();
    btn.insertAdjacentHTML("afterend", note(k));
    let res;
    try {
      res = await sales.saveReason(r, text, r.reason);
    } catch (e) {
      console.error(e);
      res = { status: "error", detail: e.message || String(e) };
    }
    if (res.status === "saved" || res.status === "unchanged") {
      r.reason = res.reason;
      st.edits.delete(k);
      st.notes.set(k, res.status === "saved" ? { key: "saved", params: { at: new Date() }, cls: "good" } : { key: "unchanged", cls: "good" });
    } else if (res.status === "conflict") {
      r.reason = res.reason;   // lần bấm Lưu sau là cố ý thay lý do người khác vừa lưu
      st.notes.set(k, { key: "conflict", params: { reason: res.reason }, cls: "bad" });
    } else if (res.status === "error") {
      st.notes.set(k, { key: "failed", params: { detail: res.detail }, cls: "bad" });
    } else {
      st.notes.set(k, { key: res.status, cls: "bad" });
    }
    renderCard();
  }

  async function busy(fn) {
    st.pub.busy = true;
    st.pub.msg = null;
    renderPub();
    try {
      await fn();
    } catch (e) {
      console.error(e);
      st.pub.msg = [errMsg(e)];
    } finally {
      st.pub.busy = false;
      renderPub();
    }
  }

  async function saveMap() {
    await sales.saveSalesmen(st.pub.map);
    st.pub.dirty = false;
  }

  async function publish() {
    if (st.pub.dirty) await saveMap();
    const res = await sales.publish();
    if (res.status === "unmapped") {
      st.pub.msg = [{ key: "unmapped", params: { n: res.unmapped.length, list: res.unmapped.join(", ") }, cls: "bad" }];
      return;
    }
    if (res.status === "no_report") { st.pub.msg = [{ key: "noReport", cls: "bad" }]; return; }
    st.pub.msg = [{ key: "published", params: { week: res.week, n: res.granted, r: res.revoked }, cls: "good" }];
    const msg = st.pub.msg;
    await load();
    st.pub.msg = msg;
  }

  async function notify() {
    const info = st.pub.info, cur = sales.current;
    if (!cur || (info && cur.week !== info.latest.week)) {
      st.pub.msg = [{ key: "notifyFirst", params: { week: info?.latest.week || "" }, cls: "bad" }];
      return;
    }
    let res = await sales.notify(getLang(), pageUrl);
    if (res.status === "already") {
      if (!window.confirm(fmt(t("notifyAgain"), { week: cur.week }))) return;
      res = await sales.notify(getLang(), pageUrl, { force: true });
    }
    if (res.status === "not_published") { st.pub.msg = [{ key: "notPublished", cls: "bad" }]; return; }
    const name = (upn) => sales.current?.sales?.[upn]?.name || upn;
    const parts = [{ key: "notified", params: { n: res.sent.length }, cls: "good" }];
    if (res.skipped.length) parts.push({ key: "notifySelf", params: { list: res.skipped.map(name).join(", ") }, cls: "muted" });
    if (res.failed.length) {
      parts.push({ key: "notifyFailed", cls: "bad",
        params: { list: res.failed.map((f) => `${f.name || f.upn} (${f.message.slice(0, 120)})`).join("; ") } });
    }
    st.pub.msg = parts;
  }

  root.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.act === "edit") {
      const { k, r } = rowOf(el);
      if (!r) return;
      st.edits.set(k, el.value);
      const btn = el.parentElement.querySelector('[data-act="save"]');
      if (btn) btn.disabled = el.value.trim() === r.reason.trim();
    } else if (el.dataset.act === "search") {
      st.search = el.value;
      const pos = el.selectionStart;
      renderCard();
      const box = card.querySelector('[data-act="search"]');
      box.focus();
      box.setSelectionRange(pos, pos);
    }
  });
  root.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.act === "filter") { st.filter = el.value; renderCard(); }
    if (el.dataset.act === "map") {
      const n = el.dataset.name, v = el.value;
      if (!v) delete st.pub.map[n];
      else if (v === "skip") st.pub.map[n] = { skip: true };
      else {
        const u = (st.pub.dir || []).find((x) => x.upn === v);
        st.pub.map[n] = { upn: v, id: u?.id || st.pub.map[n]?.id, name: u?.name || st.pub.map[n]?.name || v };
      }
      st.pub.dirty = true;
      st.pub.msg = null;
      renderPub();
    }
  });
  root.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const act = el.dataset.act;
    if (act === "save") save(el);
    else if (act === "reload") load().catch(onError);
    else if (act === "savemap") busy(async () => { await saveMap(); st.pub.msg = [{ key: "mapSaved", cls: "good" }]; });
    else if (act === "publish") busy(publish);
    else if (act === "notify") busy(notify);
  });

  return { load, render };
}
