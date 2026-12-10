// Credit Dashboard cho người thấy hết (FD-06, đủ như dashboard cũ ở FD-08): đọc thẳng báo cáo tuần trên SharePoint.
// 6 mục chuyển bằng thanh sát nội dung; một bộ lọc chung (tìm, Sales, nhóm rủi ro, tuổi nợ) áp cho mọi mục trừ Phải trả;
// bấm tuổi nợ hay nhóm rủi ro trên biểu đồ là lọc; chọn một Sales là mở trang riêng của người đó; mỗi thẻ đổi được kiểu xem;
// "In / Lưu PDF" in cả 6 mục theo bộ lọc đang chọn. Ô số đầu trang là số cả công ty lấy từ sheet Summary.
import {
  SHEETS, BUCKETS, TIERS, parseCreditReport, totals, salesStats, needsReason, filterCustomers, isFiltering, salesDetail, handlers, vendorShare,
} from "./credit-model.js";
import { CREDIT_LABELS, dmy } from "./credit-labels.js";
import {
  AGE_COLORS, TIER_COLORS, SERIES, CAT_COLORS, OTHER_COLOR, money, compact, pct, tip, attachTips, attachLineCharts, hideTip, legend, barList,
  sparkline, lineChart, donut, dataTable, stackRows, columns, viewSwitch,
} from "./charts.js";
import { escapeHtml as esc, format, loader, setSegment } from "./view-controls.js";

