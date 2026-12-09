// Phép thử phần đọc sheet Receivables (không gọi mạng). Dữ liệu tự bịa, không phải số thật.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  colLetter, splitSalesmen, parseReceivables, salesmenIn, rowsForNames, summaryFor, noticeHtml, historyRow, HISTORY,
} from "../app/receivables.js";
import { sample } from "./fixtures.mjs";

test("colLetter đổi số cột sang chữ", () => {
  assert.equal(colLetter(0), "A");
  assert.equal(colLetter(15), "P");
  assert.equal(colLetter(26), "AA");
});

test("splitSalesmen tách nhiều tên, bỏ ô trống", () => {
  assert.deepEqual(splitSalesmen("An Nguyen, Binh Tran"), ["An Nguyen", "Binh Tran"]);
  assert.deepEqual(splitSalesmen("A; B / C & D"), ["A", "B", "C", "D"]);
  assert.deepEqual(splitSalesmen(""), []);
  assert.deepEqual(splitSalesmen(null), []);
});

test("parseReceivables nhận dòng khách, gộp tên Sales ở dòng job con", () => {
  const p = parseReceivables(sample());
  assert.equal(p.headerRow, 5);
  assert.equal(p.col.reason, "O");
  assert.equal(p.col.code, "B");
  assert.equal(p.rows.length, 3);
  assert.deepEqual(p.rows.map((r) => r.row), [6, 8, 9]);
  assert.deepEqual(p.rows[1].salesmen, ["An Nguyen", "Binh Tran"]);
  assert.deepEqual(p.rows[2].salesmen, ["Admin", "Binh Tran"]);
  assert.equal(p.rows[0].overdue, 60);
  assert.equal(p.rows[1].overdue, 0);
  assert.equal(p.rows[0].last, "đã hẹn");
  assert.equal(p.rows[1].reason, "chờ duyệt");
});

test("parseReceivables tính đúng số dòng khi vùng đọc không bắt đầu từ dòng 1", () => {
  const p = parseReceivables(sample().slice(2), 3);
  assert.equal(p.headerRow, 5);
  assert.deepEqual(p.rows.map((r) => r.row), [6, 8, 9]);
});

test("parseReceivables báo lỗi khi không thấy dòng tiêu đề", () => {
  assert.throws(() => parseReceivables([["a", "b"], [1, 2]]), /receivables_header/);
});

test("lọc theo tên Sales và tổng hợp", () => {
  const { rows } = parseReceivables(sample());
  assert.deepEqual(salesmenIn(rows), ["Admin", "An Nguyen", "Binh Tran"]);
  assert.deepEqual(rowsForNames(rows, ["Binh Tran"]).map((r) => r.code), ["C002", "C003"]);
  assert.deepEqual(rowsForNames(rows, []).map((r) => r.code), []);
  assert.deepEqual(summaryFor(rows), { customers: 3, overdueCustomers: 2, overdue: 90 });
});

test("noticeHtml có tuần, số khách, link và không để lọt thẻ HTML", () => {
  const vi = noticeHtml("vi", { week: "2026-W50", customers: 7, overdueCustomers: 3, overdue: 1234567, url: "https://x.test/a?b=<c>" });
  assert.match(vi, /2026-W50/);
  assert.match(vi, /7/);
  assert.match(vi, /1\.234\.567/);
  assert.match(vi, /https:\/\/x\.test\/a\?b=&lt;c&gt;/);
  assert.doesNotMatch(vi, /<c>/);
  const en = noticeHtml("en", { week: "2026-W50", customers: 1, overdueCustomers: 0, overdue: 0, url: "https://x.test" });
  assert.match(en, /2026-W50/);
  assert.notEqual(en, vi);
});

test("historyRow đủ 8 ô theo tiêu đề History", () => {
  const r = historyRow({ time: "2026-12-09 10:00", week: "2026-W50", code: "C001", customer: "Alpha", old: "", now: "mới",
    by: "An", email: "an@x.test" });
  assert.equal(r.length, HISTORY.header.length);
  assert.deepEqual(r, ["2026-12-09 10:00", "2026-W50", "C001", "Alpha", "", "mới", "An", "an@x.test"]);
});

test("tên sheet lịch sử: không dùng tên Excel giữ riêng, và trùng với pipeline.py", async () => {
  // Excel không cho tạo sheet tên "History" (Graph trả 400); openpyxl thì cho, nên phép thử Python không bắt được
  assert.notEqual(HISTORY.sheet.toLowerCase(), "history");
  const { readFile } = await import("node:fs/promises");
  const py = await readFile(new URL("../../modules/debtor/pipeline.py", import.meta.url), "utf-8");
  const m = /^LICH_SU, BANG_LICH_SU = "([^"]+)", "([^"]+)"/m.exec(py);
  assert.ok(m, "không thấy LICH_SU trong pipeline.py");
  assert.deepEqual([m[1], m[2]], [HISTORY.sheet, HISTORY.table]);
});
