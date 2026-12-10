// Phép thử SalesDesk với SharePoint giả: vai trò, lọc dòng, lưu lý do, phát hành, thu quyền, gửi tin.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SalesDesk } from "../app/sales.js";
import { CFG, TOOL, sample, summarySheet, fakeSharePoint } from "./fixtures.mjs";

const WS = CFG.sharepoint.debtor.workspace;
const N49 = "2026_W49_Credit_Report_X.xlsx", N50 = "2026_W50_Credit_Report_X.xlsx";
const FIN = { id: "u-fin", displayName: "Fin", userPrincipalName: "fin@x.test", mail: "fin@x.test" };
const AN = { id: "u-an", displayName: "An", userPrincipalName: "an@x.test", mail: "an@x.test" };
const BINH = { id: "u-binh", displayName: "Binh", userPrincipalName: "Binh@x.test", mail: "binh@x.test" };
const sale = (u, salesmen) => ({ [u.userPrincipalName.toLowerCase()]: { name: u.displayName, id: u.id, salesmen } });
const current = (id, week, sales, notified = {}) => ({ week, report: { id, name: id === "R50" ? N50 : N49 }, sales, notified });
const W50 = () => current("R50", "2026-W50", { ...sale(AN, ["An Nguyen"]), ...sale(BINH, ["Binh Tran"]) });

async function setup(me, { cur = W50(), canReadMaster = me === FIN, salesmen = null, team = null } = {}) {
  const sp = fakeSharePoint({ canReadMaster });
  sp.addReport("R49", N49, sample());
  sp.addReport("R50", N50, sample(), { Summary: summarySheet() });
  if (team) sp.putJson(`${TOOL}/team.json`, team);
  if (cur) sp.putJson(`${WS}/current.json`, cur);
  sp.putJson(`${TOOL}/so-ghi.json`, {});
  sp.putJson(`${TOOL}/reports.json`, { weeks: { "2026-W49": { id: "R49", name: N49 }, "2026-W50": { id: "R50", name: N50 } } });
  if (salesmen) sp.putJson(`${TOOL}/salesmen.json`, { names: salesmen });
  const desk = new SalesDesk(CFG, sp.g, me, { workbook: sp.workbook, now: () => new Date(2026, 11, 9, 10, 5) });
  const opened = await desk.open();
  return { sp, desk, opened, book: (id) => sp.books.get(id) };
}
const codes = (rows) => rows.map((r) => r.code);
const row = (rows, code) => rows.find((r) => r.code === code);

test("vai trò: đọc được master/ là thấy hết, không đọc được là Sales", async () => {
  assert.equal((await setup(FIN)).opened.role, "all");
  const b = await setup(BINH);
  assert.equal(b.opened.role, "sales");
  assert.equal(b.opened.current.week, "2026-W50");
});

test("Sales chỉ thấy dòng có tên mình; dòng hai tên thì cả hai thấy; FIN thấy hết", async () => {
  for (const [me, want] of [[BINH, ["C002", "C003"]], [AN, ["C001", "C002"]], [FIN, ["C001", "C002", "C003"]]]) {
    const { desk } = await setup(me);
    const { rows } = await desk.loadReport("R50");
    assert.deepEqual(codes(desk.visibleRows(rows)), want, me.displayName);
  }
});

test("lưu lý do ghi đúng ô và thêm đúng một dòng History", async () => {
  const { desk, book } = await setup(BINH);
  const { rows } = await desk.loadReport("R50");
  const r = row(rows, "C002");
  const res = await desk.saveReason(r, "  đã gọi khách ", r.reason);
  assert.deepEqual(res, { status: "saved", row: 8, reason: "đã gọi khách" });
  assert.deepEqual(book("R50").writes, [["O8", "đã gọi khách"]]);
  assert.equal(book("R50").history.length, 1);
  assert.deepEqual(book("R50").history[0],
    ["2026-12-09 10:05", "2026-W50", "C002", "Beta <Ltd>", "chờ duyệt", "đã gọi khách", "Binh", "binh@x.test"]);
});