const T = {
  vi: {
    sections: { overview: "Tổng quan", customers: "Khách hàng", sales: "Sales", risk: "Rủi ro", payables: "Phải trả", cash: "Dòng tiền" },
    sectionsNav: "Mục của dashboard", week: "Tuần báo cáo", openReport: "Mở báo cáo", print: "In / Lưu PDF",
    loading: "Đang đọc báo cáo {week}…", noReport: "Chưa có báo cáo tuần nào. Hãy chạy tuần trước.",
    error: "Không đọc được báo cáo: {detail}", layout: "Báo cáo thiếu sheet {sheet} đúng mẫu.",
    views: { donut: "Vòng", bar: "Cột", line: "Đường", table: "Bảng" }, viewsLabel: "Kiểu xem",
    filters: "Bộ lọc chung", tilesNote: "Ô số là của cả công ty; bộ lọc áp cho biểu đồ và bảng.", filterOff: "Bộ lọc khách không áp cho mục Phải trả.",
    vsLast: "so với tuần trước", noLast: "chưa có số tuần trước", total: "Tổng",
    tiles: { tong_phai_thu: "Tổng phải thu", qua_han: "Quá hạn", no_xau: "Nợ xấu (N3 + N4)", da_thu: "Thu được tuần này",
      tong_phai_tra: "Tổng phải trả vendor", da_tra_vendor: "Đã trả vendor tuần này", dong_tien_rong: "Dòng tiền ròng tuần này", so_khach: "Số khách còn nợ",
      no_vendor_moi: "Nợ vendor mới tuần này", so_vendor: "Số vendor còn nợ", thu_ngan_hang: "Tiền về ngân hàng tuần này" },
    ofAr: "{p} tổng phải thu", badSub: "{n} khách · {ceo} khách CEO cần xem", newBills: "nợ vendor mới {v}", netSub: "tiền về (NH + TM) − tiền trả vendor",
    ofCollected: "{p} tiền thu tuần này",
    aging: "Tuổi nợ phải thu", agingSub: "Tổng {v} · bấm một tuổi nợ để lọc", trend: "Xu hướng các tuần", trendOne: "Mới có một tuần, từ tuần sau thành đường",
    trendSub: "Số cả công ty", series: { total: "Tổng phải thu", overdue: "Quá hạn", collected: "Thu được" },
    topOverdue: "Quá hạn nhiều nhất", topSub: "Màu theo nhóm rủi ro · bấm để xem khách", bySales: "Quá hạn theo Sales", bySalesSub: "Tính theo job · bấm để mở trang Sales",
    search: "Tìm khách, mã, job", allSales: "Mọi Sales", allTiers: "Mọi nhóm", allBuckets: "Mọi tuổi nợ", shown: "{n}/{total} khách", clear: "Xoá lọc",
    noMatch: "Không có khách khớp bộ lọc.", cols: { customer: "Khách hàng", sales: "Sales", total: "Tổng nợ", overdue: "Quá hạn", oldest: "Nợ già nhất",
      tier: "Nhóm", level: "Mức", reason: "Lý do", share: "Tỷ trọng", bad: "Nợ xấu", customers: "Khách", jobs: "Job", missing: "Thiếu lý do",
      amount: "Phụ trách", job: "Job · hoá đơn", status: "Trạng thái", bucket: "Tuổi nợ", invoice: "Hoá đơn", due: "Hạn", days: "Quá hạn",
      alert: "Cảnh báo", balance: "Số tiền", expiry: "Hết hạn", left: "Còn lại", note: "Ghi chú", action: "Việc cần làm", vendor: "Vendor",
      owed: "Còn phải trả", paid: "Đã trả tuần này", bank: "Ngân hàng", cash: "Tiền mặt", offset: "Cấn trừ", fx: "Tỷ giá, phí", other: "Khác", count: "Số khách",
      week: "Tuần", channel: "Kênh" },
    noTerm: "chưa có term", ceo: "CEO cần xem", check: "Đối chiếu: {v}", days: "{n} ngày", noJobs: "Chưa có job.", noInvoices: "Không có hoá đơn.",
    detail: { total: "Tổng nợ", overdue: "Quá hạn", oldest: "Nợ già nhất", paid: "Trả trong tuần (ngân hàng)", newCustomer: "khách mới tuần này",
      notPaid: "chưa thấy tiền về tuần này", over120: "{v} trên 120 ngày", signals: "Dấu hiệu rủi ro", jobs: "Job đang nợ ({n})",
      invoices: "Hoá đơn còn nợ ({n})", close: "Đóng", age: "Tuổi nợ của khách", who: "Ai đang phụ trách", whoSub: "Theo số tiền của từng job · bấm để mở trang Sales" },
    salesAmt: "Phụ trách theo Sales", salesAmtSub: "{n} Sales · tính theo job · bấm để mở trang riêng", salesAge: "Tuổi nợ theo Sales",
    salesTable: "Bảng theo Sales", salesHint: "Bấm một Sales để mở trang riêng của người đó.", other: "Khác ({n})",
    back: "← Mọi Sales", sdHint: "Chỉ tính phần job của Sales này; bộ lọc chung vẫn áp.",
    sd: { amount: "Đang phụ trách", overdue: "Quá hạn", bad: "Nợ xấu (N3 + N4)", custJobs: "Khách · job", ofMine: "{p} phần phụ trách", badN: "{n} khách nợ xấu" },
    sdCust: "Khách của {name}", sdCustSub: "15 khách phụ trách nhiều nhất · màu theo tuổi nợ", sdAge: "Tuổi nợ phần {name} phụ trách",
    sdJobs: "Job đang nợ ({n})", sdRisk: "Khách nợ xấu",
    riskHint: "Nhóm tính lại theo lý do mới nhất trong file. Bấm một nhóm để lọc.",
    tierMix: "Quá hạn theo nhóm rủi ro", badList: "Khách nợ xấu (N3 + N4)", noBad: "Không có khách nợ xấu.", contracts: "Hợp đồng và credit term",
    noContracts: "Không có cảnh báo hợp đồng tuần này.", noSheet: "Báo cáo này không có sheet {sheet}.",
    vendors: "Mình đang nợ vendor nào", vendorsSub: "{n} vendor · {v} · 15 vendor nợ nhiều nhất", share: "Nợ vendor tập trung ở đâu",
    shareSub: "7 vendor lớn nhất và phần còn lại", restVendors: "{n} vendor khác", noVendors: "Chưa có số phải trả.",
    channels: "Tiền thu từ khách theo kênh", channelsSub: "Tổng {v}", payers: "Khách trả nhiều nhất tuần này", payersSub: "10 khách · theo tiền về ngân hàng",
    paidVendors: "Đã trả vendor nhiều nhất", paidVendorsSub: "10 vendor · tuần này", noCash: "Tuần này chưa có tiền thu.", noPaid: "Tuần này chưa trả vendor.",
    method: "Cách tính từng số nằm ở sheet Methodology trong báo cáo.",
    printFilter: "Bộ lọc: {f}", printNoFilter: "Không lọc, đủ mọi khách",
  },
  en: {
    sections: { overview: "Overview", customers: "Customers", sales: "Sales", risk: "Risk", payables: "Payables", cash: "Cash" },
    sectionsNav: "Dashboard sections", week: "Report week", openReport: "Open report", print: "Print / Save PDF",
    loading: "Reading the {week} report…", noReport: "No weekly report yet. Run the week first.",
    error: "Could not read the report: {detail}", layout: "The report has no {sheet} sheet in the expected layout.",
    views: { donut: "Donut", bar: "Bars", line: "Line", table: "Table" }, viewsLabel: "View",
    filters: "Shared filters", tilesNote: "Tiles show the whole company; filters apply to charts and tables.", filterOff: "Customer filters do not apply to Payables.",
    vsLast: "vs last week", noLast: "no figure for last week", total: "Total",
    tiles: { tong_phai_thu: "Total receivables", qua_han: "Overdue", no_xau: "Bad debt (N3 + N4)", da_thu: "Collected this week",
      tong_phai_tra: "Total payables", da_tra_vendor: "Paid to vendors this week", dong_tien_rong: "Net cash this week", so_khach: "Customers with balance",
      no_vendor_moi: "New vendor bills this week", so_vendor: "Vendors with balance", thu_ngan_hang: "Received in the bank this week" },
    ofAr: "{p} of receivables", badSub: "{n} customer(s) · {ceo} for the CEO", newBills: "new vendor bills {v}", netSub: "money in (bank + cash) − paid to vendors",
    ofCollected: "{p} of this week's collections",
    aging: "Receivables ageing", agingSub: "Total {v} · click an age to filter", trend: "Weekly trend", trendOne: "Only one week so far; the lines start next week",
    trendSub: "Whole company", series: { total: "Receivables", overdue: "Overdue", collected: "Collected" },
    topOverdue: "Largest overdue", topSub: "Colour by risk group · click to open the customer", bySales: "Overdue by salesman", bySalesSub: "By job · click to open the salesman's page",
    search: "Search customer, code, job", allSales: "All salesmen", allTiers: "All groups", allBuckets: "All ages", shown: "{n}/{total} customers", clear: "Clear filters",
    noMatch: "No customer matches the filters.", cols: { customer: "Customer", sales: "Salesman", total: "Balance", overdue: "Overdue", oldest: "Oldest debt",
      tier: "Group", level: "Level", reason: "Reason", share: "Share", bad: "Bad debt", customers: "Customers", jobs: "Jobs", missing: "Missing reason",
      amount: "Handled", job: "Job · invoice", status: "Status", bucket: "Age", invoice: "Invoice", due: "Due", days: "Overdue",
      alert: "Alert", balance: "Balance", expiry: "Expires", left: "Left", note: "Note", action: "Required action", vendor: "Vendor",
      owed: "Still owed", paid: "Paid this week", bank: "Bank", cash: "Cash", offset: "Offset", fx: "FX & fees", other: "Other", count: "Customers",
      week: "Week", channel: "Channel" },
    noTerm: "no term", ceo: "CEO to review", check: "Job check: {v}", days: "{n} days", noJobs: "No jobs.", noInvoices: "No invoices.",
    detail: { total: "Balance", overdue: "Overdue", oldest: "Oldest debt", paid: "Paid this week (bank)", newCustomer: "new this week",
      notPaid: "no money received this week", over120: "{v} over 120 days", signals: "Risk signals", jobs: "Open jobs ({n})",
      invoices: "Open invoices ({n})", close: "Close", age: "Customer ageing", who: "Who handles it", whoSub: "By job amount · click to open the salesman's page" },
    salesAmt: "Handled by salesman", salesAmtSub: "{n} salesmen · by job · click to open their page", salesAge: "Ageing by salesman",
    salesTable: "By salesman", salesHint: "Click a salesman to open their page.", other: "Other ({n})",
    back: "← All salesmen", sdHint: "Only this salesman's jobs count; the shared filters still apply.",
    sd: { amount: "Handling", overdue: "Overdue", bad: "Bad debt (N3 + N4)", custJobs: "Customers · jobs", ofMine: "{p} of what they handle", badN: "{n} bad-debt customer(s)" },
    sdCust: "{name}'s customers", sdCustSub: "Top 15 by amount handled · colour by age", sdAge: "Ageing of {name}'s share",
    sdJobs: "Open jobs ({n})", sdRisk: "Bad-debt customers",
    riskHint: "Groups recalculated from the latest reasons in the file. Click a group to filter.",
    tierMix: "Overdue by risk group", badList: "Bad-debt customers (N3 + N4)", noBad: "No bad-debt customers.", contracts: "Contracts and credit terms",
    noContracts: "No contract alerts this week.", noSheet: "This report has no {sheet} sheet.",
    vendors: "Vendors we owe", vendorsSub: "{n} vendor(s) · {v} · top 15", share: "Where payables concentrate",
    shareSub: "Top 7 vendors and the rest", restVendors: "{n} other vendor(s)", noVendors: "No payables figures.",
    channels: "Money from customers by channel", channelsSub: "Total {v}", payers: "Top payers this week", payersSub: "10 customers · by money received in the bank",
    paidVendors: "Most paid vendors", paidVendorsSub: "10 vendors · this week", noCash: "No collections this week.", noPaid: "No vendor payments this week.",
    method: "How each figure is calculated is in the report's Methodology sheet.",
    printFilter: "Filters: {f}", printNoFilter: "No filters, every customer",
  },
};
// Tăng là tốt (+1), xấu (-1) hay chỉ là thay đổi (0): màu của mũi tên so tuần trước
const MEANING = { tong_phai_thu: -1, qua_han: -1, no_xau: -1, da_thu: 1, thu_ngan_hang: 1, tong_phai_tra: 0, da_tra_vendor: 0, dong_tien_rong: 1,
  so_khach: 0, no_vendor_moi: 0, so_vendor: 0 };
