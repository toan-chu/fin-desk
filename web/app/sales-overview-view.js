// Tab Tổng quan cho Sales (FD-07): khách của chính mình trong tuần đang mở — tổng nợ, quá hạn, sắp đến hạn,
// khách cần lý do; ai nợ lâu nhất; hoá đơn sắp đến hạn. Cùng tập khách với tab Lý do (lọc theo tên trên báo cáo).
import { SALES_SHEETS, parseCreditReport, customersFor, totals, dueSoon, longestOverdue, needsReason } from "./credit-model.js";
import { CREDIT_LABELS, dmy } from "./credit-labels.js";
import { AGE_COLORS, money, compact, pct, attachTips, hideTip, segmentBar, legend } from "./charts.js";
import { escapeHtml as esc, format, loader } from "./view-controls.js";

const DUE_DAYS = 14;
const T = {
  vi: {
    title: "Khách của bạn", titleTeam: "Khách của bạn và team", team: "Team: {names}", period: "Tuần {week} · kỳ {range}", loading: "Đang đọc báo cáo tuần…",
    notOpen: "Chưa có tuần nào mở cho Sales. Khi FIN mở tuần mới, số của bạn hiện ở đây.",
    noCustomers: "Báo cáo tuần {week} không có khách nào ghi tên bạn.", error: "Không đọc được báo cáo: {detail}",
    total: "Tổng nợ khách của bạn", totalTeam: "Tổng nợ của bạn và team", overdue: "Quá hạn", due: "Sắp đến hạn {n} ngày", need: "Khách cần lý do",
    customers: "{n} khách", ofTotal: "{p} tổng nợ", invoices: "{n} hoá đơn", needSub: "quá hạn, chưa ghi lý do tuần này", allDone: "Đã đủ lý do",
    write: "Ghi lý do cho {n} khách", vsLast: "so với tuần trước", noLast: "chưa có số tuần trước",
    aging: "Tuổi nợ khách của bạn", agingTeam: "Tuổi nợ của bạn và team", longest: "Nợ lâu nhất", longestSub: "Xếp theo số ngày quá hạn của hoá đơn cũ nhất",
    soon: "Sắp đến hạn", soonSub: "Hoá đơn có hạn trong {n} ngày sau ngày chốt {date}", noOverdue: "Không có khách quá hạn.", noSoon: "Không có hoá đơn nào sắp đến hạn.",
    cols: { customer: "Khách hàng", days: "Quá hạn lâu nhất", overdue: "Tiền quá hạn", reason: "Lý do", due: "Hạn", invoice: "Hoá đơn", amount: "Số tiền", left: "Còn" },
    daysN: "{n} ngày", leftN: "{n} ngày", missing: "Chưa có lý do", has: "Đã có lý do",
  },
  en: {
    title: "Your customers", titleTeam: "Your and your team's customers", team: "Team: {names}", period: "Week {week} · period {range}", loading: "Reading the weekly report…",
    notOpen: "No week is open for Sales yet. Your figures appear here once FIN opens the new week.",
    noCustomers: "The {week} report has no customers under your name.", error: "Could not read the report: {detail}",
    total: "Your customers owe", totalTeam: "You and your team are owed", overdue: "Overdue", due: "Due in the next {n} days", need: "Customers needing a reason",
    customers: "{n} customer(s)", ofTotal: "{p} of the balance", invoices: "{n} invoice(s)", needSub: "overdue, no reason this week", allDone: "All reasons in",
    write: "Enter reasons for {n} customer(s)", vsLast: "vs last week", noLast: "no figure for last week",
    aging: "Ageing of your customers", agingTeam: "Ageing for you and your team", longest: "Longest overdue", longestSub: "By days overdue of the oldest invoice",
    soon: "Coming due", soonSub: "Invoices due within {n} days after the cut-off {date}", noOverdue: "No overdue customers.", noSoon: "No invoices coming due.",
    cols: { customer: "Customer", days: "Longest overdue", overdue: "Overdue", reason: "Reason", due: "Due", invoice: "Invoice", amount: "Amount", left: "In" },
    daysN: "{n} days", leftN: "{n} days", missing: "No reason yet", has: "Reason given",
  },
};