test("dòng bị đẩy xuống giữa lúc tải và lúc lưu: ghi theo mã khách, không theo số dòng cũ", async () => {
  const { desk, book } = await setup(BINH);
  const { rows } = await desk.loadReport("R50");
  const extra = sample()[5].map((v, i) => (i === 1 ? "C099" : v));
  book("R50").values.splice(5, 0, extra);
  const r = row(rows, "C002");
  const res = await desk.saveReason(r, "mới", r.reason);
  assert.equal(res.status, "saved");
  assert.equal(res.row, 9);
  assert.deepEqual(book("R50").writes, [["O9", "mới"]]);
  assert.equal(book("R50").values[7][14], "");      // dòng 8 giờ là khách khác, không bị đụng
});

test("người khác vừa lưu lý do khác: báo xung đột, không ghi đè", async () => {
  const { desk, book } = await setup(BINH);
  const { rows } = await desk.loadReport("R50");
  book("R50").values[7][14] = "FIN đã ghi";
  const r = row(rows, "C002");
  assert.deepEqual(await desk.saveReason(r, "mới", r.reason), { status: "conflict", reason: "FIN đã ghi" });
  assert.deepEqual(book("R50").writes, []);
  assert.deepEqual(book("R50").history, []);
});

test("không ghi vào tuần đã khoá, dòng của người khác, hay khách không còn trong file", async () => {
  const { desk, book } = await setup(BINH);
  let { rows } = await desk.loadReport("R49");
  assert.equal((await desk.saveReason(row(rows, "C002"), "x", "chờ duyệt")).status, "locked");
  ({ rows } = await desk.loadReport("R50"));
  assert.equal((await desk.saveReason(row(rows, "C001"), "x", "")).status, "forbidden");
  assert.equal((await desk.saveReason({ ...row(rows, "C002"), code: "C404" }, "x", "chờ duyệt")).status, "missing");
  assert.deepEqual([book("R49").writes, book("R50").writes, book("R50").history], [[], [], []]);
});

test("lý do bắt đầu bằng dấu = không biến thành công thức", async () => {
  const { desk, book } = await setup(BINH);
  const { rows } = await desk.loadReport("R50");
  const r = row(rows, "C003");
  await desk.saveReason(r, "=SUM(1)", r.reason);
  assert.deepEqual(book("R50").writes, [["O9", "'=SUM(1)"]]);
});

test("phát hành khi còn tên Sales chưa nối: không cấp quyền gì", async () => {
  const { desk, sp } = await setup(FIN, { salesmen: { "An Nguyen": { upn: "an@x.test", id: "u-an", name: "An" } } });
  const res = await desk.publish();
  assert.equal(res.status, "unmapped");
  assert.deepEqual(res.unmapped, ["Admin", "Binh Tran"]);
  assert.deepEqual(sp.log.filter((x) => x[0] !== "putJson"), []);
});

const MAP = {
  "An Nguyen": { upn: "an@x.test", id: "u-an", name: "An" },
  "Binh Tran": { upn: "binh@x.test", id: "u-binh", name: "Binh" },
  Admin: { skip: true },
};