const HISTORY_KEY = { tong_phai_thu: "Total AR", qua_han: "Overdue", no_xau: "Bad debt", da_thu: "Collected" };
const COUNTS = new Set(["so_khach", "so_vendor"]);
const SECTIONS = ["overview", "customers", "sales", "risk", "payables", "cash"];
const EMPTY = { q: "", sales: "", tier: "", bucket: "" };
// Kiểu xem của từng thẻ, kiểu đầu là mặc định (như dashboard cũ: Vòng/Cột/Bảng, xu hướng Đường/Cột/Bảng)
const VIEWS = {
  ovAge: ["donut", "bar", "table"], ovTrend: ["line", "bar", "table"], ovTop: ["bar", "table"], ovSales: ["bar", "table"],
  custAge: ["donut", "bar", "table"], custWho: ["donut", "bar", "table"],
  slAmt: ["bar", "donut", "table"], slAge: ["bar", "table"], sdCust: ["bar", "table"], sdAge: ["donut", "bar", "table"],
  tierMix: ["bar", "donut", "table"], pTop: ["bar", "table"], pShare: ["donut", "table"],
  chChannels: ["donut", "bar", "table"], chPayers: ["bar", "table"], chPaid: ["bar", "table"],
};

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
  const filter = { ...EMPTY };
  const views = {};
  let open = null;   // mã khách đang mở chi tiết
  let salesColors = new Map();   // màu theo Sales cố định cho cả tuần, không đổi khi lọc

  root.innerHTML = '<div class="ov-bar"><nav class="seg ov-tabs" role="group"><span class="glider" aria-hidden="true"></span>'
    + SECTIONS.map((s) => '<button type="button" data-section="' + s + '"></button>').join("") + '</nav><span class="sp"></span>'
    + '<span class="ov-period muted"></span><span class="select-wrap ov-week"><select></select></span><a class="ov-open" target="_blank" rel="noopener"></a>'
    + '<button type="button" class="small ov-print-button" data-action="print"></button></div>'
    + '<div class="ov-filters ov-filterbar" role="search"><input type="search" data-filter="q">'
    + '<span class="select-wrap"><select data-filter="sales"></select></span><span class="select-wrap"><select data-filter="tier"></select></span>'
    + '<span class="select-wrap"><select data-filter="bucket"></select></span><span class="ov-count muted" role="status"></span>'
    + '<button type="button" class="small" data-action="clear"></button><p class="ov-filter-note muted"></p></div>'
    + '<div class="ov-body" aria-live="polite"></div><div class="ov-print" hidden></div>';
  const $ = (s) => root.querySelector(s);
  const body = $(".ov-body");
  $(".ov-tabs").style.setProperty("--count", SECTIONS.length);
  attachTips(root);
  attachLineCharts(root);

  // ---------- khung chung ----------
  const rows = () => filterCustomers(model.customers, filter).sort((a, b) => b.overdue - a.overdue || b.total - a.total);
  const viewOf = (id) => (VIEWS[id].includes(views[id]) ? views[id] : VIEWS[id][0]);
  const pick = (id, map) => map[viewOf(id)]();
  const empty = (key, params) => '<p class="muted">' + esc(t(key, params)) + "</p>";
  const salesName = (s) => s || L().noSales;
  const colorOf = (s) => salesColors.get(s) || OTHER_COLOR;
  function card(title, sub, inner, id, cls = "") {
    const sw = id ? viewSwitch(id, VIEWS[id].map((k) => [k, t("views." + k)]), viewOf(id)).replace('role="group"', 'role="group" aria-label="' + esc(t("viewsLabel")) + '"') : "";
    return '<section class="card ov-card ' + cls + '"' + (id ? ' data-card="' + id + '"' : "") + "><header><div><h3>" + esc(title) + "</h3>"
      + (sub ? '<p class="muted">' + esc(sub) + "</p>" : "") + "</div>" + sw + "</header>" + inner + "</section>";
  }

  function renderBar() {
    root.querySelectorAll("[data-section]").forEach((b) => { b.textContent = t("sections." + b.dataset.section); });
    $(".ov-tabs").setAttribute("aria-label", t("sectionsNav"));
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
    const p = $(".ov-print-button");
    p.textContent = t("print");
    p.hidden = !model;
    const r = model?.range;
    $(".ov-period").textContent = r ? dmy(r[0]).slice(0, 5) + " – " + dmy(r[1]) : "";
  }

  function renderFilters() {
    const bar = $(".ov-filterbar");
    bar.hidden = !model || !!error;
    if (bar.hidden) return;
    bar.setAttribute("aria-label", t("filters"));
    const off = section === "payables";
    const opt = (v, label, cur) => '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(label) + "</option>";
    const names = [...new Set(model.customers.flatMap((x) => x.salesmen))].sort((a, b) => a.localeCompare(b, "vi"));
    const q = $('[data-filter="q"]');
    q.placeholder = t("search");
    q.setAttribute("aria-label", t("search"));
    if (q.value !== filter.q) q.value = filter.q;
    const fill = (key, html, label) => {
      const s = $('[data-filter="' + key + '"]');
      s.innerHTML = html;
      s.value = filter[key];
      s.setAttribute("aria-label", label);
    };
    fill("sales", opt("", t("allSales"), filter.sales) + names.map((s) => opt(s, s, filter.sales)).join("") + opt("-", L().noSales, filter.sales), t("allSales"));
    fill("tier", opt("", t("allTiers"), filter.tier) + TIERS.map((k) => opt(k, L().tiers[k], filter.tier)).join(""), t("allTiers"));
    fill("bucket", opt("", t("allBuckets"), filter.bucket) + BUCKETS.map((_, i) => opt(String(i), L().buckets[i], filter.bucket)).join(""), t("allBuckets"));
    bar.querySelectorAll("[data-filter]").forEach((el) => { el.disabled = off; });
    $(".ov-count").textContent = t("shown", { n: filterCustomers(model.customers, filter).length, total: model.customers.length });
    const clear = $(".ov-filterbar [data-action=clear]");
    clear.textContent = t("clear");
    clear.disabled = off || !isFiltering(filter);
    const note = off ? t("filterOff") : isFiltering(filter) && (section === "overview" || section === "cash") ? t("tilesNote") : "";
    $(".ov-filter-note").textContent = note;
    $(".ov-filter-note").hidden = !note;
  }

  const RENDER = { overview, customers, sales: () => (filter.sales ? salesPage(filter.sales === "-" ? "" : filter.sales) : salesList()), risk, payables, cash };
  function render() {
    hideTip();
    renderBar();
    renderFilters();
    if (!loaded || (busy && !model)) {
      body.dataset.view = "";
      body.innerHTML = '<div class="card ov-state inline-loading" role="status">' + loader + esc(t("loading", { week: entry?.week || "" })) + "</div>";
      return;
    }
    if (error || !model) {
      body.dataset.view = "";
      body.innerHTML = '<div class="card ov-state"><p class="' + (error ? "bad" : "muted") + '">' + esc(error || t("noReport")) + "</p></div>";
      return;
    }
    const keep = body.dataset.view === section ? body.scrollTop : 0;
    body.classList.toggle("refreshing", busy);
    body.dataset.view = section;
    body.innerHTML = RENDER[section]();
    if (section === "customers") renderTable();
    body.scrollTop = keep;
  }

  // ---------- ô số ----------
  const num = (k) => (typeof model.now[k] === "number" ? model.now[k] : 0);
  function delta(k) {
    const a = model.now[k], b = model.last[k];
    if (typeof a !== "number" || typeof b !== "number") return '<span class="muted">' + esc(t("noLast")) + "</span>";
    const d = a - b, up = d >= 0, y = MEANING[k] ?? 0;
    const cls = !d || y === 0 ? "neutral" : up === (y > 0) ? "good" : "bad";
    return '<span class="delta ' + cls + '">' + (d ? (up ? "▲ " : "▼ ") + esc(COUNTS.has(k) ? String(Math.abs(d)) : c(Math.abs(d))) : "＝") + "</span> " + esc(t("vsLast"));
  }
  const DETAIL = {
    qua_han: () => t("ofAr", { p: pct(num("qua_han"), num("tong_phai_thu"), lang()) }),
    no_xau: () => t("badSub", { n: num("so_khach_no_xau"), ceo: num("ceo_can_xem") }),
    da_tra_vendor: () => t("newBills", { v: c(num("no_vendor_moi")) }),
    dong_tien_rong: () => t("netSub"),
    thu_ngan_hang: () => t("ofCollected", { p: pct(num("thu_ngan_hang"), num("da_thu"), lang()) }),
  };
  /** Ô số; small (hàng 8 ô của Tổng quan): chỉ số so tuần trước, phần giải thích nằm trong khung nhắc khi rê chuột hoặc Tab tới ô. */
  function tile(k, small) {
    const detail = DETAIL[k]?.() || "";
    const withDelta = k === "qua_han" || k === "no_xau";
    const sub = small || !detail ? delta(k) : esc(detail) + (withDelta ? " · " + delta(k) : "");
    const tone = k === "qua_han" || k === "no_xau" ? "bad" : k === "dong_tien_rong" ? (num(k) >= 0 ? "good" : "bad") : k === "da_thu" || k === "thu_ngan_hang" ? "good" : "";
    const hist = !small && HISTORY_KEY[k] ? model.history.map((h) => h[HISTORY_KEY[k]]) : [];
    const value = COUNTS.has(k) ? String(num(k)) : m(model.now[k]);
    return '<div class="card tile ' + tone + '" data-tile="' + k + '"' + (small && detail ? tip(t("tiles." + k), [{ label: detail, value }]) : "") + '><span class="tile-label">'
      + esc(t("tiles." + k)) + "</span>" + sparkline(hist) + '<strong class="tile-value">' + esc(value) + '</strong><span class="tile-sub">' + sub + "</span></div>";
  }
  const tiles = (keys, cls = "") => '<section class="ov-tiles ' + cls + '">' + keys.map((k) => tile(k, cls === "eight")).join("") + "</section>";

  // ---------- biểu đồ dùng chung ----------
  /** Tuổi nợ: Vòng / Cột / Bảng; clickable thì bấm một tuổi nợ là lọc theo tuổi đó. */
  function ageView(id, b, clickable) {
    const parts = b.map((v, i) => ({ label: L().buckets[i], value: v, color: AGE_COLORS[i], dark: i >= 4, action: clickable ? "bucket:" + i : "" }));
    const total = b.reduce((s, v) => s + v, 0);
    const shown = parts.filter((p) => p.value > 0.5);
    if (!shown.length) return empty("noMatch");
    return pick(id, {
      donut: () => donut(parts, lang(), { center: t("total") }),
      bar: () => barList(shown.map((p) => ({ ...p, tipRows: [{ label: pct(p.value, total, lang()), value: m(p.value) }] })), lang()),
      table: () => dataTable([{ label: t("cols.bucket") }, { label: t("cols.balance"), num: 1 }, { label: t("cols.share"), num: 1 }],
        shown.map((p) => ({ cells: [p.label, m(p.value), pct(p.value, total, lang())], action: p.action }))),
    });
  }
  /** Phần theo Sales cho biểu đồ vòng: Sales có màu riêng giữ màu, còn lại gộp "Khác". */
  function salesParts(list, value, action) {
    const own = [], rest = { n: 0, v: 0 };
    for (const o of list) {
      const v = value(o);
      if (!(v > 0.5)) continue;
      if (salesColors.has(o.salesman)) own.push({ label: salesName(o.salesman), value: v, color: colorOf(o.salesman), action: action ? "sales:" + o.salesman : "" });
      else { rest.n += 1; rest.v += v; }
    }
    return rest.v > 0.5 ? [...own, { label: t("other", { n: rest.n }), value: rest.v, color: OTHER_COLOR }] : own;
  }
  const custTip = (x) => [{ label: t("cols.total"), value: m(x.total) }, { label: t("cols.overdue"), value: m(x.overdue) },
    { label: t("cols.tier"), value: L().tiers[x.tier] }, { label: t("cols.sales"), value: x.salesmen.join(", ") || L().noSales }];
  const tierBadge = (x) => '<span class="tier-badge" style="--c:' + TIER_COLORS[x.tier] + '">' + esc(L().tiers[x.tier]) + "</span>";
  const levelChip = (x) => '<span class="level l' + x.level + '">' + esc(L().levels[x.level] + (x.watchShown ? " " + x.watchShown : "")) + "</span>";
  const ageLegend = (b) => legend(b.map((v, i) => ({ label: L().buckets[i], value: v, color: AGE_COLORS[i] })).filter((p) => p.value > 0.5), lang());

  // ---------- Tổng quan ----------
  function overview() {
    const list = rows();
    const tot = totals(list);
    const hist = model.history.filter((h) => typeof h["Total AR"] === "number");
    const HK = { total: "Total AR", overdue: "Overdue", collected: "Collected" };
    const ser = ["total", "overdue", "collected"].map((k) => ({ key: k, label: t("series." + k), color: SERIES[k], values: hist.map((h) => h[HK[k]]) }));
    const labels = hist.map((h) => String(h.Week));
    const lastLegend = () => (hist.length ? legend(ser.map((s) => ({ label: s.label, color: s.color, value: s.values.at(-1) })), lang()).replace('class="legend"', 'class="legend inline"') : "");
    const trend = pick("ovTrend", {
      line: () => (hist.length >= 2 ? lineChart(ser, labels, lang(), t("trend")) + lastLegend() : empty("trendOne")),
      bar: () => (hist.length ? columns(ser, labels, lang(), t("trend")) + lastLegend() : empty("trendOne")),
      table: () => dataTable([{ label: t("cols.week") }, ...ser.map((s) => ({ label: s.label, num: 1 }))],
        [...hist].reverse().map((h) => ({ cells: [String(h.Week), ...ser.map((s) => m(h[HK[s.key]]))] }))),
    });
    const top = list.filter((x) => x.overdue > 0.5).slice(0, 6);
    const topView = !top.length ? empty("noMatch") : pick("ovTop", {
      bar: () => barList(top.map((x) => ({ label: x.name, sub: L().tiers[x.tier], value: x.overdue, color: TIER_COLORS[x.tier], action: "customer:" + x.code, tipRows: custTip(x) })), lang()),
      table: () => dataTable([{ label: t("cols.customer") }, { label: t("cols.tier") }, { label: t("cols.overdue"), num: 1 }],
        top.map((x) => ({ cells: [x.name, { html: tierBadge(x) }, m(x.overdue)], action: "customer:" + x.code }))),
    });
    const stats = salesStats(list).filter((o) => o.overdue > 0.5).slice(0, 6);
    const salesView = !stats.length ? empty("noMatch") : pick("ovSales", {
      bar: () => barList(stats.map((o) => ({ label: salesName(o.salesman), value: o.overdue, color: SERIES.overdue, action: "sales:" + o.salesman,
        tipRows: [{ label: t("cols.amount"), value: m(o.amount) }, { label: t("cols.overdue"), value: m(o.overdue) }, { label: t("cols.missing"), value: String(o.needReason) }] })), lang()),
      table: () => dataTable([{ label: t("cols.sales") }, { label: t("cols.overdue"), num: 1 }, { label: t("cols.missing"), num: 1 }],
        stats.map((o) => ({ cells: [salesName(o.salesman), m(o.overdue), String(o.needReason)], action: "sales:" + o.salesman }))),
    });
    return tiles(["tong_phai_thu", "qua_han", "no_xau", "da_thu", "tong_phai_tra", "da_tra_vendor", "dong_tien_rong", "so_khach"], "eight")
      + '<section class="ov-grid">'
      + card(t("aging"), t("agingSub", { v: c(tot.total) }), ageView("ovAge", tot.b, true), "ovAge")
      + card(t("trend"), t("trendSub"), trend, "ovTrend")
      + card(t("topOverdue"), t("topSub"), topView, "ovTop")
      + card(t("bySales"), t("bySalesSub"), salesView, "ovSales")
      + "</section>";
  }

  // ---------- Khách hàng ----------
  const HEAD = ["customer", "sales", "total", "overdue", "oldest", "tier", "level", "reason"];
  const tableHead = () => "<thead><tr>" + HEAD.map((k) => '<th class="' + (["total", "overdue"].includes(k) ? "num" : "") + '">' + esc(t("cols." + k)) + "</th>").join("") + "</tr></thead>";
  function customers() {
    return '<section class="card ov-card ov-customers"><div class="table-wrap scroll"><table class="ov-table">' + tableHead() + "<tbody></tbody></table></div></section>";
  }
  function reasonCell(x) {
    if (x.reasonShown && !x.reasonFromLastWeek) return esc(x.reasonShown);
    return '<span class="muted">' + esc(L().noReason) + (x.reasonFromLastWeek ? " · " + format(L().lastWeek, { text: x.reasonShown }) : "") + "</span>";
  }
  const rowHtml = (x, isOpen) => '<tr class="ov-row' + (isOpen ? " open" : "") + '" data-code="' + esc(x.code) + '" tabindex="0" aria-expanded="' + isOpen + '"><td><b>'
    + esc(x.name) + "</b><small>" + esc(x.code + " · " + (x.term || t("noTerm"))) + "</small>" + (x.ceo ? '<span class="chip amber">' + esc(t("ceo")) + "</span>" : "")
    + "</td><td>" + esc(x.salesmen.join(", ") || "—") + '</td><td class="num">' + esc(m(x.total)) + '</td><td class="num">' + esc(m(x.overdue)) + "</td><td>"
    + esc(x.overdue > 0.5 ? L().buckets[x.oldest] : "—") + "</td><td>" + tierBadge(x) + "</td><td>" + levelChip(x) + '</td><td class="ov-reason">' + reasonCell(x) + "</td></tr>";
  function renderTable() {
    const list = rows();
    if (open && !list.some((x) => x.code === open)) open = null;
    root.querySelector(".ov-customers tbody").innerHTML = list.length ? list.map((x) => rowHtml(x, open === x.code)
      + (open === x.code ? '<tr class="ov-detail"><td colspan="8">' + detail(x) + "</td></tr>" : "")).join("")
      : '<tr><td colspan="8" class="muted">' + esc(t("noMatch")) + "</td></tr>";
  }
  function detail(x) {
    const pay = model.payers.find((p) => p.code.toUpperCase() === x.code.toUpperCase());
    const dW = x.lwTotal ? x.total - x.lwTotal : null;
    const dTiles = [
      [t("detail.total"), m(x.total), dW === null ? esc(t("detail.newCustomer")) : '<span class="delta ' + (dW > 0 ? "bad" : dW < 0 ? "good" : "neutral") + '">'
        + (dW ? (dW > 0 ? "▲ " : "▼ ") + esc(c(Math.abs(dW))) : "＝") + "</span> " + esc(t("vsLast"))],
      [t("detail.overdue"), m(x.overdue), esc(pct(x.overdue, x.total, lang()))],
      [t("detail.oldest"), x.overdue > 0.5 ? L().buckets[x.oldest] : L().buckets[0], x.b[5] > 0.5 ? esc(t("detail.over120", { v: c(x.b[5]) })) : ""],
      [t("detail.paid"), pay ? m(pay.bank) : "—", pay ? "" : esc(t("detail.notPaid"))],
    ].map(([l, v, s]) => '<div class="tile"><span class="tile-label">' + esc(l) + '</span><strong class="tile-value">' + esc(v) + '</strong><span class="tile-sub">' + s + "</span></div>").join("");
    const trend = x.trend.map((r) => format(L().trend[r.key], { date: dmy(r.date), amount: c(r.amount) })).join(" ");
    const who = handlers(x);
    const whoTotal = who.reduce((s, h) => s + h.amount, 0);
    const whoParts = who.map((h) => ({ label: salesName(h.salesman), value: h.amount, color: colorOf(h.salesman), action: "sales:" + h.salesman }));
    const whoView = pick("custWho", {
      donut: () => donut(whoParts, lang(), { center: t("total") }),
      bar: () => barList(whoParts.filter((p) => p.value > 0.5).map((p) => ({ ...p, color: SERIES.total, tipRows: [{ label: pct(p.value, whoTotal, lang()), value: m(p.value) }] })), lang()),
      table: () => dataTable([{ label: t("cols.sales") }, { label: t("cols.amount"), num: 1 }, { label: t("cols.share"), num: 1 }],
        whoParts.map((p) => ({ cells: [p.label, m(p.value), pct(p.value, whoTotal, lang())], action: p.action }))),
    });
    const jobs = x.jobs.length ? '<table class="mini"><thead><tr><th>' + esc(t("cols.job")) + "</th><th>" + esc(t("cols.sales")) + "</th><th>" + esc(t("cols.status"))
      + '</th><th class="num">' + esc(t("cols.balance")) + "</th></tr></thead><tbody>" + x.jobs.map((j) => "<tr><td>" + esc(j.label) + "</td><td>" + esc(j.salesman || "—")
      + "</td><td>" + esc(j.status) + '</td><td class="num">' + esc(m(j.amount)) + "</td></tr>").join("") + "</tbody></table>" : empty("noJobs");
    const inv = x.invoices.length ? '<table class="mini"><thead><tr><th>' + esc(t("cols.invoice")) + "</th><th>" + esc(t("cols.due")) + '</th><th class="num">'
      + esc(t("cols.balance")) + "</th></tr></thead><tbody>" + x.invoices.map((v) => "<tr><td>" + esc(v.no)
      + "<small>" + esc(dmy(v.date)) + "</small></td><td>" + esc(dmy(v.due) || "—") + (v.days ? '<small class="bad">' + esc(t("cols.days") + " "
        + t("days", { n: v.days })) + "</small>" : "") + '</td><td class="num">' + esc(m(v.amount)) + "</td></tr>").join("") + "</tbody></table>"
      : empty("noInvoices");
    const sig = '<ul class="signals">' + L().signals.map((s, i) => '<li class="' + (x.signals[i] ? "on" : "") + '"><b>S' + (i + 1) + "</b> " + esc(s) + "</li>").join("") + "</ul>";
    return '<div class="ov-detail-body"><div class="ov-detail-head"><p>' + tierBadge(x) + " " + levelChip(x)
      + (x.check ? ' <span class="chip neutral">' + esc(t("check", { v: x.check.split(" ·")[0] })) + "</span>" : "")
      + x.alerts.map((a) => ' <span class="chip ' + (a.level === "red" ? "bad-chip" : a.level === "amber" ? "amber" : "neutral") + '">' + esc(a.type) + "</span>").join("")
      + "</p>" + (x.action ? '<p class="ov-action">' + esc(t("cols.action")) + ": " + esc(L().actions[x.action]) + "</p>" : "")
      + (trend ? '<p class="muted">' + esc(trend) + "</p>" : "") + '<button type="button" class="small" data-action="close">' + esc(t("detail.close")) + "</button></div>"
      + '<div class="ov-detail-tiles">' + dTiles + '</div><div class="ov-detail-charts">'
      + card(t("detail.age"), "", ageView("custAge", x.b, false), "custAge", "flat")
      + card(t("detail.who"), t("detail.whoSub"), whoView, "custWho", "flat")
      + '</div><div class="ov-detail-grid"><div><h4>' + esc(t("detail.jobs", { n: x.jobs.length })) + "</h4>" + jobs
      + "</div><div><h4>" + esc(t("detail.invoices", { n: x.invoices.length })) + "</h4>" + inv + "</div><div><h4>" + esc(t("detail.signals")) + "</h4>" + sig + "</div></div></div>";
  }

  // ---------- Sales ----------
  function salesTable(stats) {
    const tot = stats.reduce((s, o) => s + o.amount, 0);
    return '<div class="table-wrap scroll"><table class="ov-table"><thead><tr><th>' + esc(t("cols.sales")) + '</th><th class="num">' + esc(t("cols.amount"))
      + '</th><th class="num">' + esc(t("cols.share")) + '</th><th class="num">' + esc(t("cols.overdue")) + '</th><th class="num">' + esc(t("cols.bad"))
      + '</th><th class="num">' + esc(t("cols.customers")) + '</th><th class="num">' + esc(t("cols.jobs")) + '</th><th class="num">' + esc(t("cols.missing"))
      + "</th></tr></thead><tbody>" + stats.map((o) => '<tr class="ov-row" tabindex="0" data-action="sales:' + esc(o.salesman)
      + '"><td><b>' + esc(salesName(o.salesman)) + '</b></td><td class="num">' + esc(m(o.amount)) + '</td><td class="num">' + esc(pct(o.amount, tot, lang()))
      + '</td><td class="num">' + esc(m(o.overdue)) + '</td><td class="num">' + esc(m(o.bad)) + '</td><td class="num">' + o.customers.length
      + '</td><td class="num">' + o.jobs + '</td><td class="num">' + (o.needReason ? '<span class="chip amber">' + o.needReason + "</span>" : "0") + "</td></tr>").join("")
      + "</tbody></table></div>";
  }
  function salesList() {
    const stats = salesStats(rows());
    if (!stats.length) return '<div class="card ov-state">' + empty("noMatch") + "</div>";
    const tot = stats.reduce((s, o) => s + o.amount, 0);
    const amt = pick("slAmt", {
      bar: () => barList(stats.map((o) => ({ label: salesName(o.salesman), value: o.amount, color: SERIES.total, action: "sales:" + o.salesman,
        tipRows: [{ label: t("cols.amount"), value: m(o.amount) }, { label: t("cols.share"), value: pct(o.amount, tot, lang()) }, { label: t("cols.overdue"), value: m(o.overdue) }] })), lang()),
      donut: () => donut(salesParts(stats, (o) => o.amount, true), lang(), { center: t("total") }),
      table: () => dataTable([{ label: t("cols.sales") }, { label: t("cols.amount"), num: 1 }, { label: t("cols.share"), num: 1 }],
        stats.map((o) => ({ cells: [salesName(o.salesman), m(o.amount), pct(o.amount, tot, lang())], action: "sales:" + o.salesman }))),
    });
    const all = BUCKETS.map((_, i) => stats.reduce((s, o) => s + o.b[i], 0));
    const age = pick("slAge", {
      bar: () => stackRows(stats.map((o) => ({ label: salesName(o.salesman), action: "sales:" + o.salesman,
        parts: o.b.map((v, i) => ({ label: L().buckets[i], value: v, color: AGE_COLORS[i] })) })), lang()) + ageLegend(all),
      table: () => dataTable([{ label: t("cols.sales") }, ...BUCKETS.map((_, i) => ({ label: L().buckets[i], num: 1 }))],
        stats.map((o) => ({ cells: [salesName(o.salesman), ...o.b.map((v) => m(v))], action: "sales:" + o.salesman }))),
    });
    return '<p class="tab-hint">' + esc(t("salesHint")) + '</p><section class="ov-grid two">'
      + card(t("salesAmt"), t("salesAmtSub", { n: stats.length }), amt, "slAmt") + card(t("salesAge"), "", age, "slAge") + "</section>"
      + card(t("salesTable"), "", salesTable(stats), "", "ov-sales-table");
  }
  function salesPage(name) {
    const list = rows();
    const d = salesDetail(list, name);
    const who = salesName(name);
    const head = '<div class="ov-sales-head"><button type="button" class="small" data-action="sales-all">' + esc(t("back")) + "</button><h2>" + esc(who)
      + '</h2><p class="muted">' + esc(t("sdHint")) + "</p></div>";
    const bad = d.customers.filter((x) => x.customer.tier === "N3" || x.customer.tier === "N4").sort((a, b) => b.overdue - a.overdue);
    const tile4 = [
      ["amount", m(d.amount), esc(t("ofAr", { p: pct(d.amount, totals(model.customers).total, lang()) })), ""],
      ["overdue", m(d.overdue), esc(t("sd.ofMine", { p: pct(d.overdue, d.amount, lang()) })), "bad"],
      ["bad", m(d.bad), esc(t("sd.badN", { n: bad.length })), "bad"],
      ["custJobs", d.customers.length + " · " + d.jobCount, "", ""],
    ].map(([k, v, s, tone]) => '<div class="card tile ' + tone + '"><span class="tile-label">' + esc(t("sd." + k)) + '</span><strong class="tile-value">' + esc(v)
      + '</strong><span class="tile-sub">' + s + "</span></div>").join("");
    if (!d.customers.length) return head + '<section class="ov-tiles">' + tile4 + '</section><div class="card ov-state">' + empty("noMatch") + "</div>";
    const top = d.customers.slice(0, 15);
    const custView = pick("sdCust", {
      bar: () => stackRows(top.map((x) => ({ label: x.customer.name, sub: L().tiers[x.customer.tier], action: "customer:" + x.customer.code,
        parts: x.b.map((v, i) => ({ label: L().buckets[i], value: v, color: AGE_COLORS[i] })) })), lang()) + ageLegend(d.b),
      table: () => dataTable([{ label: t("cols.customer") }, { label: t("cols.tier") }, { label: t("cols.amount"), num: 1 }, { label: t("cols.overdue"), num: 1 }],
        d.customers.map((x) => ({ cells: [x.customer.name, { html: tierBadge(x.customer) }, m(x.amount), m(x.overdue)], action: "customer:" + x.customer.code }))),
    });
    const jobs = d.jobs.length ? dataTable([{ label: t("cols.job") }, { label: t("cols.customer") }, { label: t("cols.status") }, { label: t("cols.balance"), num: 1 }],
      d.jobs.map((k) => ({ cells: [k.job.label || k.job.job, k.customer.name, k.job.status || "—", m(k.job.amount)], action: "customer:" + k.customer.code })))
      : empty("noJobs");
    const risky = bad.length ? barList(bad.map((x) => ({ label: x.customer.name, sub: L().tiers[x.customer.tier], value: x.overdue, color: TIER_COLORS[x.customer.tier],
      action: "customer:" + x.customer.code, tipRows: custTip(x.customer) })), lang()) : empty("noBad");
    return head + '<section class="ov-tiles">' + tile4 + '</section><section class="ov-grid two">'
      + card(t("sdCust", { name: who }), t("sdCustSub"), custView, "sdCust") + card(t("sdAge", { name: who }), "", ageView("sdAge", d.b, true), "sdAge")
      + card(t("sdJobs", { n: d.jobs.length }), "", jobs) + card(t("sdRisk"), bad.length ? bad.length + " · " + c(d.bad) : "", risky) + "</section>";
  }

  // ---------- Rủi ro ----------
  function risk() {
    const list = rows(), totOver = list.reduce((s, x) => s + x.overdue, 0);
    const mix = ["N4", "N3", "N2", "N1", "X"].map((k) => {
      const cs = list.filter((x) => x.tier === k), v = cs.reduce((s, x) => s + x.overdue, 0);
      return { key: k, label: L().tiers[k], value: v, count: cs.length, color: TIER_COLORS[k], action: "tier:" + k,
        tipRows: [{ label: t("cols.count"), value: String(cs.length) }, { label: pct(v, totOver, lang()), value: m(v) }] };
    }).filter((x) => x.value > 0.5);
    const mixView = !mix.length ? empty("noMatch") : pick("tierMix", {
      bar: () => barList(mix.map((x) => ({ ...x, label: x.key, sub: x.label.replace(/^\w+ · /, "") + " · " + t("cols.count") + ": " + x.count })), lang()),
      donut: () => donut(mix, lang(), { center: t("total") }),
      table: () => dataTable([{ label: t("cols.tier") }, { label: t("cols.count"), num: 1 }, { label: t("cols.overdue"), num: 1 }, { label: t("cols.share"), num: 1 }],
        mix.map((x) => ({ cells: [x.label, String(x.count), m(x.value), pct(x.value, totOver, lang())], action: x.action }))),
    });
    const bad = list.filter((x) => x.tier === "N3" || x.tier === "N4");
    const badTable = bad.length ? '<div class="table-wrap scroll"><table class="ov-table"><thead><tr><th>' + esc(t("cols.customer")) + "</th><th>" + esc(t("cols.level"))
      + "</th><th>" + esc(t("cols.tier")) + '</th><th class="num">' + esc(t("cols.overdue")) + "</th><th>" + esc(t("cols.reason")) + "</th><th>" + esc(t("cols.action"))
      + "</th></tr></thead><tbody>" + bad.map((x) => '<tr class="ov-row" tabindex="0" data-action="customer:' + esc(x.code) + '"><td><b>' + esc(x.name) + "</b>"
      + (x.ceo ? '<span class="chip amber">' + esc(t("ceo")) + "</span>" : "") + "</td><td>" + levelChip(x) + "</td><td>" + tierBadge(x) + '</td><td class="num">'
      + esc(m(x.overdue)) + '</td><td class="ov-reason">' + reasonCell(x) + "</td><td><small>" + esc(L().actions[x.action] || "") + "</small></td></tr>").join("")
      + "</tbody></table></div>" : empty("noBad");
    const codes = new Set(list.map((x) => x.code.toUpperCase()));
    const cs = isFiltering(filter) ? model.contracts.filter((a) => codes.has(String(a.code || "").toUpperCase())) : model.contracts;
    const cts = !model.has.Contracts ? empty("noSheet", { sheet: "Contracts" }) : !cs.length ? empty("noContracts")
      : '<div class="table-wrap scroll"><table class="ov-table"><thead><tr><th>' + esc(t("cols.alert")) + "</th><th>"
      + esc(t("cols.customer")) + "</th><th>" + esc(t("cols.sales")) + '</th><th class="num">' + esc(t("cols.balance")) + "</th><th>" + esc(t("cols.expiry"))
      + '</th><th class="num">' + esc(t("cols.left")) + "</th><th>" + esc(t("cols.note")) + "</th></tr></thead><tbody>" + cs.map((a) => "<tr><td>"
      + '<span class="chip ' + (a.level === "red" ? "bad-chip" : a.level === "amber" ? "amber" : "neutral") + '">' + esc(a.type) + "</span></td><td>" + esc(a.name)
      + "</td><td>" + esc(a.salesman || "—") + '</td><td class="num">' + esc(m(a.balance)) + "</td><td>" + esc(dmy(a.expiry) || a.expiryText || "—")
      + '</td><td class="num">' + esc(a.daysLeft == null ? "—" : t("days", { n: a.daysLeft })) + "</td><td><small>" + esc(a.note) + "</small></td></tr>").join("")
      + "</tbody></table></div>";
    return '<p class="tab-hint">' + esc(t("riskHint") + " " + t("method")) + '</p><section class="ov-grid">' + card(t("tierMix"), "", mixView, "tierMix")
      + card(t("badList"), bad.length + " · " + c(bad.reduce((s, x) => s + x.overdue, 0)), badTable) + "</section>" + card(t("contracts"), "", cts);
  }

  // ---------- Phải trả ----------
  function payables() {
    const s = vendorShare(model.vendors, 7);
    const V = model.vendors.filter((v) => v.balance > 0.5).sort((a, b) => b.balance - a.balance);
    const vendorTip = (v) => [{ label: t("cols.owed"), value: m(v.balance) }, { label: t("cols.paid"), value: m(v.paid) }];
    const topView = !V.length ? empty("noVendors") : pick("pTop", {
      bar: () => barList(V.slice(0, 15).map((v) => ({ label: v.name, value: v.balance, color: SERIES.total, tipRows: vendorTip(v) })), lang()),
      table: () => dataTable([{ label: t("cols.vendor") }, { label: t("cols.owed"), num: 1 }, { label: t("cols.share"), num: 1 }, { label: t("cols.paid"), num: 1 }],
        V.map((v) => ({ cells: [v.name, m(v.balance), pct(v.balance, s.total, lang()), m(v.paid)] }))),
    });
    const parts = [...s.top.map((v, i) => ({ label: v.name, value: v.balance, color: CAT_COLORS[i] })),
      ...(s.rest > 0.5 ? [{ label: t("restVendors", { n: s.restCount }), value: s.rest, color: OTHER_COLOR }] : [])];
    const shareView = !V.length ? empty("noVendors") : pick("pShare", {
      donut: () => donut(parts, lang(), { center: t("total") }),
      table: () => dataTable([{ label: t("cols.vendor") }, { label: t("cols.owed"), num: 1 }, { label: t("cols.share"), num: 1 }],
        parts.map((p) => ({ cells: [p.label, m(p.value), pct(p.value, s.total, lang())] }))),
    });
    return tiles(["tong_phai_tra", "no_vendor_moi", "da_tra_vendor", "so_vendor"]) + '<section class="ov-grid two">'
      + card(t("vendors"), t("vendorsSub", { n: s.count, v: c(s.total) }), topView, "pTop") + card(t("share"), t("shareSub"), shareView, "pShare") + "</section>";
  }

  // ---------- Dòng tiền ----------
  function cash() {
    const ch = [["bank", "thu_ngan_hang", CAT_COLORS[0]], ["cash", "thu_tien_mat", CAT_COLORS[1]], ["offset", "thu_can_tru", CAT_COLORS[2]],
      ["fx", "thu_ty_gia_phi", CAT_COLORS[3]], ["other", "thu_khac", OTHER_COLOR]].map(([k, key, color]) => ({ label: t("cols." + k), value: num(key), color }))
      .filter((x) => x.value > 0.5);
    const chTotal = ch.reduce((s, x) => s + x.value, 0);
    const channels = !ch.length ? empty("noCash") : pick("chChannels", {
      donut: () => donut(ch, lang(), { center: t("total") }),
      bar: () => barList(ch.map((x) => ({ ...x, tipRows: [{ label: pct(x.value, chTotal, lang()), value: m(x.value) }] })), lang()),
      table: () => dataTable([{ label: t("cols.channel") }, { label: t("cols.balance"), num: 1 }, { label: t("cols.share"), num: 1 }],
        ch.map((x) => ({ cells: [x.label, m(x.value), pct(x.value, chTotal, lang())] }))),
    });
    const codes = new Set(rows().map((x) => x.code.toUpperCase()));
    const P = model.payers.filter((p) => p.bank > 0.5 && (!isFiltering(filter) || codes.has(p.code.toUpperCase()))).sort((a, b) => b.bank - a.bank).slice(0, 10);
    const payers = !P.length ? empty("noCash") : pick("chPayers", {
      bar: () => barList(P.map((p) => ({ label: p.name, value: p.bank, color: SERIES.collected, action: "customer:" + p.code,
        tipRows: ["bank", "cash", "offset", "fx", "other"].map((k) => ({ label: t("cols." + k), value: m(p[k]) })) })), lang()),
      table: () => dataTable([{ label: t("cols.customer") }, ...["bank", "cash", "offset", "fx", "other"].map((k) => ({ label: t("cols." + k), num: 1 }))],
        P.map((p) => ({ cells: [p.name, ...["bank", "cash", "offset", "fx", "other"].map((k) => m(p[k]))], action: "customer:" + p.code }))),
    });
    const PV = model.vendors.filter((v) => v.paid > 0.5).sort((a, b) => b.paid - a.paid).slice(0, 10);
    const paid = !PV.length ? empty("noPaid") : pick("chPaid", {
      bar: () => barList(PV.map((v) => ({ label: v.name, value: v.paid, color: SERIES.total, tipRows: [{ label: t("cols.paid"), value: m(v.paid) }, { label: t("cols.owed"), value: m(v.balance) }] })), lang()),
      table: () => dataTable([{ label: t("cols.vendor") }, { label: t("cols.paid"), num: 1 }, { label: t("cols.owed"), num: 1 }],
        PV.map((v) => ({ cells: [v.name, m(v.paid), m(v.balance)] }))),
    });
    return tiles(["da_thu", "thu_ngan_hang", "da_tra_vendor", "dong_tien_rong"]) + '<section class="ov-grid three">'
      + card(t("channels"), t("channelsSub", { v: c(chTotal) }), channels, "chChannels") + card(t("payers"), t("payersSub"), payers, "chPayers")
      + card(t("paidVendors"), t("paidVendorsSub"), paid, "chPaid") + "</section>";
  }

  // ---------- In / Lưu PDF ----------
  function filterText() {
    if (!isFiltering(filter)) return t("printNoFilter");
    return [filter.q && "“" + filter.q + "”", filter.sales && (filter.sales === "-" ? L().noSales : filter.sales), filter.tier && L().tiers[filter.tier],
      filter.bucket !== "" && L().buckets[+filter.bucket]].filter(Boolean).join(" · ");
  }
  function printAll() {
    const box = $(".ov-print");
    const keep = { section, open };
    open = null;
    const parts = SECTIONS.map((s) => {
      section = s;
      const inner = s === "customers" ? '<table class="ov-table">' + tableHead() + "<tbody>" + rows().map((x) => rowHtml(x, false)).join("") + "</tbody></table>" : RENDER[s]();
      return '<section class="print-section" data-view="' + s + '"><h2>' + esc(t("sections." + s)) + "</h2>" + inner + "</section>";
    });
    ({ section, open } = keep);
    const r = model.range;
    box.innerHTML = '<header class="print-head"><h1>Credit Dashboard · ' + esc(entry?.week || "") + "</h1><p>" + esc((r ? dmy(r[0]) + " – " + dmy(r[1]) + " · " : "")
      + t("printFilter", { f: filterText() })) + '</p><p class="muted">' + esc(t("method")) + "</p></header>" + parts.join("");
    box.querySelectorAll("[data-card-view], [data-action], [tabindex]").forEach((el) => { el.removeAttribute("tabindex"); });
    box.hidden = false;
    document.body.classList.add("printing");
    const done = () => {
      window.removeEventListener("afterprint", done);
      document.body.classList.remove("printing");
      box.hidden = true;
      box.innerHTML = "";
    };
    window.addEventListener("afterprint", done);
    window.print();
  }

  // ---------- sự kiện ----------
  function go(next) {
    section = next;
    render();
    body.scrollIntoView?.({ block: "nearest" });
  }
  const press = (el) => el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  root.addEventListener("click", (e) => {
    const s = e.target.closest("[data-section]");
    if (s) { go(s.dataset.section); return; }
    const v = e.target.closest("[data-card-view]");
    if (v) {
      const [id, key] = v.dataset.cardView.split(":");
      views[id] = key;
      if (section === "customers") renderTable(); else render();
      root.querySelector('.ov-body [data-card-view="' + CSS.escape(id + ":" + key) + '"]')?.focus();
      return;
    }
    const row = e.target.closest(".ov-row[data-code]");
    const a = e.target.closest("[data-action]");
    if (a && root.contains(a) && !a.closest(".ov-print")) {
      const [kind, ...rest] = a.dataset.action.split(":");
      const val = rest.join(":");
      if (kind === "print") { printAll(); return; }
      if (kind === "clear") { Object.assign(filter, EMPTY); open = null; render(); return; }
      if (kind === "close") { const code = open; open = null; renderTable(); root.querySelector('.ov-row[data-code="' + CSS.escape(code) + '"]')?.focus(); return; }
      if (kind === "customer") {
        if (!rows().some((x) => x.code === val)) Object.assign(filter, EMPTY);
        open = val; go("customers"); scrollToOpen(); return;
      }
      if (kind === "sales") { filter.sales = val || "-"; open = null; go("sales"); return; }
      if (kind === "sales-all") { filter.sales = ""; go("sales"); return; }
      if (kind === "tier") { filter.tier = filter.tier === val ? "" : val; open = null; render(); return; }
      if (kind === "bucket") { filter.bucket = filter.bucket === val ? "" : val; open = null; render(); return; }
    }
    if (row && !e.target.closest(".ov-detail")) { open = open === row.dataset.code ? null : row.dataset.code; renderTable(); scrollToOpen(); }
  });
  root.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const el = e.target;
    if (el.tagName === "BUTTON" || el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "A") return;
    if (!el.matches?.(".ov-row, [data-action]")) return;
    e.preventDefault();
    press(el);
  });
  function scrollToOpen() {
    requestAnimationFrame(() => root.querySelector(".ov-row.open")?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }
  let typing = 0;
  root.addEventListener("input", (e) => {
    const f = e.target.dataset?.filter;
    if (!f) return;
    clearTimeout(typing);
    typing = setTimeout(() => { filter[f] = e.target.value; open = null; render(); }, f === "q" ? 150 : 0);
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
      salesColors = new Map(salesStats(model.customers).slice(0, CAT_COLORS.length).map((o, i) => [o.salesman, CAT_COLORS[i]]));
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
