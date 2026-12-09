// Phép thử credit-model.js trên báo cáo GIẢ do chính động cơ sinh (credit-report.json, make_credit_fixture.py).
// Phép so chính: chạy luật của dashboard cũ (web/debtor/charts.js, cắt đúng đoạn đọc và tính) trên cùng dữ liệu,
// mọi khách phải ra cùng nhóm rủi ro, cùng dấu hiệu S1–S7, cùng mức màu, cùng việc cần làm.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  parseCreditReport, applyRisk, customersFor, totals, dueSoon, longestOverdue, salesStats, needsReason, promiseDate, toDate,
  filterCustomers, isFiltering, salesDetail, handlers, vendorShare,
} from "../app/credit-model.js";

const fixture = JSON.parse(readFileSync(new URL("./credit-report.json", import.meta.url), "utf8"));
const sheets = () => structuredClone(fixture.sheets);
const RISK = "AR Risk";

/** Luật cũ: lấy đoạn hằng số (dòng 11–47) và đoạn đọc + tính (dòng 91–348) của charts.js, chạy với XLSX giả. */
function legacy() {
  const lines = readFileSync(new URL("../debtor/charts.js", import.meta.url), "utf8").split(/\r?\n/);
  const src = lines.slice(10, 47).join("\n") + "\n" + lines.slice(90, 348).join("\n");
  const make = new Function("XLSX", `${src}\nreturn { parse };`);
  return (raw) => make({ utils: { sheet_to_json: (ws) => ws } }).parse({ Sheets: raw });
}

function withReasons(raw, reasons) {
  const R = raw.Receivables;
  const h = R.findIndex((r) => r.includes("Reason for late payment"));
  const col = R[h].indexOf("Reason for late payment");
  for (const r of R.slice(h + 1)) if (reasons[r[1]] !== undefined) r[col] = reasons[r[1]];
  return raw;
}

const ACTION = { N4: /^Chuyển hồ sơ/, N3_120: /^Dừng cấp dịch vụ mới\. Chốt/, N3: /^Dừng cấp dịch vụ mới\. Yêu cầu/, "": /^$/ };

function sameAsLegacy(raw) {
  const old = legacy()(structuredClone(raw));
  const now = parseCreditReport(structuredClone(raw));
  assert.equal(now.customers.length, old.cust.length);
  for (const c of now.customers) {
    const o = old.cust.find((x) => x.code === c.code);
    const tag = c.code;
    assert.equal(c.tier, o.tierKey === "0" ? "N0" : o.tierKey, tag + " nhóm");
    assert.deepEqual(c.signals, o.s, tag + " S1–S7");
    assert.equal(c.level, o.mucFin, tag + " mức màu");
    assert.equal(c.ceo, o.ceo, tag + " CEO cần xem");
    assert.match(o.action, ACTION[c.action], tag + " việc cần làm");
    assert.equal(c.overdue, o.overdue, tag + " quá hạn");
    assert.equal(c.oldest, o.oldest, tag + " nợ già nhất");
    assert.equal(c.promise?.getTime() ?? null, o.hen?.getTime() ?? null, tag + " ngày hẹn");
    assert.equal(c.invoices.length, o.inv.length, tag + " số hoá đơn");
    assert.equal(c.jobs.length, o.kids.length, tag + " số job");
    assert.equal(c.watchShown, o.mucTen.includes("↑") ? o.mucTen.split(" ").slice(1).join(" ") : "", tag + " theo dõi");
  }
  assert.deepEqual(now.now, Object.fromEntries(Object.entries(old.now).filter(([, v]) => typeof v === "number")));
  assert.equal(now.history.length, old.history.length);
  assert.equal(now.contracts.length, old.contracts.length);
  assert.deepEqual(now.vendors.map((v) => [v.code, v.balance, v.paid]), old.vendors.map((v) => [String(v.code), v.close, v.paid]));
  assert.equal(now.payers.length, old.payers.length);
  assert.deepEqual(now.threshold, old.nguong);
  return now;
}