test("phát hành tuần mới: cấp quyền Sales tuần này, thu đúng quyền Sales ở tuần trước", async () => {
  const cuong = { id: "u-cuong", displayName: "Cuong", userPrincipalName: "cuong@x.test" };
  const prev = current("R49", "2026-W49", { ...sale(AN, ["An Nguyen"]), ...sale(cuong, ["Cuong Le"]) }, { "an@x.test": "t" });
  const { desk, sp } = await setup(FIN, { cur: prev, salesmen: MAP });
  sp.perms.set("R49", [
    { id: "p-inh", roles: ["write"], inheritedFrom: { id: "x" }, grantedToV2: { user: { email: "an@x.test" } } },
    { id: "p-an", roles: ["write"], grantedToV2: { user: { id: "u-an" }, siteUser: { loginName: "i:0#.f|membership|an@x.test" } } },
    { id: "p-cuong", roles: ["write"], grantedToV2: { user: { email: "Cuong@x.test" } } },
    { id: "p-fin", roles: ["write"], grantedToV2: { user: { email: "fin@x.test" } } },
    { id: "p-link", roles: ["write"], link: { scope: "users" }, grantedToIdentitiesV2: [{ user: { email: "an@x.test" } }] },
    { id: "p-owner", roles: ["owner"], grantedToV2: { user: { email: "an@x.test" } } },
    { id: "p-read", roles: ["read"], grantedToV2: { user: { email: "an@x.test" } } },
    { id: "p-group", roles: ["write"], grantedToV2: { siteGroup: { displayName: "Finance Members" } } },
  ]);
  const res = await desk.publish();
  assert.equal(res.status, "ok");
  assert.deepEqual([res.week, res.granted, res.revoked], ["2026-W50", 2, 2]);
  assert.deepEqual(sp.log, [
    ["invite", "R50", ["an@x.test", "binh@x.test"], "write"],
    ["delete", "R49", "p-an"],
    ["delete", "R49", "p-cuong"],
    ["putJson", `${WS}/current.json`],
  ]);
  const cur = sp.readJson(`${WS}/current.json`);
  assert.equal(cur.week, "2026-W50");
  assert.equal(cur.report.id, "R50");
  assert.deepEqual(Object.keys(cur.sales), ["an@x.test", "binh@x.test"]);
  assert.deepEqual(cur.sales["binh@x.test"].salesmen, ["Binh Tran"]);
  assert.deepEqual(cur.notified, {});
});

test("phát hành lại cùng tuần: chỉ thu quyền người không còn trong danh sách, giữ dấu đã gửi tin", async () => {
  const cuong = { id: "u-cuong", displayName: "Cuong", userPrincipalName: "cuong@x.test" };
  const prev = current("R50", "2026-W50", { ...sale(AN, ["An Nguyen"]), ...sale(cuong, ["Cuong Le"]) },
    { "an@x.test": "t1", "cuong@x.test": "t2" });
  const { desk, sp } = await setup(FIN, { cur: prev, salesmen: MAP });
  sp.perms.set("R50", [
    { id: "p-an", roles: ["write"], grantedToV2: { user: { email: "an@x.test" } } },
    { id: "p-cuong", roles: ["write"], grantedToV2: { user: { email: "cuong@x.test" } } },
  ]);
  await desk.publish();
  assert.deepEqual(sp.log.filter((x) => x[0] === "delete"), [["delete", "R50", "p-cuong"]]);
  assert.deepEqual(sp.readJson(`${WS}/current.json`).notified, { "an@x.test": "t1" });
});

