// Phép thử phân quyền (gợi ý nối tên, người nhận thư), soạn thư Outlook và căn vùng Excel về ô A1. Dữ liệu tự bịa.
import { test } from "node:test";
import assert from "node:assert/strict";
import { suggestLinks, givenNameMatches, normTeam, mailPlan, address, groupSales, addTeams } from "../app/people.js";
import { salesMail, leadersMail } from "../app/mail.js";
import { alignA1 } from "../app/workbook.js";

const DIR = [
  { id: "1", name: "Nguyễn Văn An", upn: "an.nguyen@x.test" },
  { id: "2", name: "Trần Thị Bình | Sales", upn: "binh.tran@x.test" },
  { id: "3", name: "Lê Minh", upn: "minh.le@x.test" },
  { id: "4", name: "Lê Minh", upn: "minh.le2@x.test" },
  { id: "5", name: "Phạm Hà", upn: "ha.pham@x.test" },
  { id: "6", name: "Hà Phạm Thu", upn: "thu.ha@x.test" },
];

test("gợi ý nối tên: khớp đủ chữ không dấu; tên trùng hai người hay tên một chữ thì không đoán", () => {
  const got = suggestLinks(["NGUYEN VAN AN", "Bình Trần", "Le Minh", "An", "Pham Ha"], DIR);
  assert.deepEqual(Object.keys(got).sort(), ["Bình Trần", "NGUYEN VAN AN", "Pham Ha"]);
  assert.equal(got["NGUYEN VAN AN"].upn, "an.nguyen@x.test");
  assert.equal(got["Bình Trần"].upn, "binh.tran@x.test");
  assert.equal(got["Pham Ha"].upn, "ha.pham@x.test");     // "Hà Phạm Thu" có chữ "Thu" không có trong tên
});

test("gợi ý nối tên: bỏ qua tên đã nối, và người đã được nối cho tên khác", () => {
  const map = { "Tran Binh": { upn: "binh.tran@x.test" } };
  assert.deepEqual(suggestLinks(["Tran Binh", "Binh Tran"], DIR, map), {});
});

test("gợi ý nối tên: một người khớp hai tên khác nhau thì không gợi ý tên nào", () => {
  assert.deepEqual(suggestLinks(["An Nguyen Van", "Nguyen Van An"], DIR), {});
});

// Danh bạ kiểu thật: tên tiếng Anh, email "<tênanh>.<têngọi>@", báo cáo ghi họ tên tiếng Việt (tên bịa).
const NICK = [
  { id: "n1", name: "Max | Demo", upn: "max.bao@x.test" },
  { id: "n2", name: "Rose | Demo", upn: "rose.hong@x.test" },
  { id: "n3", name: "Duke | Demo", upn: "duke.duc@x.test" },
  { id: "n4", name: "Amy | Demo", upn: "amy.linh@x.test" },
  { id: "n5", name: "Lily | Demo", upn: "lily.linh@x.test" },
  { id: "n6", name: "Linh Admin", upn: "it@x.test" },
];

test("trùng tên gọi: chữ cuối của họ tên khớp phần sau dấu chấm của email, bỏ dấu; không tự chọn", () => {
  const upns = (name) => givenNameMatches(name, NICK).map((u) => u.upn);
  assert.deepEqual(upns("Nguyễn Văn Bảo"), ["max.bao@x.test"]);
  assert.deepEqual(upns("TRẦN MINH ĐỨC"), ["duke.duc@x.test"]);              // Đ → d, chữ hoa
  assert.deepEqual(upns("Vũ Thùy Linh"), ["amy.linh@x.test", "lily.linh@x.test"]);   // hai người: cả hai lên đầu, người dùng chọn
  assert.deepEqual(upns("Admin"), []);                                          // tên một chữ không đoán
  assert.deepEqual(upns("Phan Thị Hồng Nhung"), []);                            // "hong" là chữ đệm, không phải tên gọi
  assert.deepEqual(suggestLinks(["Nguyễn Văn Bảo", "Vũ Thùy Linh"], NICK), {}); // trùng tên gọi không đủ để tự điền
});