test("báo cáo giả của động cơ: đọc đủ số chính, lịch sử, khách, hoá đơn, vendor", () => {
  const d = parseCreditReport(sheets());
  assert.equal(d.now.tong_phai_thu, 415);
  assert.equal(d.last.tong_phai_thu, 370);
  assert.equal(d.now.qua_han, 200);
  assert.deepEqual(d.history.map((h) => h.Week), ["W40", "W41"]);
  assert.deepEqual(d.asOf, new Date(2026, 9, 10));
  assert.deepEqual(d.range, [new Date(2026, 9, 3), new Date(2026, 9, 9)]);
  assert.deepEqual(d.customers.map((c) => c.code), ["KA", "KB", "KC", "KK"]);
  const ka = d.customers[0];
  assert.equal(ka.total, 130);
  assert.deepEqual(ka.salesmen, ["Lê Thị Hằng"]);
  assert.equal(ka.jobs.length, 3);
  assert.equal(ka.invoices.length, 2);
  assert.deepEqual(ka.invoices[0].due, new Date(2026, 7, 31));
  assert.equal(ka.maxDays, 39);
  assert.equal(d.vendors.length, 1);
  assert.equal(totals(d.customers).total, 415);
});

test("cùng luật dashboard cũ khi chưa có lý do", () => {
  const d = sameAsLegacy(sheets());
  assert.ok(d.customers.some((c) => c.tier !== "N0"), "phải có khách quá hạn để phép so có nghĩa");
});

test("cùng luật dashboard cũ khi lý do có từ khoá pháp lý, cấn trừ, ngày hẹn đã qua, chữ tự động", () => {
  const d = sameAsLegacy(withReasons(sheets(), {
    KA: "Khách đang kiện, chờ toà", KB: "Khách hẹn trả 05/10 nhưng chưa trả", KC: "Cấn trừ với supplier của mình", KK: "[TỰ ĐỘNG] x",
  }));
  assert.equal(d.customers.find((c) => c.code === "KA").tier, "N4");
  assert.equal(d.customers.find((c) => c.code === "KA").action, "N4");
  assert.deepEqual(d.customers.find((c) => c.code === "KB").promise, new Date(2026, 9, 5));
});

test("đổi lý do rồi tính lại: nhóm đổi theo lý do mới", () => {
  const d = parseCreditReport(sheets());
  const kb = d.customers.find((c) => c.code === "KB");
  const before = kb.tier;
  kb.reason = "đang kiện";
  applyRisk(kb, d.asOf);
  assert.notEqual(before, "N4");
  assert.equal(kb.tier, "N4");
});

test("lọc theo Sales giống tab Lý do; khách cần lý do; nợ lâu nhất; sắp đến hạn 14 ngày", () => {
  const d = parseCreditReport(sheets());
  const mine = customersFor(d, ["Lê Thị Hằng"]);
  assert.deepEqual(mine.map((c) => c.code), ["KA"]);
  assert.equal(totals(mine).needReason, 1);
  assert.ok(needsReason(mine[0]));
  assert.deepEqual(longestOverdue(d.customers).map((c) => c.code), ["KA", "KB"]);
  // ngày chốt 10/10: hạn 20/10 (KB, KC) nằm trong 14 ngày; 25/10, 04/11, 08/11 thì không; hạn đã qua thì không
  assert.deepEqual(dueSoon(d, d.customers).map((v) => [v.customer.code, v.no]),
    [["KC", "00000020"], ["KB", "00000013"]]);
  assert.deepEqual(dueSoon(d, d.customers, 30).map((v) => v.customer.code), ["KC", "KB", "KK", "KA", "KC"]);
});