export function createSalesOverviewView(root, sales, { getLang, onOpenReasons }) {
  const lang = () => getLang();
  const t = (key, params) => {
    const v = key.split(".").reduce((o, k) => o?.[k], T[lang()]);
    return typeof v === "string" && params ? format(v, params) : v;
  };
  const m = (v) => money(v, lang()), c = (v) => compact(v, lang());
  let model = null, mine = [], week = "", error = null, loaded = false, open = true;
  attachTips(root);

  function delta(now, last) {
    if (!last) return '<span class="muted">' + esc(t("noLast")) + "</span>";
    const d = now - last;
    return '<span class="delta ' + (d > 0.5 ? "bad" : d < -0.5 ? "good" : "neutral") + '">' + (Math.abs(d) >= 0.5 ? (d > 0 ? "▲ " : "▼ ") + esc(c(Math.abs(d))) : "＝")
      + "</span> " + esc(t("vsLast"));
  }

  function render() {
    hideTip();
    if (!loaded) { root.innerHTML = '<div class="card ov-state inline-loading" role="status">' + loader + esc(t("loading")) + "</div>"; return; }
    if (error) { root.innerHTML = '<div class="card ov-state"><p class="bad">' + esc(error) + "</p></div>"; return; }
    if (!open) { root.innerHTML = '<div class="card ov-state"><p class="muted">' + esc(t("notOpen")) + "</p></div>"; return; }
    if (!mine.length) { root.innerHTML = '<div class="card ov-state"><p class="muted">' + esc(t("noCustomers", { week })) + "</p></div>"; return; }
    const L = CREDIT_LABELS[lang()];
    const tot = totals(mine), soon = dueSoon(model, mine, DUE_DAYS), soonSum = soon.reduce((s, v) => s + v.amount, 0);
    const range = model.range ? dmy(model.range[0]).slice(0, 5) + " – " + dmy(model.range[1]) : "";
    const tile = (cls, label, value, sub) => '<div class="card tile ' + cls + '"><span class="tile-label">' + esc(label) + '</span><strong class="tile-value">'
      + esc(value) + '</strong><span class="tile-sub">' + sub + "</span></div>";
    const need = tot.needReason;
    const team = sales.teamNames(), lead = team.length > 0;   // quản lý: khách của mình và của team (FD-12)
    const head = '<header class="so-head"><h2>' + esc(t(lead ? "titleTeam" : "title")) + '</h2><span class="muted">' + esc(t("period", { week, range })) + "</span>"
      + (lead ? '<span class="muted so-team">' + esc(t("team", { names: team.join(", ") })) + "</span>" : "")
      + '<span class="sp"></span>' + (need ? '<button type="button" class="next" data-action="reasons">' + esc(t("write", { n: need })) + "</button>"
        : '<span class="chip good">✓ ' + esc(t("allDone")) + "</span>") + "</header>";
    const tiles = '<section class="ov-tiles four">'
      + tile("", t(lead ? "totalTeam" : "total"), m(tot.total), esc(t("customers", { n: tot.customers })) + " · " + delta(tot.total, tot.lastTotal))
      + tile("bad", t("overdue"), m(tot.overdue), esc(t("ofTotal", { p: pct(tot.overdue, tot.total, lang()) })) + " · " + delta(tot.overdue, tot.lastOverdue))
      + tile("amber", t("due", { n: DUE_DAYS }), m(soonSum), esc(t("invoices", { n: soon.length })))
      + tile(need ? "amber" : "good", t("need"), String(need), esc(need ? t("needSub") : t("allDone")))
      + "</section>";
    const parts = tot.b.map((v, i) => ({ label: L.buckets[i], value: v, color: AGE_COLORS[i], dark: i >= 4 }));
    const aging = '<section class="card ov-card"><header><h3>' + esc(t(lead ? "agingTeam" : "aging")) + "</h3></header>" + segmentBar(parts, lang()) + legend(parts, lang()) + "</section>";
    const longest = longestOverdue(mine, 10);
    const lt = longest.length ? '<div class="table-wrap scroll"><table class="ov-table"><thead><tr><th>' + esc(t("cols.customer")) + '</th><th class="num">'
      + esc(t("cols.days")) + '</th><th class="num">' + esc(t("cols.overdue")) + "</th><th>" + esc(t("cols.reason")) + "</th></tr></thead><tbody>"
      + longest.map((x) => "<tr><td><b>" + esc(x.name) + "</b><small>" + esc([x.code, L.buckets[x.oldest], ...(lead ? x.salesmen : [])].join(" · ")) + '</small></td><td class="num">'
        + esc(x.maxDays != null ? t("daysN", { n: x.maxDays }) : L.buckets[x.oldest]) + '</td><td class="num">' + esc(m(x.overdue)) + "</td><td>"
        + (needsReason(x) ? '<span class="chip amber">' + esc(t("missing")) + "</span>" : '<span class="so-reason">' + esc(x.reason) + "</span>") + "</td></tr>").join("")
      + "</tbody></table></div>" : '<p class="muted">' + esc(t("noOverdue")) + "</p>";
    const st = soon.length ? '<div class="table-wrap scroll"><table class="ov-table"><thead><tr><th>' + esc(t("cols.due")) + "</th><th>" + esc(t("cols.customer"))
      + "</th><th>" + esc(t("cols.invoice")) + '</th><th class="num">' + esc(t("cols.amount")) + '</th><th class="num">' + esc(t("cols.left")) + "</th></tr></thead><tbody>"
      + soon.map((v) => "<tr><td>" + esc(dmy(v.due)) + "</td><td>" + esc(v.customer.name) + "</td><td>" + esc(v.no) + '</td><td class="num">' + esc(m(v.amount))
        + '</td><td class="num">' + esc(t("leftN", { n: Math.round((v.due - model.asOf) / 864e5) })) + "</td></tr>").join("")
      + "</tbody></table></div>" : '<p class="muted">' + esc(t("noSoon")) + "</p>";
    root.innerHTML = '<div class="ov-body so-body">' + head + tiles + aging + '<section class="ov-grid">'
      + '<section class="card ov-card"><header><h3>' + esc(t("longest")) + '</h3><p class="muted">' + esc(t("longestSub")) + "</p></header>" + lt + "</section>"
      + '<section class="card ov-card"><header><h3>' + esc(t("soon")) + '</h3><p class="muted">' + esc(t("soonSub", { n: DUE_DAYS, date: dmy(model.asOf) }))
      + "</p></header>" + st + "</section></section></div>";
  }

  root.addEventListener("click", (e) => { if (e.target.closest("[data-action=reasons]")) onOpenReasons?.(); });

  async function load() {
    error = null;
    try {
      await sales.reloadCurrent();
      const id = sales.current?.report?.id;
      open = !!id;
      if (id) {
        week = sales.current.week || "";
        model = parseCreditReport((await sales.readCredit(id, SALES_SHEETS)).sheets);
        mine = customersFor(model, sales.myNames());
      }
    } catch (e) {
      error = e.code === "credit_layout" ? t("error", { detail: e.params.sheet }) : t("error", { detail: e.message || String(e) });
    } finally {
      loaded = true;
      render();
    }
  }

  render();
  return { load, render };
}