test("team.json chuẩn hoá: thiếu phần nào thì rỗng, UPN chữ thường, bỏ người không có UPN", () => {
  const t = normTeam({ headFin: [{ upn: "HEAD@X.test", name: "H" }, { name: "no upn" }], managers: { "A@x.test": { upn: "B@x.test" } } });
  assert.deepEqual(t.headFin, [{ upn: "head@x.test", id: "", name: "H" }]);
  assert.deepEqual(t.leaders, []);
  assert.deepEqual(t.managers, { "a@x.test": { upn: "b@x.test", id: "", name: "B@x.test" } });
  assert.deepEqual(normTeam(null), { headFin: [], leaders: [], managers: {} });
});

test("người nhận: CC bỏ chính người nhận, người bấm và người trùng; không có lãnh đạo thì không có thư tổng hợp", () => {
  const sales = { "a@x.test": { name: "A", id: "a" }, "me@x.test": { name: "Me", id: "m" } };
  const team = { headFin: [{ upn: "a@x.test" }, { upn: "h@x.test" }], managers: { "a@x.test": { upn: "h@x.test" } } };
  const plan = mailPlan(sales, team, "ME@x.test");
  assert.deepEqual(plan.sales.map((s) => s.upn), ["a@x.test"]);
  assert.deepEqual(plan.sales[0].cc.map((p) => p.upn), ["h@x.test"]);
  assert.equal(plan.leaders, null);
  assert.deepEqual(plan.missingManager, []);
  assert.deepEqual(address({ upn: "u@x.test", name: "U" }), { emailAddress: { address: "u@x.test", name: "U" } });
});

const rows = [
  { code: "C1", name: "Alpha <script>", overdue: 500, reason: "" },
  { code: "C2", name: "Beta", overdue: 300, reason: "đã hẹn" },
  { code: "C3", name: "Gamma", overdue: 0, reason: "" },
  ...Array.from({ length: 11 }, (_, i) => ({ code: "K" + i, name: "Khách " + i, overdue: 10 + i, reason: "" })),
];

test("thư Sales: chỉ liệt kê 10 khách quá hạn chưa có lý do lớn nhất, chữ người dùng được thoát HTML", () => {
  const m = salesMail("vi", { week: "2026-W50", range: "01/12/2026 – 07/12/2026", name: "An", rows, url: "https://d.test/?a=1&b=2", by: "FIN mẫu" });
  assert.equal(m.subject, "Công nợ tuần 2026-W50: 12 khách cần lý do trễ hạn");
  assert.match(m.html, /Alpha &lt;script&gt;/);
  assert.doesNotMatch(m.html, /<script>/);
  assert.doesNotMatch(m.html, /Beta/);
  assert.doesNotMatch(m.html, /Gamma/);
  assert.match(m.html, /Khách 10/);
  assert.doesNotMatch(m.html, /Khách 0</);                    // nhỏ nhất, ngoài top 10
  assert.match(m.html, /10 khách quá hạn nhiều nhất/);
  assert.match(m.html, /href="https:\/\/d\.test\/\?a=1&amp;b=2"/);
  assert.match(m.html, /Gửi từ fin-desk bởi FIN mẫu/);
  assert.match(m.html, /2026-W50<\/b> \(01\/12\/2026 – 07\/12\/2026\)/);
  const done = salesMail("en", { week: "2026-W50", range: "", name: "An", rows: rows.slice(1, 3), url: "https://d.test/", by: "R" });
  assert.doesNotMatch(done.html, /\(\)/);                      // không có kỳ thì không để ngoặc trống
  assert.equal(done.subject, "Your receivables for 2026-W50");
  assert.match(done.html, /Every overdue customer has a reason/);
});