test("theo Sales tính theo job; khách không có Sales vào nhóm rỗng", () => {
  const d = parseCreditReport(sheets());
  const s = salesStats(d.customers);
  const hang = s.find((o) => o.salesman === "Lê Thị Hằng");
  assert.equal(hang.amount, 130, "job ghi tên Hằng + job không ghi tên (tính cho Sales của khách)");
  assert.equal(hang.jobs, 3);
  const none = s.find((o) => o.salesman === "");
  assert.equal(none.amount + hang.amount, 415);
});

test("thiếu sheet phụ vẫn đọc được; thiếu Summary hay Receivables thì báo lỗi có mã", () => {
  const raw = sheets();
  for (const n of ["Đánh giá", "Tham số", "Contracts", "Payable", "Cash Flow", "Invoices", RISK]) delete raw[n];
  const d = parseCreditReport(raw);
  assert.equal(d.customers.length, 4);
  assert.equal(d.has.Invoices, false);
  assert.throws(() => parseCreditReport({ Receivables: sheets().Receivables }), (e) => e.code === "credit_layout");
  const bad = sheets();
  bad.Receivables = [["x"]];
  assert.throws(() => parseCreditReport(bad), (e) => e.code === "credit_layout" && e.params.sheet === "Receivables");
});

test("Graph trả ô trống là chuỗi rỗng, ngày là số seri: đọc như nhau", () => {
  const raw = sheets();
  for (const s of Object.values(raw)) for (const r of s) for (let i = 0; i < r.length; i++) if (r[i] === null) r[i] = "";
  sameAsLegacy(sheets());
  const d = parseCreditReport(raw);
  assert.equal(d.customers.length, 4);
  assert.equal(totals(d.customers).overdue, 200);
  assert.deepEqual(toDate(46235), new Date(2026, 7, 1));
  assert.deepEqual(promiseDate("hẹn cuối tháng 10", new Date(2026, 9, 10)), new Date(2026, 9, 31));
});

test("cùng luật cũ khi Sales đánh dấu khách không phản hồi, và khi chỉ tiêu chí T1 đạt", () => {
  const raw = sheets();
  const R = raw.Receivables, h = R.findIndex((r) => r.includes("Reason for late payment"));
  R[h].push("Adverse info? (Sales)", "Customer responds? (Sales)", "Broken promises / often late? (Sales)");
  for (const r of R.slice(h + 1)) r.push(...(r[1] === "KB" ? ["Không", "Không", "Không"] : [null, null, null]));
  const G = raw["Đánh giá"], gh = G.findIndex((r) => r.includes("Chưa có HĐ"));
  for (const r of G.slice(gh + 1)) if (r[1] === "KB") { r[G[gh].indexOf("Chưa có HĐ")] = ""; r[G[gh].indexOf("Khách mới")] = ""; }
  const d = sameAsLegacy(raw);
  const kb = d.customers.find((c) => c.code === "KB");
  assert.equal(kb.up, 1, "KB chỉ còn T1 (quá hạn ≥ X) mà vẫn +1");
  assert.ok(kb.level >= 2, "không phản hồi + đang quá hạn: ít nhất mức Cam");
});

test("khách không phản hồi mà đang quá hạn: ít nhất mức Cam; phản hồi thì giữ mức gốc", () => {
  const c = (responds) => applyRisk({ reason: "", reasonLastWeek: "", term: "30 ngày", total: 100, overdue: 100, b: [0, 100, 0, 0, 0, 0],
    base: 1, up: 0, ceoRule: true, sales3: ["Không", responds, "Không"], lwTotal: 50, lwOverdue: 0, lw61: 0 }, new Date(2026, 9, 10));
  assert.equal(c("Không").level, 2);
  assert.equal(c("Có").level, 1);
});