test("gửi thông báo: mỗi Sales một tin, không gửi cho chính mình; lần hai phải xác nhận", async () => {
  const cur = current("R50", "2026-W50", { ...sale(AN, ["An Nguyen"]), ...sale(BINH, ["Binh Tran"]), ...sale(FIN, ["Admin"]) });
  const { desk, sp } = await setup(FIN, { cur });
  const res = await desk.notify("vi", "https://desk.test/");
  assert.equal(res.status, "ok");
  assert.deepEqual(res.sent, ["an@x.test", "binh@x.test"]);
  assert.deepEqual(res.skipped, ["fin@x.test"]);
  const sends = sp.log.filter((x) => x[0] === "send");
  assert.deepEqual(sends.map((x) => x[1]), ["chat:u-fin:u-an", "chat:u-fin:u-binh"]);
  assert.match(sends[0][2], /2026-W50/);
  assert.match(sends[0][2], /2 khách, 1 khách có nợ quá hạn/);
  assert.match(sends[0][2], /https:\/\/desk\.test\//);
  assert.deepEqual(Object.keys(sp.readJson(`${WS}/current.json`).notified), ["an@x.test", "binh@x.test"]);

  assert.equal((await desk.notify("vi", "https://desk.test/")).status, "already");
  assert.equal(sp.log.filter((x) => x[0] === "send").length, 2);
  assert.equal((await desk.notify("en", "https://desk.test/", { force: true })).sent.length, 2);
  assert.equal(sp.log.filter((x) => x[0] === "send").length, 4);
});

test("gửi lỗi một người thì vẫn gửi người khác; app chưa được cấp quyền Teams thì dừng hẳn", async () => {
  const { desk, sp } = await setup(FIN);
  const send = sp.g.sendChat;
  sp.g.sendChat = async (chatId, html) => {
    if (chatId.endsWith("u-an")) throw Object.assign(new Error("chat blocked"), { status: 403 });
    return send(chatId, html);
  };
  const res = await desk.notify("vi", "https://desk.test/");
  assert.deepEqual(res.sent, ["binh@x.test"]);
  assert.deepEqual(res.failed.map((f) => f.upn), ["an@x.test"]);
  assert.deepEqual(Object.keys(sp.readJson(`${WS}/current.json`).notified), ["binh@x.test"]);

  const other = await setup(FIN);
  other.sp.g.createChat = async () => { throw Object.assign(new Error("AADSTS65001"), { code: "consent_missing" }); };
  await assert.rejects(other.desk.notify("vi", "https://desk.test/"), (e) => e.code === "consent_missing");
});

test("chưa phát hành tuần nào thì không gửi tin; latest() là tuần mới nhất trong reports.json", async () => {
  const { desk } = await setup(FIN, { cur: null });
  assert.equal((await desk.notify("vi", "https://desk.test/")).status, "not_published");
  assert.deepEqual(await desk.latest(), { week: "2026-W50", id: "R50", name: N50 });
});

test("khung phát hành đọc tuần mới nhất nhưng không đổi báo cáo đang mở để ghi", async () => {
  const prev = current("R49", "2026-W49", sale(BINH, ["Binh Tran"]));
  const { desk, book } = await setup(FIN, { cur: prev, salesmen: MAP });
  const { rows } = await desk.loadReport("R49");
  const info = await desk.publishInfo();
  assert.equal(info.latest.week, "2026-W50");
  assert.deepEqual(info.names, ["Admin", "An Nguyen", "Binh Tran"]);
  assert.deepEqual(info.counts, { Admin: 1, "An Nguyen": 2, "Binh Tran": 2 });
  const r = row(rows, "C002");
  assert.equal((await desk.saveReason(r, "mới", r.reason)).status, "saved");
  assert.deepEqual(book("R49").writes, [["O8", "mới"]]);
});

const HEAD = { upn: "head@x.test", id: "u-head", name: "Head FIN" };
const BOSS = { upn: "boss@x.test", id: "u-boss", name: "Boss", mail: "boss.mail@x.test" };
const CEO = { upn: "ceo@x.test", id: "u-ceo", name: "CEO" };
const TEAM = { headFin: [HEAD, { upn: "fin@x.test", id: "u-fin", name: "Fin" }], leaders: [CEO, HEAD], managers: { "an@x.test": BOSS, "Binh@x.test": HEAD } };
const mails = (sp) => sp.log.filter((x) => x[0] === "mail").map((x) => x[1]);
const to = (m, k = "toRecipients") => m[k].map((r) => r.emailAddress.address);

test("thư Outlook: To Sales, CC quản lý + Head FIN, bỏ trùng và bỏ người bấm; thư tổng hợp To lãnh đạo, CC Head FIN", async () => {
  const { desk, sp } = await setup(FIN, { team: TEAM });
  const res = await desk.notify("vi", "https://desk.test/");
  assert.deepEqual(res.sent, ["an@x.test", "binh@x.test"]);
  assert.deepEqual(res.mailed, ["an@x.test", "binh@x.test"]);
  assert.equal(res.leaders, true);
  const [an, binh, lead] = mails(sp);
  assert.deepEqual(to(an), ["an@x.test"]);
  assert.deepEqual(to(an, "ccRecipients"), ["boss.mail@x.test", "head@x.test"]);
  assert.deepEqual(to(binh, "ccRecipients"), ["head@x.test"]);          // quản lý trùng Head FIN: một lần
  assert.ok(![...to(an, "ccRecipients"), ...to(binh, "ccRecipients")].includes("fin@x.test"));   // người bấm không tự CC
  assert.match(an.subject, /2026-W50: 1 khách cần lý do/);
  assert.equal(an.body.contentType, "HTML");
  assert.match(an.body.content, /Alpha Co/);                             // quá hạn, chưa có lý do
  assert.doesNotMatch(an.body.content, /Beta/);                          // không quá hạn
  assert.match(an.body.content, /29\/11\/2026 – 05\/12\/2026/);
  assert.deepEqual(to(lead), ["ceo@x.test", "head@x.test"]);
  assert.deepEqual(to(lead, "ccRecipients"), []);                        // Head FIN đã ở To
  assert.match(lead.body.content, /180/);
  assert.match(lead.body.content, /Gamma/);
  const cur = sp.readJson(`${WS}/current.json`);
  assert.deepEqual(Object.keys(cur.mailed), ["an@x.test", "binh@x.test"]);
  assert.ok(cur.leadersMailed);
  assert.equal((await desk.notify("vi", "https://desk.test/")).status, "already");
  assert.equal(mails(sp).length, 3);
});

test("chưa được cấp quyền gửi thư: kiểm trước, không gửi tin Teams hay thư nào", async () => {
  const { desk, sp } = await setup(FIN, { team: TEAM });
  sp.g.ready = async (scopes) => {
    if (scopes.includes("Mail.Send")) throw Object.assign(new Error("AADSTS65001"), { code: "consent_missing", params: { scopes: "Mail.Send" } });
    return true;
  };
  await assert.rejects(desk.notify("vi", "https://desk.test/"), (e) => e.code === "consent_missing");
  assert.deepEqual(sp.log.filter((x) => x[0] === "send" || x[0] === "mail"), []);
  assert.deepEqual(sp.readJson(`${WS}/current.json`).notified, {});
});

test("thư lỗi một người vẫn gửi người khác và vẫn gửi tin Teams; thiếu quản lý thì chỉ CC Head FIN", async () => {
  const { desk, sp } = await setup(FIN, { team: { headFin: [HEAD], leaders: [], managers: {} } });
  const send = sp.g.sendMail;
  sp.g.sendMail = async (m) => {
    if (m.toRecipients[0].emailAddress.address === "an@x.test") throw Object.assign(new Error("mailbox full"), { status: 500 });
    return send(m);
  };
  const res = await desk.notify("en", "https://desk.test/");
  assert.deepEqual(res.sent, ["an@x.test", "binh@x.test"]);
  assert.deepEqual(res.mailed, ["binh@x.test"]);
  assert.deepEqual(res.failed.map((f) => [f.upn, f.channel]), [["an@x.test", "mail"]]);
  assert.deepEqual(res.missingManager, ["An", "Binh"]);
  assert.equal(res.leaders, false);
  const [binh] = mails(sp);
  assert.deepEqual(to(binh, "ccRecipients"), ["head@x.test"]);
  assert.match(binh.subject, /^Receivables 2026-W50/);
});

test("phát hành tuần mới xoá dấu đã gửi thư; phát hành lại cùng tuần giữ dấu", async () => {
  const MAPX = { "An Nguyen": { upn: "an@x.test", id: "u-an", name: "An", mail: "an.mail@x.test" }, "Binh Tran": { upn: "binh@x.test", id: "u-binh", name: "Binh" }, Admin: { skip: true } };
  const prev = { ...current("R50", "2026-W50", sale(AN, ["An Nguyen"]), { "an@x.test": "t1" }), mailed: { "an@x.test": "t1" }, leadersMailed: "t1" };
  const same = await setup(FIN, { cur: prev, salesmen: MAPX });
  await same.desk.publish();
  const a = same.sp.readJson(`${WS}/current.json`);
  assert.deepEqual(a.mailed, { "an@x.test": "t1" });
  assert.equal(a.leadersMailed, "t1");
  assert.equal(a.sales["an@x.test"].mail, "an.mail@x.test");
  const older = await setup(FIN, { cur: { ...prev, report: { id: "R49", name: N49 } }, salesmen: MAPX });
  await older.desk.publish();
  const b = older.sp.readJson(`${WS}/current.json`);
  assert.deepEqual(b.mailed, {});
  assert.equal(b.leadersMailed, undefined);
});

test("team.json: đọc chuẩn hoá, lưu kèm người sửa", async () => {
  const { desk, sp } = await setup(FIN);
  assert.deepEqual(await desk.loadTeam(), { headFin: [], leaders: [], managers: {} });
  await desk.saveTeam({ headFin: [{ upn: "HEAD@x.test", id: "u-head", name: "Head FIN" }], managers: { "AN@x.test": BOSS } });
  const saved = sp.readJson(`${TOOL}/team.json`);
  assert.deepEqual(saved.headFin, [HEAD]);
  assert.deepEqual(Object.keys(saved.managers), ["an@x.test"]);
  assert.equal(saved.by, "fin@x.test");
  assert.deepEqual((await desk.loadTeam()).leaders, []);
});

test("xem trước: người nhận và thư mẫu giống hệt thư gửi thật, không gửi gì", async () => {
  const { desk, sp } = await setup(FIN, { team: TEAM });
  const pre = await desk.notifySample("vi", "https://desk.test/");
  assert.deepEqual(pre.plan.sales.map((s) => s.upn), ["an@x.test", "binh@x.test"]);
  assert.deepEqual(pre.plan.leaders.to.map((p) => p.upn), ["ceo@x.test", "head@x.test"]);
  assert.deepEqual(sp.log.filter((x) => ["send", "mail", "ready"].includes(x[0])), []);
  await desk.notify("vi", "https://desk.test/");
  const real = mails(sp)[0];
  assert.equal(pre.sample.subject, real.subject);
  assert.equal(pre.sample.html, real.body.content);
});

test("gửi thử: mọi tin và thư chỉ tới người thử, không CC, có nhãn thử, không tính là đã gửi", async () => {
  const { desk, sp } = await setup(FIN, { team: TEAM });
  const res = await desk.notifyTest("vi", "https://desk.test/", HEAD);
  assert.deepEqual([res.status, res.total, res.chats, res.mails, res.leaders, res.teams], ["ok", 2, 2, 2, true, true]);
  const sent = mails(sp);
  assert.equal(sent.length, 3);
  for (const m of sent) {
    assert.deepEqual(to(m), ["head@x.test"]);
    assert.deepEqual(to(m, "ccRecipients"), []);
    assert.match(m.subject, /^\[Thử\] /);
    assert.match(m.body.content, /Bản thử/);
  }
  assert.match(sent[0].body.content, /Bản thật gửi tới <b>An<\/b>, CC Boss, Head FIN/);   // nói rõ bản thật gửi ai, CC ai
  assert.match(sent[0].body.content, /Alpha Co/);                                            // nội dung đúng như thư thật của An
  assert.match(sent[2].body.content, /Bản thật gửi tới <b>CEO, Head FIN<\/b>/);
  const chats = sp.log.filter((x) => x[0] === "send");
  assert.deepEqual(chats.map((x) => x[1]), ["chat:u-fin:u-head", "chat:u-fin:u-head"]);      // một chat với người thử, không chat với Sales
  assert.match(chats[1][2], /Bản thật gửi tới <b>Binh<\/b>/);
  const cur = sp.readJson(`${WS}/current.json`);
  assert.deepEqual([cur.notified, cur.mailed, cur.leadersMailed], [{}, undefined, undefined]);
  assert.equal((await desk.notify("vi", "https://desk.test/")).sent.length, 2);                // Gửi thật sau đó không bị coi là gửi lại
});

test("gửi thử cho chính mình: chỉ thư, bỏ Teams; chưa mở cho Sales thì không gửi gì", async () => {
  const { desk, sp } = await setup(FIN, { team: TEAM });
  const [me] = await desk.testPeople();
  assert.equal(me.upn, "fin@x.test");
  const res = await desk.notifyTest("en", "https://desk.test/", me);
  assert.deepEqual([res.teams, res.chats, res.mails, res.leaders], [false, 0, 2, true]);
  assert.ok(!sp.log.some((x) => x[0] === "ready" && /Chat/.test(x[1])));
  assert.ok(mails(sp).every((m) => to(m).join() === "fin@x.test" && /^\[Test\] /.test(m.subject)));
  const people = (await desk.testPeople()).map((p) => p.upn);
  assert.deepEqual(people, ["fin@x.test", "head@x.test", "ceo@x.test", "boss@x.test", "an@x.test", "binh@x.test"]);   // không lặp, người bấm đứng đầu
  const empty = await setup(FIN, { team: TEAM, cur: null });
  assert.equal((await empty.desk.notifyTest("vi", "https://desk.test/", HEAD)).status, "not_published");
  assert.deepEqual(empty.sp.log.filter((x) => x[0] === "send" || x[0] === "mail"), []);
});

const MONICA = { id: "u-mon", displayName: "Monica", userPrincipalName: "monica@x.test", mail: "monica@x.test" };
const LEAD_TEAM = { headFin: [HEAD], leaders: [], managers: { "binh@x.test": { upn: "monica@x.test", id: "u-mon", name: "Monica" } } };

test("Mở cho Sales ghi team của quản lý; quản lý không có khách vẫn được cấp quyền nhưng không nhận thư riêng", async () => {
  const { desk, sp } = await setup(FIN, { cur: null, salesmen: MAP, team: LEAD_TEAM });
  const res = await desk.publish();
  assert.equal(res.granted, 3);
  assert.deepEqual(sp.log.find((x) => x[0] === "invite"), ["invite", "R50", ["an@x.test", "binh@x.test", "monica@x.test"], "write"]);
  const cur = sp.readJson(`${WS}/current.json`);
  assert.deepEqual(cur.sales["monica@x.test"], { name: "Monica", id: "u-mon", salesmen: [], team: ["Binh Tran"] });
  assert.equal(cur.sales["an@x.test"].team, undefined);
  const plan = await desk.notifyPlan();
  assert.deepEqual(plan.sales.map((s) => s.upn), ["an@x.test", "binh@x.test"]);
  assert.deepEqual(plan.sales[1].cc.map((p) => p.upn), ["monica@x.test", "head@x.test"]);   // Monica nhận CC thư của Binh
  assert.deepEqual(plan.skipped, []);
});

test("quản lý thấy và ghi lý do khách của mình và của team, không ghi được khách ngoài team", async () => {
  const cur = current("R50", "2026-W50", { ...sale(AN, ["An Nguyen"]), ...sale(BINH, ["Binh Tran"]),
    "monica@x.test": { name: "Monica", id: "u-mon", salesmen: ["Admin"], team: ["Binh Tran"] } });
  const { desk, book } = await setup(MONICA, { cur });
  assert.equal(desk.role, "sales");
  assert.deepEqual([desk.ownNames(), desk.teamNames(), desk.myNames()], [["Admin"], ["Binh Tran"], ["Admin", "Binh Tran"]]);
  const { rows } = await desk.loadReport("R50");
  assert.deepEqual(codes(desk.visibleRows(rows)), ["C002", "C003"]);
  const r = row(rows, "C002");
  assert.equal((await desk.saveReason(r, "Monica ghi thay Binh", r.reason)).status, "saved");
  assert.deepEqual(book("R50").writes.at(-1), ["O8", "Monica ghi thay Binh"]);
  assert.equal((await desk.saveReason(row(rows, "C001"), "x", "")).status, "forbidden");
});