test("thư tổng hợp: số tuần trước và tuần này, 5 khách quá hạn lớn nhất", () => {
  const m = leadersMail("en", { week: "2026-W50", range: "x", now: { tong_phai_thu: 1234567, qua_han: 200 }, last: { tong_phai_thu: 1000 },
    top: rows.filter((r) => r.overdue).sort((a, b) => b.overdue - a.overdue), url: "https://d.test/", by: "R" });
  assert.equal(m.subject, "Credit dashboard 2026-W50");
  assert.match(m.html, /1,234,567/);
  assert.match(m.html, /Total receivables/);
  assert.equal((m.html.match(/Khách \d+/g) || []).length, 3);  // Alpha, Beta + 3 khách = 5 dòng
  assert.match(m.html, /—/);                                     // số thiếu hiện gạch
});

test("vùng Excel căn về ô A1 theo địa chỉ Graph trả về", () => {
  assert.deepEqual(alignA1("Summary!C3:D4", [[1, 2], [3, 4]]), [[], [], ["", "", 1, 2], ["", "", 3, 4]]);
  assert.deepEqual(alignA1("'Đánh giá'!A1:B1", [["x", "y"]]), [["x", "y"]]);
  assert.deepEqual(alignA1("Sheet1!$AA$2", [[9]]), [[], [...new Array(26).fill(""), 9]]);
  assert.deepEqual(alignA1(undefined, [[1]]), [[1]]);
});

test("quản lý thấy team: cấp dưới của cấp dưới cũng tính, không lặp tên của chính mình, quản lý không có khách vẫn được thêm", () => {
  const map = { "Ethan Ly": { upn: "Ethan@x.test", id: "e", name: "Ethan" }, "Jenny Vo": { upn: "jenny@x.test", id: "j", name: "Jenny" },
    "Kim Do": { upn: "kim@x.test", id: "k", name: "Kim" }, "Monica Tran": { upn: "monica@x.test", id: "m", name: "Monica" },
    "Hanna Le": { upn: "hanna@x.test", id: "h", name: "Hanna" }, Admin: { skip: true } };
  const sales = groupSales(["Admin", "Ethan Ly", "Hanna Le", "Jenny Vo", "Kim Do", "Monica Tran"], map);
  assert.deepEqual(Object.keys(sales), ["ethan@x.test", "hanna@x.test", "jenny@x.test", "kim@x.test", "monica@x.test"]);
  const M = { upn: "monica@x.test", id: "m", name: "Monica" }, CEO = { upn: "ceo@x.test", id: "c", name: "CEO", mail: "ceo.mail@x.test" };
  const out = addTeams(sales, { managers: { "ethan@x.test": M, "jenny@x.test": M, "kim@x.test": { upn: "jenny@x.test", id: "j" },
    "monica@x.test": CEO, "hanna@x.test": { upn: "hanna@x.test" } } });
  assert.deepEqual(out["monica@x.test"].team, ["Ethan Ly", "Jenny Vo", "Kim Do"]);      // Kim dưới Jenny dưới Monica
  assert.deepEqual(out["jenny@x.test"].team, ["Kim Do"]);
  assert.deepEqual(out["ceo@x.test"], { name: "CEO", id: "c", mail: "ceo.mail@x.test", salesmen: [], team: ["Ethan Ly", "Jenny Vo", "Kim Do", "Monica Tran"] });
  assert.equal(out["hanna@x.test"].team, undefined);                                      // tự làm quản lý của mình: bỏ qua
  assert.equal(out["ethan@x.test"].team, undefined);
  assert.equal(sales["monica@x.test"].team, undefined);                                   // không sửa bản truyền vào
  const loop = addTeams({ "a@x.test": { salesmen: ["A"] }, "b@x.test": { salesmen: ["B", "A"] } },
    { managers: { "a@x.test": { upn: "b@x.test" }, "b@x.test": { upn: "a@x.test" } } });
  assert.deepEqual([loop["a@x.test"].team, loop["b@x.test"].team], [["B"], undefined]);   // vòng lặp không treo; tên chung không lặp
});