// ---------- FD-08: Credit Dashboard đầy đủ ----------
test("bộ lọc chung: Sales, nhóm, tuổi nợ, tìm bỏ dấu; '-' là khách chưa có Sales; không lọc thì đủ khách", () => {
  const m = parseCreditReport(sheets());
  const all = m.customers;
  assert.equal(filterCustomers(all, {}).length, all.length);
  assert.equal(isFiltering({}), false);
  assert.equal(isFiltering({ bucket: "0" }), true);
  const someone = all.find((c) => c.salesmen.length).salesmen[0];
  const mine = filterCustomers(all, { sales: someone });
  assert.ok(mine.length > 0 && mine.every((c) => c.salesmen.includes(someone)));
  assert.ok(filterCustomers(all, { sales: "-" }).every((c) => !c.salesmen.length));
  for (const tier of ["N4", "N3", "N0"]) assert.ok(filterCustomers(all, { tier }).every((c) => c.tier === tier));
  const old = filterCustomers(all, { bucket: "5" });
  assert.ok(old.every((c) => c.b[5] > 0.5));
  assert.equal(old.length, all.filter((c) => c.b[5] > 0.5).length);
  const c = all[0];
  assert.ok(filterCustomers(all, { q: c.code.toLowerCase() }).includes(c));
  // gộp nhiều điều kiện = giao của từng điều kiện
  const both = filterCustomers(all, { sales: someone, bucket: "1" });
  assert.deepEqual(both, mine.filter((x) => x.b[1] > 0.5));
});

test("trang riêng Sales: cộng đúng phần job của Sales, khớp bảng Sales và khớp tổng phải thu", () => {
  const m = parseCreditReport(sheets());
  const stats = salesStats(m.customers);
  let amount = 0;
  for (const o of stats) {
    const d = salesDetail(m.customers, o.salesman);
    assert.equal(Math.round(d.amount), Math.round(o.amount), o.salesman + " phụ trách");
    assert.deepEqual(d.b.map(Math.round), o.b.map(Math.round), o.salesman + " tuổi nợ");
    assert.equal(Math.round(d.overdue), Math.round(o.overdue), o.salesman + " quá hạn");
    assert.equal(Math.round(d.bad), Math.round(o.bad), o.salesman + " nợ xấu");
    assert.equal(d.customers.length, o.customers.length, o.salesman + " số khách");
    assert.equal(d.jobCount, o.jobs, o.salesman + " số job");
    assert.ok(d.badCustomers.every((c) => c.tier === "N3" || c.tier === "N4"));
    amount += d.amount;
  }
  assert.equal(Math.round(amount), Math.round(totals(m.customers).total));
});

test("ai phụ trách một khách: cộng các job bằng tổng job; khách chưa có job tính hết cho Sales đầu tiên", () => {
  const m = parseCreditReport(sheets());
  for (const c of m.customers) {
    const h = handlers(c);
    const want = c.jobs.length ? c.jobs.reduce((s, k) => s + k.amount, 0) : c.total;
    assert.equal(Math.round(h.reduce((s, x) => s + x.amount, 0)), Math.round(want), c.code);
    assert.deepEqual(h.map((x) => x.amount), [...h.map((x) => x.amount)].sort((a, b) => b - a));
  }
});

test("nợ vendor tập trung: n lớn nhất + phần còn lại = tổng; bỏ vendor số dư 0", () => {
  const V = [{ name: "A", balance: 50 }, { name: "B", balance: 0 }, { name: "C", balance: 300 }, { name: "D", balance: 20 }, { name: "E", balance: 100 }];
  const s = vendorShare(V, 2);
  assert.deepEqual(s.top.map((v) => v.name), ["C", "E"]);
  assert.equal(s.rest, 70);
  assert.equal(s.restCount, 2);
  assert.equal(s.count, 4);
  assert.equal(s.total, 470);
  const m = parseCreditReport(sheets());
  const r = vendorShare(m.vendors);
  assert.equal(Math.round(r.top.reduce((a, v) => a + v.balance, 0) + r.rest), Math.round(r.total));
});

