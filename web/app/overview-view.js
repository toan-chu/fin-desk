// Tab Tổng quan cho người thấy hết (FD-06): Credit Dashboard trong web, đọc thẳng báo cáo tuần trên SharePoint.
// 5 mục chuyển bằng thanh sát nội dung; bộ lọc ở mục Khách hàng; bấm một khách mở chi tiết ngay dưới dòng.
import { SHEETS, BUCKETS, TIERS, parseCreditReport, totals, salesStats, needsReason } from "./credit-model.js";
import { CREDIT_LABELS, dmy } from "./credit-labels.js";
import { AGE_COLORS, TIER_COLORS, SERIES, money, compact, pct, tip, attachTips, attachLineCharts, hideTip, segmentBar, legend, barList, sparkline, lineChart } from "./charts.js";
import { escapeHtml as esc, fold, format, loader, setSegment } from "./view-controls.js";

const T = {
  vi: {
    sections: { overview: "Tổng quan", customers: "Khách hàng", sales: "Sales", risk: "Rủi ro", cash: "Phải trả & dòng tiền" },
    week: "Tuần báo cáo", openReport: "Mở báo cáo", loading: "Đang đọc báo cáo {week}…", noReport: "Chưa có báo cáo tuần nào. Hãy chạy tuần trước.",
    error: "Không đọc được báo cáo: {detail}", layout: "Báo cáo thiếu sheet {sheet} đúng mẫu.",
    hero: "Khách đang nợ <b>{total}</b>{dTotal}; quá hạn <b>{overdue}</b>{dOverdue}; nợ xấu <b class=\"bad\">{bad}</b> ở {badN} khách, {ceo} khách cần CEO xem.",
    heroCash: "Tuần này thu <b>{collected}</b>, trả vendor <b>{paid}</b>, dòng tiền ròng <b>{net}</b>.",
    up: "tăng {v} so với tuần trước", down: "giảm {v} so với tuần trước", vsLast: "so với tuần trước", noLast: "chưa có số tuần trước",
    tiles: { tong_phai_thu: "Tổng phải thu", qua_han: "Quá hạn", no_xau: "Nợ xấu (N3 + N4)", da_thu: "Thu được tuần này",
      tong_phai_tra: "Tổng phải trả vendor", da_tra_vendor: "Đã trả vendor tuần này", dong_tien_rong: "Dòng tiền ròng tuần này", so_khach: "Số khách còn nợ" },
    ofAr: "{p} tổng phải thu", badSub: "{n} khách · {ceo} khách CEO cần xem", newBills: "nợ vendor mới {v}", netSub: "tiền về (NH + TM) − tiền trả vendor",
    aging: "Tuổi nợ phải thu", agingSub: "Tổng {v}", trend: "Xu hướng các tuần", trendOne: "Mới có một tuần, từ tuần sau thành đường",
    series: { total: "Tổng phải thu", overdue: "Quá hạn", collected: "Thu được" },
    topOverdue: "Quá hạn nhiều nhất", topSub: "Màu theo nhóm rủi ro · bấm để xem khách", bySales: "Quá hạn theo Sales", bySalesSub: "Tính theo job · bấm để lọc khách",
    search: "Tìm khách, mã, job", allSales: "Mọi Sales", allTiers: "Mọi nhóm", allBuckets: "Mọi tuổi nợ", shown: "{n}/{total} khách", clear: "Xoá lọc",
    noMatch: "Không có khách khớp bộ lọc.", cols: { customer: "Khách hàng", sales: "Sales", total: "Tổng nợ", overdue: "Quá hạn", oldest: "Nợ già nhất",
      tier: "Nhóm", level: "Mức", reason: "Lý do", share: "Tỷ trọng", bad: "Nợ xấu", customers: "Khách", jobs: "Job", missing: "Thiếu lý do",
      amount: "Phụ trách", job: "Job · hoá đơn", status: "Trạng thái", bucket: "Tuổi nợ", invoice: "Hoá đơn", due: "Hạn", days: "Quá hạn",
      alert: "Cảnh báo", balance: "Số tiền", expiry: "Hết hạn", left: "Còn lại", note: "Ghi chú", action: "Việc cần làm", vendor: "Vendor",
      owed: "Còn phải trả", paid: "Đã trả tuần này", bank: "Ngân hàng", cash: "Tiền mặt", offset: "Cấn trừ", fx: "Tỷ giá, phí", other: "Khác", count: "Số khách" },
    noTerm: "chưa có term", ceo: "CEO cần xem", check: "Đối chiếu: {v}", days: "{n} ngày", noJobs: "Chưa có job.", noInvoices: "Không có hoá đơn.",
    detail: { total: "Tổng nợ", overdue: "Quá hạn", oldest: "Nợ già nhất", paid: "Trả trong tuần (ngân hàng)", newCustomer: "khách mới tuần này",
      notPaid: "chưa thấy tiền về tuần này", over120: "{v} trên 120 ngày", signals: "Dấu hiệu rủi ro", jobs: "Job đang nợ ({n})",
      invoices: "Hoá đơn còn nợ ({n})", close: "Đóng" },
    salesHint: "Bấm một Sales để xem khách của người đó.", riskHint: "Nhóm tính lại theo lý do mới nhất trong file.",
    tierMix: "Quá hạn theo nhóm rủi ro", badList: "Khách nợ xấu (N3 + N4)", noBad: "Không có khách nợ xấu.", contracts: "Hợp đồng và credit term",
    noContracts: "Không có cảnh báo hợp đồng tuần này.", noSheet: "Báo cáo này không có sheet {sheet}.",
    vendors: "Mình đang nợ vendor nào", vendorsSub: "{n} vendor · {v}", channels: "Tiền thu từ khách theo kênh", payers: "Khách trả nhiều nhất tuần này",
    payersSub: "Theo tiền về ngân hàng", noCash: "Tuần này chưa có tiền thu.", noVendors: "Chưa có số phải trả.",
  },
  en: {
    sections: { overview: "Overview", customers: "Customers", sales: "Sales", risk: "Risk", cash: "Payables & cash" },
    week: "Report week", openReport: "Open report", loading: "Reading the {week} report…", noReport: "No weekly report yet. Run the week first.",
    error: "Could not read the report: {detail}", layout: "The report has no {sheet} sheet in the expected layout.",
    hero: "Customers owe <b>{total}</b>{dTotal}; overdue <b>{overdue}</b>{dOverdue}; bad debt <b class=\"bad\">{bad}</b> across {badN} customer(s), {ceo} for the CEO to review.",
    heroCash: "This week collected <b>{collected}</b>, paid vendors <b>{paid}</b>, net cash <b>{net}</b>.",
    up: "up {v} on last week", down: "down {v} on last week", vsLast: "vs last week", noLast: "no figure for last week",
    tiles: { tong_phai_thu: "Total receivables", qua_han: "Overdue", no_xau: "Bad debt (N3 + N4)", da_thu: "Collected this week",
      tong_phai_tra: "Total payables", da_tra_vendor: "Paid to vendors this week", dong_tien_rong: "Net cash this week", so_khach: "Customers with balance" },
    ofAr: "{p} of receivables", badSub: "{n} customer(s) · {ceo} for the CEO", newBills: "new vendor bills {v}", netSub: "money in (bank + cash) − paid to vendors",
    aging: "Receivables ageing", agingSub: "Total {v}", trend: "Weekly trend", trendOne: "Only one week so far; the lines start next week",
    series: { total: "Receivables", overdue: "Overdue", collected: "Collected" },
    topOverdue: "Largest overdue", topSub: "Colour by risk group · click to open the customer", bySales: "Overdue by salesman", bySalesSub: "By job · click to filter customers",
    search: "Search customer, code, job", allSales: "All salesmen", allTiers: "All groups", allBuckets: "All ages", shown: "{n}/{total} customers", clear: "Clear filters",
    noMatch: "No customer matches the filters.", cols: { customer: "Customer", sales: "Salesman", total: "Balance", overdue: "Overdue", oldest: "Oldest debt",
      tier: "Group", level: "Level", reason: "Reason", share: "Share", bad: "Bad debt", customers: "Customers", jobs: "Jobs", missing: "Missing reason",
      amount: "Handled", job: "Job · invoice", status: "Status", bucket: "Age", invoice: "Invoice", due: "Due", days: "Overdue",
      alert: "Alert", balance: "Balance", expiry: "Expires", left: "Left", note: "Note", action: "Required action", vendor: "Vendor",
      owed: "Still owed", paid: "Paid this week", bank: "Bank", cash: "Cash", offset: "Offset", fx: "FX & fees", other: "Other", count: "Customers" },
    noTerm: "no term", ceo: "CEO to review", check: "Job check: {v}", days: "{n} days", noJobs: "No jobs.", noInvoices: "No invoices.",
    detail: { total: "Balance", overdue: "Overdue", oldest: "Oldest debt", paid: "Paid this week (bank)", newCustomer: "new this week",
      notPaid: "no money received this week", over120: "{v} over 120 days", signals: "Risk signals", jobs: "Open jobs ({n})",
      invoices: "Open invoices ({n})", close: "Close" },
    salesHint: "Click a salesman to see their customers.", riskHint: "Groups recalculated from the latest reasons in the file.",
    tierMix: "Overdue by risk group", badList: "Bad-debt customers (N3 + N4)", noBad: "No bad-debt customers.", contracts: "Contracts and credit terms",
    noContracts: "No contract alerts this week.", noSheet: "This report has no {sheet} sheet.",
    vendors: "Vendors we owe", vendorsSub: "{n} vendor(s) · {v}", channels: "Money from customers by channel", payers: "Top payers this week",
    payersSub: "By money received in the bank", noCash: "No collections this week.", noVendors: "No payables figures.",
  },
};
// Tăng là tốt (+1), xấu (-1) hay chỉ là thay đổi (0): màu của mũi tên so tuần trước
const MEANING = { tong_phai_thu: -1, qua_han: -1, no_xau: -1, da_thu: 1, tong_phai_tra: 0, da_tra_vendor: 0, dong_tien_rong: 1, so_khach: 0 };
const HISTORY_KEY = { tong_phai_thu: "Total AR", qua_han: "Overdue", no_xau: "Bad debt", da_thu: "Collected" };
const SECTIONS = ["overview", "customers", "sales", "risk", "cash"];

export function createOverviewView(root, sales, { getLang }) {
  const lang = () => getLang();
  const t = (key, params) => {
    const v = key.split(".").reduce((o, k) => o?.[k], T[lang()]);
    return typeof v === "string" && params ? format(v, params) : v;
  };
  const L = () => CREDIT_LABELS[lang()];
  const m = (v) => money(v, lang()), c = (v) => compact(v, lang());
  let weeks = null, entry = null, model = null, item = null, error = null, busy = false, loaded = false;
  let section = "overview";
  const filter = { q: "", sales: "", tier: "", bucket: "" };
  let open = null;   // mã khách đang mở chi tiết

  root.innerHTML = '<div class="ov-bar"><nav class="seg ov-tabs" role="group"><span class="glider" aria-hidden="true"></span>'
    + SECTIONS.map((s) => '<button type="button" data-section="' + s + '"></button>').join("") + '</nav><span class="sp"></span>'
    + '<span class="ov-period muted"></span><span class="select-wrap ov-week"><select></select></span><a class="ov-open" target="_blank" rel="noopener"></a></div>'
    + '<div class="ov-body" aria-live="polite"></div>';
  const $ = (s) => root.querySelector(s);
  const body = $(".ov-body");
  $(".ov-tabs").style.setProperty("--count", SECTIONS.length);
  attachTips(root);
  attachLineCharts(root);

  function renderBar() {
    root.querySelectorAll("[data-section]").forEach((b) => { b.textContent = t("sections." + b.dataset.section); });
    $(".ov-tabs").setAttribute("aria-label", t("sections.overview"));
    setSegment($(".ov-tabs"), "section", section);
    const sel = $(".ov-week select");
    sel.setAttribute("aria-label", t("week"));
    sel.innerHTML = (weeks || []).map((w) => '<option value="' + esc(w.id) + '">' + esc(w.week) + "</option>").join("");
    if (entry) sel.value = entry.id;
    sel.disabled = busy || !weeks?.length;
    $(".ov-week").hidden = !weeks?.length;
    const a = $(".ov-open");
    a.hidden = !item;
    if (item) { a.href = item.webUrl; a.textContent = t("openReport"); }
    const r = model?.range;
    $(".ov-period").textContent = r ? dmy(r[0]).slice(0, 5) + " – " + dmy(r[1]) : "";
  }

  function render() {
    hideTip();
    renderBar();
    body.dataset.view = "";
    if (!loaded || (busy && !model)) {
      body.innerHTML = '<div class="card ov-state inline-loading" role="status">' + loader + esc(t("loading", { week: entry?.week || "" })) + "</div>";
      return;
    }
    if (error) { body.innerHTML = '<div class="card ov-state"><p class="bad">' + esc(error) + "</p></div>"; return; }
    if (!model) { body.innerHTML = '<div class="card ov-state"><p class="muted">' + esc(t("noReport")) + "</p></div>"; return; }
    body.classList.toggle("refreshing", busy);
    body.dataset.view = section;
    body.innerHTML = { overview, customers, sales: bySales, risk, cash }[section]();
    if (section === "customers") renderTable();
  }

  // ---------- Tổng quan ----------
  function delta(k) {
    const a = model.now[k], b = model.last[k];
    if (typeof a !== "number" || typeof b !== "number") return '<span class="muted">' + esc(t("noLast")) + "</span>";
    const d = a - b, up = d >= 0, y = MEANING[k] ?? 0;
    const cls = !d || y === 0 ? "neutral" : up === (y > 0) ? "good" : "bad";
    return '<span class="delta ' + cls + '">' + (d ? (up ? "▲ " : "▼ ") + esc(c(Math.abs(d))) : "＝") + "</span> " + esc(t("vsLast"));
  }
  function heroDelta(k) {
    const a = model.now[k], b = model.last[k];
    if (typeof a !== "number" || typeof b !== "number" || a === b) return "";
    const d = a - b;
    return ', <span class="' + (d > 0 ? "bad" : "good") + '">' + esc(t(d > 0 ? "up" : "down", { v: c(Math.abs(d)) })) + "</span>";
  }
  function overview() {
    const n = model.now, num = (k) => (typeof n[k] === "number" ? n[k] : 0);
    const hero = '<section class="card ov-hero"><p>' + format(t("hero"), {
      total: esc(c(num("tong_phai_thu"))), dTotal: heroDelta("tong_phai_thu"), overdue: esc(c(num("qua_han"))), dOverdue: heroDelta("qua_han"),
      bad: esc(c(num("no_xau"))), badN: num("so_khach_no_xau"), ceo: num("ceo_can_xem"),
    }) + '</p><p class="muted">' + format(t("heroCash"), { collected: esc(c(num("da_thu"))), paid: esc(c(num("da_tra_vendor"))),
      net: '<span class="' + (num("dong_tien_rong") >= 0 ? "good" : "bad") + '">' + esc(c(num("dong_tien_rong"))) + "</span>" }) + "</p></section>";
    const sub = {
      qua_han: esc(t("ofAr", { p: pct(num("qua_han"), num("tong_phai_thu"), lang()) })) + " · " + delta("qua_han"),
      no_xau: esc(t("badSub", { n: num("so_khach_no_xau"), ceo: num("ceo_can_xem") })) + " · " + delta("no_xau"),
      da_tra_vendor: esc(t("newBills", { v: c(num("no_vendor_moi")) })),
      dong_tien_rong: esc(t("netSub")),
    };
    const tiles = '<section class="ov-tiles four">' + ["tong_phai_thu", "qua_han", "no_xau", "da_thu"].map((k) => {
      const v = n[k];
      const tone = k === "qua_han" || k === "no_xau" ? "bad" : k === "dong_tien_rong" ? (num(k) >= 0 ? "good" : "bad") : k === "da_thu" ? "good" : "";
      const hist = HISTORY_KEY[k] ? model.history.map((h) => h[HISTORY_KEY[k]]) : [];
      return '<div class="card tile ' + tone + '"><span class="tile-label">' + esc(t("tiles." + k)) + "</span>" + sparkline(hist)
        + '<strong class="tile-value">' + esc(k === "so_khach" ? String(num(k)) : m(v)) + '</strong><span class="tile-sub">' + (sub[k] || delta(k)) + "</span></div>";
    }).join("") + "</section>";
    const list = model.customers;
    const tot = totals(list);
    const ageParts = tot.b.map((v, i) => ({ label: L().buckets[i], value: v, color: AGE_COLORS[i], dark: i >= 4 }));
    const hist = model.history.filter((h) => typeof h["Total AR"] === "number");
    const trend = hist.length >= 2 ? lineChart(["total", "overdue", "collected"].map((k) => ({ key: k, label: t("series." + k), color: SERIES[k],
      values: hist.map((h) => h[{ total: "Total AR", overdue: "Overdue", collected: "Collected" }[k]]) })), hist.map((h) => String(h.Week)), lang(), t("trend"))
      : '<p class="muted">' + esc(t("trendOne")) + "</p>";
    const top = list.filter((x) => x.overdue > 0.5).sort((a, b) => b.overdue - a.overdue).slice(0, 6);
    const stats = salesStats(list).filter((o) => o.overdue > 0.5).slice(0, 8);
    return hero + tiles + '<section class="ov-grid">'
      + card(t("aging"), t("agingSub", { v: c(tot.total) }), segmentBar(ageParts, lang()) + legend(ageParts, lang()))
      + card(t("trend"), "", trend + (hist.length >= 2 ? legend(["total", "overdue", "collected"].map((k) => ({ label: t("series." + k), color: SERIES[k],
        value: hist.at(-1)[{ total: "Total AR", overdue: "Overdue", collected: "Collected" }[k]] })), lang()) : ""))
      + card(t("topOverdue"), t("topSub"), barList(top.map((x) => ({ label: x.name, sub: L().tiers[x.tier], value: x.overdue, color: TIER_COLORS[x.tier],
        action: "customer:" + x.code, tipRows: custTip(x) })), lang()))
      + card(t("bySales"), t("bySalesSub"), barList(stats.map((o) => ({ label: o.salesman || L().noSales, value: o.overdue, color: SERIES.overdue,
        action: "sales:" + o.salesman, tipRows: [{ label: t("cols.amount"), value: m(o.amount) }, { label: t("cols.overdue"), value: m(o.overdue) },
          { label: t("cols.missing"), value: String(o.needReason) }] })), lang()))
      + "</section>";
  }
  const card = (title, sub, inner) => '<section class="card ov-card"><header><h3>' + esc(title) + "</h3>" + (sub ? '<p class="muted">' + esc(sub) + "</p>" : "")
    + "</header>" + inner + "</section>";
  const custTip = (x) => [{ label: t("cols.total"), value: m(x.total) }, { label: t("cols.overdue"), value: m(x.overdue) },
    { label: t("cols.tier"), value: L().tiers[x.tier] }, { label: t("cols.sales"), value: x.salesmen.join(", ") || L().noSales }];

  // ---------- Khách hàng ----------
  function customers() {
    const names = [...new Set(model.customers.flatMap((x) => x.salesmen))].sort((a, b) => a.localeCompare(b, "vi"));
    const opt = (v, label, cur) => '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(label) + "</option>";
    return '<section class="card ov-card ov-customers"><div class="ov-filters">'
      + '<input type="search" data-filter="q" placeholder="' + esc(t("search")) + '" aria-label="' + esc(t("search")) + '" value="' + esc(filter.q) + '">'
      + '<span class="select-wrap"><select data-filter="sales" aria-label="' + esc(t("allSales")) + '">' + opt("", t("allSales"), filter.sales)
      + names.map((s) => opt(s, s, filter.sales)).join("") + opt("-", L().noSales, filter.sales) + "</select></span>"
      + '<span class="select-wrap"><select data-filter="tier" aria-label="' + esc(t("allTiers")) + '">' + opt("", t("allTiers"), filter.tier)
      + TIERS.map((k) => opt(k, L().tiers[k], filter.tier)).join("") + "</select></span>"
      + '<span class="select-wrap"><select data-filter="bucket" aria-label="' + esc(t("allBuckets")) + '">' + opt("", t("allBuckets"), filter.bucket)
      + BUCKETS.map((_, i) => opt(String(i), L().buckets[i], filter.bucket)).join("") + "</select></span>"
      + '<span class="ov-count muted" role="status"></span><button type="button" class="small" data-action="clear">' + esc(t("clear")) + "</button></div>"
      + '<div class="table-wrap scroll"><table class="ov-table"><thead><tr>' + ["customer", "sales", "total", "overdue", "oldest", "tier", "level", "reason"]
        .map((k) => '<th class="' + (["total", "overdue"].includes(k) ? "num" : "") + '">' + esc(t("cols." + k)) + "</th>").join("")
      + "</tr></thead><tbody></tbody></table></div></section>";
  }
  function filtered() {
    const q = fold(filter.q.trim());
    return model.customers.filter((x) => (!filter.sales || (filter.sales === "-" ? !x.salesmen.length : x.salesmen.includes(filter.sales)))
      && (!filter.tier || x.tier === filter.tier) && (filter.bucket === "" || x.b[+filter.bucket] > 0.5)
      && (!q || fold([x.name, x.code, x.job, ...x.jobs.map((j) => j.job)].join(" ")).includes(q)))
      .sort((a, b) => b.overdue - a.overdue || b.total - a.total);
  }
  const tierBadge = (x) => '<span class="tier-badge" style="--c:' + TIER_COLORS[x.tier] + '">' + esc(L().tiers[x.tier]) + "</span>";
  const levelChip = (x) => '<span class="level l' + x.level + '">' + esc(L().levels[x.level] + (x.watchShown ? " " + x.watchShown : "")) + "</span>";
  function reasonCell(x) {
    if (x.reasonShown && !x.reasonFromLastWeek) return esc(x.reasonShown);
    return '<span class="muted">' + esc(L().noReason) + (x.reasonFromLastWeek ? " · " + format(L().lastWeek, { text: x.reasonShown }) : "") + "</span>";
  }
  function renderTable() {
    const rows = filtered();
    $(".ov-count").textContent = t("shown", { n: rows.length, total: model.customers.length });
    $(".ov-customers [data-action=clear]").disabled = !filter.q && !filter.sales && !filter.tier && filter.bucket === "";
    $(".ov-table tbody").innerHTML = rows.length ? rows.map((x) => '<tr class="ov-row' + (open === x.code ? " open" : "") + '" data-code="' + esc(x.code)
      + '" tabindex="0" aria-expanded="' + (open === x.code) + '"><td><b>' + esc(x.name) + "</b><small>" + esc(x.code + " · " + (x.term || t("noTerm")))
      + "</small>" + (x.ceo ? '<span class="chip amber">' + esc(t("ceo")) + "</span>" : "") + "</td><td>" + esc(x.salesmen.join(", ") || "—")
      + '</td><td class="num">' + esc(m(x.total)) + '</td><td class="num">' + esc(m(x.overdue)) + "</td><td>" + esc(x.overdue > 0.5 ? L().buckets[x.oldest] : "—")
      + "</td><td>" + tierBadge(x) + "</td><td>" + levelChip(x) + '</td><td class="ov-reason">' + reasonCell(x) + "</td></tr>"
      + (open === x.code ? '<tr class="ov-detail"><td colspan="8">' + detail(x) + "</td></tr>" : "")).join("")
      : '<tr><td colspan="8" class="muted">' + esc(t("noMatch")) + "</td></tr>";
  }
  function detail(x) {
    const pay = model.payers.find((p) => p.code.toUpperCase() === x.code.toUpperCase());
    const dW = x.lwTotal ? x.total - x.lwTotal : null;
    const tiles = [
      [t("detail.total"), m(x.total), dW === null ? esc(t("detail.newCustomer")) : '<span class="delta ' + (dW > 0 ? "bad" : dW < 0 ? "good" : "neutral") + '">'
        + (dW ? (dW > 0 ? "▲ " : "▼ ") + esc(c(Math.abs(dW))) : "＝") + "</span> " + esc(t("vsLast"))],
      [t("detail.overdue"), m(x.overdue), esc(pct(x.overdue, x.total, lang()))],
      [t("detail.oldest"), x.overdue > 0.5 ? L().buckets[x.oldest] : L().buckets[0], x.b[5] > 0.5 ? esc(t("detail.over120", { v: c(x.b[5]) })) : ""],
      [t("detail.paid"), pay ? m(pay.bank) : "—", pay ? "" : esc(t("detail.notPaid"))],
    ].map(([l, v, s]) => '<div class="tile"><span class="tile-label">' + esc(l) + '</span><strong class="tile-value">' + esc(v) + '</strong><span class="tile-sub">' + s + "</span></div>").join("");
    const trend = x.trend.map((r) => format(L().trend[r.key], { date: dmy(r.date), amount: c(r.amount) })).join(" ");
    const jobs = x.jobs.length ? '<table class="mini"><thead><tr><th>' + esc(t("cols.job")) + "</th><th>" + esc(t("cols.sales")) + "</th><th>" + esc(t("cols.status"))
      + '</th><th class="num">' + esc(t("cols.balance")) + "</th></tr></thead><tbody>" + x.jobs.map((j) => "<tr><td>" + esc(j.label) + "</td><td>" + esc(j.salesman || "—")
      + "</td><td>" + esc(j.status) + '</td><td class="num">' + esc(m(j.amount)) + "</td></tr>").join("") + "</tbody></table>" : '<p class="muted">' + esc(t("noJobs")) + "</p>";
    const inv = x.invoices.length ? '<table class="mini"><thead><tr><th>' + esc(t("cols.invoice")) + "</th><th>" + esc(t("cols.due")) + '</th><th class="num">'
      + esc(t("cols.balance")) + "</th></tr></thead><tbody>" + x.invoices.map((v) => "<tr><td>" + esc(v.no)
      + "<small>" + esc(dmy(v.date)) + "</small></td><td>" + esc(dmy(v.due) || "—") + (v.days ? '<small class="bad">' + esc(t("cols.days") + " "
        + t("days", { n: v.days })) + "</small>" : "") + '</td><td class="num">' + esc(m(v.amount)) + "</td></tr>").join("") + "</tbody></table>"
      : '<p class="muted">' + esc(t("noInvoices")) + "</p>";
    const sig = '<ul class="signals">' + L().signals.map((s, i) => '<li class="' + (x.signals[i] ? "on" : "") + '"><b>S' + (i + 1) + "</b> " + esc(s) + "</li>").join("") + "</ul>";
    return '<div class="ov-detail-body"><div class="ov-detail-head"><p>' + tierBadge(x) + " " + levelChip(x)
      + (x.check ? ' <span class="chip neutral">' + esc(t("check", { v: x.check.split(" ·")[0] })) + "</span>" : "")
      + x.alerts.map((a) => ' <span class="chip ' + (a.level === "red" ? "bad-chip" : a.level === "amber" ? "amber" : "neutral") + '">' + esc(a.type) + "</span>").join("")
      + "</p>" + (x.action ? '<p class="ov-action">' + esc(t("cols.action")) + ": " + esc(L().actions[x.action]) + "</p>" : "")
      + (trend ? '<p class="muted">' + esc(trend) + "</p>" : "") + '<button type="button" class="small" data-action="close">' + esc(t("detail.close")) + "</button></div>"
      + '<div class="ov-detail-tiles">' + tiles + '</div><div class="ov-detail-grid"><div><h4>' + esc(t("detail.jobs", { n: x.jobs.length })) + "</h4>" + jobs
      + "</div><div><h4>" + esc(t("detail.invoices", { n: x.invoices.length })) + "</h4>" + inv + "</div><div><h4>" + esc(t("detail.signals")) + "</h4>" + sig + "</div></div></div>";
  }

  // ---------- Sales ----------
  function bySales() {
    const stats = salesStats(model.customers), tot = stats.reduce((s, o) => s + o.amount, 0);
    return '<section class="card ov-card"><header><h3>' + esc(t("sections.sales")) + '</h3><p class="muted">' + esc(t("salesHint")) + "</p></header>"
      + '<div class="table-wrap scroll"><table class="ov-table"><thead><tr><th>' + esc(t("cols.sales")) + '</th><th class="num">' + esc(t("cols.amount"))
      + '</th><th class="num">' + esc(t("cols.share")) + '</th><th class="num">' + esc(t("cols.overdue")) + '</th><th class="num">' + esc(t("cols.bad"))
      + '</th><th class="num">' + esc(t("cols.customers")) + '</th><th class="num">' + esc(t("cols.jobs")) + '</th><th class="num">' + esc(t("cols.missing"))
      + "</th><th>" + esc(t("cols.bucket")) + "</th></tr></thead><tbody>" + stats.map((o) => '<tr class="ov-row" tabindex="0" data-action="sales:' + esc(o.salesman)
      + '"><td><b>' + esc(o.salesman || L().noSales) + '</b></td><td class="num">' + esc(m(o.amount)) + '</td><td class="num">' + esc(pct(o.amount, tot, lang()))
      + '</td><td class="num">' + esc(m(o.overdue)) + '</td><td class="num">' + esc(m(o.bad)) + '</td><td class="num">' + o.customers.length
      + '</td><td class="num">' + o.jobs + '</td><td class="num">' + (o.needReason ? '<span class="chip amber">' + o.needReason + "</span>" : "0") + '</td><td class="ov-age">'
      + segmentBar(o.b.map((v, i) => ({ label: L().buckets[i], value: v, color: AGE_COLORS[i] })), lang(), { tall: false }) + "</td></tr>").join("")
      + "</tbody></table></div></section>";
  }

  // ---------- Rủi ro ----------
  function risk() {
    const list = model.customers, totOver = list.reduce((s, x) => s + x.overdue, 0);
    const mix = ["N4", "N3", "N2", "N1", "X"].map((k) => {
      const cs = list.filter((x) => x.tier === k);
      return { label: k, value: cs.reduce((s, x) => s + x.overdue, 0), color: TIER_COLORS[k], action: "tier:" + k,
        sub: L().tiers[k].replace(/^\w+ · /, "") + " · " + t("cols.count") + ": " + cs.length,
        tipRows: [{ label: L().tiers[k], value: "" }, { label: t("cols.count"), value: String(cs.length) }, { label: pct(cs.reduce((s, x) => s + x.overdue, 0), totOver, lang()), value: m(cs.reduce((s, x) => s + x.overdue, 0)) }] };
    }).filter((x) => x.value > 0.5);
    const bad = list.filter((x) => x.tier === "N3" || x.tier === "N4").sort((a, b) => b.overdue - a.overdue);
    const badTable = bad.length ? '<div class="table-wrap scroll"><table class="ov-table"><thead><tr><th>' + esc(t("cols.customer")) + "</th><th>" + esc(t("cols.level"))
      + "</th><th>" + esc(t("cols.tier")) + '</th><th class="num">' + esc(t("cols.overdue")) + "</th><th>" + esc(t("cols.reason")) + "</th><th>" + esc(t("cols.action"))
      + "</th></tr></thead><tbody>" + bad.map((x) => '<tr class="ov-row" tabindex="0" data-action="customer:' + esc(x.code) + '"><td><b>' + esc(x.name) + "</b>"
      + (x.ceo ? '<span class="chip amber">' + esc(t("ceo")) + "</span>" : "") + "</td><td>" + levelChip(x) + "</td><td>" + tierBadge(x) + '</td><td class="num">'
      + esc(m(x.overdue)) + '</td><td class="ov-reason">' + reasonCell(x) + "</td><td><small>" + esc(L().actions[x.action] || "") + "</small></td></tr>").join("")
      + "</tbody></table></div>" : '<p class="muted">' + esc(t("noBad")) + "</p>";
    const cts = !model.has.Contracts ? '<p class="muted">' + esc(t("noSheet", { sheet: "Contracts" })) + "</p>" : !model.contracts.length
      ? '<p class="muted">' + esc(t("noContracts")) + "</p>" : '<div class="table-wrap scroll"><table class="ov-table"><thead><tr><th>' + esc(t("cols.alert")) + "</th><th>"
      + esc(t("cols.customer")) + "</th><th>" + esc(t("cols.sales")) + '</th><th class="num">' + esc(t("cols.balance")) + "</th><th>" + esc(t("cols.expiry"))
      + '</th><th class="num">' + esc(t("cols.left")) + "</th><th>" + esc(t("cols.note")) + "</th></tr></thead><tbody>" + model.contracts.map((a) => "<tr><td>"
      + '<span class="chip ' + (a.level === "red" ? "bad-chip" : a.level === "amber" ? "amber" : "neutral") + '">' + esc(a.type) + "</span></td><td>" + esc(a.name)
      + "</td><td>" + esc(a.salesman || "—") + '</td><td class="num">' + esc(m(a.balance)) + "</td><td>" + esc(dmy(a.expiry) || a.expiryText || "—")
      + '</td><td class="num">' + esc(a.daysLeft == null ? "—" : t("days", { n: a.daysLeft })) + "</td><td><small>" + esc(a.note) + "</small></td></tr>").join("")
      + "</tbody></table></div>";
    return '<p class="tab-hint">' + esc(t("riskHint")) + '</p><section class="ov-grid">' + card(t("tierMix"), "", barList(mix, lang()) || '<p class="muted">—</p>')
      + card(t("badList"), bad.length + " · " + c(bad.reduce((s, x) => s + x.overdue, 0)), badTable) + "</section>" + card(t("contracts"), "", cts);
  }

  // ---------- Phải trả & dòng tiền ----------
  function cash() {
    const n = model.now, num = (k) => (typeof n[k] === "number" ? n[k] : 0);
    const tiles = '<section class="ov-tiles four">' + ["tong_phai_tra", "da_tra_vendor", "da_thu", "dong_tien_rong"].map((k) => '<div class="card tile '
      + (k === "dong_tien_rong" ? (num(k) >= 0 ? "good" : "bad") : k === "da_thu" ? "good" : "") + '"><span class="tile-label">' + esc(t("tiles." + k))
      + '</span><strong class="tile-value">' + esc(m(n[k])) + '</strong><span class="tile-sub">' + ({
        da_tra_vendor: esc(t("newBills", { v: c(num("no_vendor_moi")) })),
        dong_tien_rong: esc(t("netSub")) }[k] || delta(k)) + "</span></div>").join("") + "</section>";
    const V = model.vendors.filter((v) => v.balance > 0.5).sort((a, b) => b.balance - a.balance);
    const vTot = V.reduce((s, v) => s + v.balance, 0);
    const vendors = V.length ? barList(V.slice(0, 14).map((v) => ({ label: v.name, value: v.balance, color: SERIES.total,
      tipRows: [{ label: t("cols.owed"), value: m(v.balance) }, { label: t("cols.paid"), value: m(v.paid) }] })), lang()) : '<p class="muted">' + esc(t("noVendors")) + "</p>";
    const ch = [["bank", "thu_ngan_hang", SERIES.collected], ["cash", "thu_tien_mat", "#2e9e63"], ["offset", "thu_can_tru", SERIES.total],
      ["fx", "thu_ty_gia_phi", "#f09a6a"], ["other", "thu_khac", "#a39fae"]].map(([k, key, color]) => ({ label: t("cols." + k), value: num(key), color }))
      .filter((x) => x.value > 0.5);
    const channels = ch.length ? segmentBar(ch, lang()) + legend(ch, lang()) : '<p class="muted">' + esc(t("noCash")) + "</p>";
    const P = model.payers.filter((p) => p.bank > 0.5).sort((a, b) => b.bank - a.bank).slice(0, 5);
    const payers = P.length ? barList(P.map((p) => ({ label: p.name, value: p.bank, color: SERIES.collected, action: "customer:" + p.code,
      tipRows: ["bank", "cash", "offset", "fx", "other"].map((k) => ({ label: t("cols." + k), value: m(p[k]) })) })), lang()) : '<p class="muted">' + esc(t("noCash")) + "</p>";
    return tiles + '<section class="ov-grid">' + card(t("vendors"), t("vendorsSub", { n: V.length, v: c(vTot) }), vendors)
      + '<div class="ov-stack">' + card(t("channels"), "", channels) + card(t("payers"), t("payersSub"), payers) + "</div></section>";
  }

  // ---------- sự kiện ----------
  function go(next) {
    section = next;
    render();
    body.scrollIntoView?.({ block: "nearest" });
  }
  root.addEventListener("click", (e) => {
    const s = e.target.closest("[data-section]");
    if (s) { go(s.dataset.section); return; }
    const row = e.target.closest(".ov-row[data-code]");
    const a = e.target.closest("[data-action]");
    if (a && root.contains(a)) {
      const [kind, ...rest] = a.dataset.action.split(":");
      const val = rest.join(":");
      if (kind === "clear") { Object.assign(filter, { q: "", sales: "", tier: "", bucket: "" }); open = null; render(); return; }
      if (kind === "close") { const code = open; open = null; renderTable(); root.querySelector('.ov-row[data-code="' + CSS.escape(code) + '"]')?.focus(); return; }
      if (kind === "customer") { Object.assign(filter, { q: "", sales: "", tier: "", bucket: "" }); open = val; go("customers"); scrollToOpen(); return; }
      if (kind === "sales") { Object.assign(filter, { q: "", sales: val || "-", tier: "", bucket: "" }); open = null; go("customers"); return; }
      if (kind === "tier") { Object.assign(filter, { q: "", sales: "", tier: val, bucket: "" }); open = null; go("customers"); return; }
    }
    if (row && !e.target.closest(".ov-detail")) { open = open === row.dataset.code ? null : row.dataset.code; renderTable(); scrollToOpen(); }
  });
  root.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const row = e.target.closest?.(".ov-row");
    if (!row || e.target !== row) return;
    e.preventDefault();
    row.click();
  });
  function scrollToOpen() {
    requestAnimationFrame(() => root.querySelector(".ov-row.open")?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }
  let typing = 0;
  root.addEventListener("input", (e) => {
    const f = e.target.dataset?.filter;
    if (!f) return;
    clearTimeout(typing);
    typing = setTimeout(() => { filter[f] = e.target.value; open = null; renderTable(); }, f === "q" ? 150 : 0);
  });
  root.addEventListener("change", (e) => {
    if (e.target.closest(".ov-week")) {
      const w = weeks.find((x) => x.id === e.target.value);
      if (w) show(w).catch(() => {});
    }
  });

  async function show(w) {
    entry = w;
    busy = true;
    error = null;
    render();
    try {
      const got = await sales.readCredit(w.id, SHEETS);
      item = got.item;
      model = parseCreditReport(got.sheets);
      if (open && !model.customers.some((x) => x.code === open)) open = null;
    } catch (e) {
      model = null;
      error = e.code === "credit_layout" ? t("layout", e.params) : t("error", { detail: e.message || String(e) });
    } finally {
      busy = false;
      loaded = true;
      body.classList.remove("refreshing");
      render();
    }
  }

  async function load() {
    try {
      weeks = await sales.reportWeeks();
    } catch (e) {
      weeks = [];
      error = t("error", { detail: e.message || String(e) });
    }
    if (!weeks.length) { loaded = true; render(); return; }
    await show(entry && weeks.find((w) => w.id === entry.id) || weeks[0]);
  }

  render();
  return { load, render, hasData: () => !!model, needsReason: () => (model ? model.customers.filter(needsReason).length : 0) };
}
