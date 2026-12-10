// Trang thử FD-04 → FD-07, không tải MSAL và không gọi SharePoint thật. Mọi tên, số là bịa.
// ?role=fin|sales · ?tab=run|overview|reasons|people · ?prepared (đủ tên đã nối) · ?published (đã mở cho Sales) · ?noteam (chưa có team.json)
// ?unpublished (vai Sales khi chưa có tuần nào mở) · ?role=lead (Trưởng nhóm Sales mẫu: quản lý của 4 Sales đầu, không có khách đứng tên)
// ?modules=incentive,pnl|none (FIN mở được thư mục tab lớn nào; mặc định cả hai) · ?modulesFail (kiểm quyền PnL lỗi mạng)
import { start } from "../app/main.js";
import { SalesDesk } from "../app/sales.js";
import { CFG, HEADER, TOOL, fakeSharePoint, sample } from "./fixtures.mjs";
import { demoSheets } from "./demo-credit.mjs";
import { addTeams } from "../app/people.js";

const args = new URLSearchParams(location.search);
const all = !["sales", "lead"].includes(args.get("role"));
const demo = fakeSharePoint({ canReadMaster: all });
const SITE = { ...CFG, sharepoint: { ...CFG.sharepoint, incentive: { workspace: "Fin/IncentiveCalculation" }, pnl: { workspace: "Fin/PnL" } } };
// quyền thư mục tab lớn: thư mục chỉ "thấy được" với FIN được cấp; Sales mở ra 404 như SharePoint thật
const moduleArg = args.get("modules") ?? "incentive,pnl";
if (all) for (const k of moduleArg.split(",")) if (SITE.sharepoint[k]) demo.addFolder(SITE.sharepoint[k].workspace);
const itemByPath = demo.g.itemByPath;
const MODULE_PATHS = new Set([SITE.sharepoint.incentive.workspace, SITE.sharepoint.pnl.workspace]);
window.moduleChecks = 0;   // phép thử trình duyệt chờ đủ hai lần kiểm quyền rồi mới kết luận "không thấy tab"
demo.g.itemByPath = async (d, p) => {
  try {
    if (args.has("modulesFail") && p === SITE.sharepoint.pnl.workspace) throw Object.assign(new Error("Demo 503"), { status: 503 });
    return await itemByPath(d, p);
  } finally {
    // đếm sau khi trang đã nhận kết quả và vẽ lại (việc hẹn giờ chạy sau mọi promise đang chờ)
    if (MODULE_PATHS.has(p)) setTimeout(() => { window.moduleChecks += 1; }, 0);
  }
};
const { workspace } = CFG.sharepoint.debtor;
const currentPath = workspace + "/current.json";
const week = "2026-W49";
const reportId = "report-demo";
const reportName = "2026_W49_Credit_Report_Demo.xlsx";
const now = () => new Date(2026, 11, 9, 14, 5);
const names = ["An Nguyen", "Binh Tran", "Chi Le", "Dung Ho", "Em Phan", "Giang Lu", "Hien Ly", "Khanh Vu", "Linh Do", "Cao Văn Minh"];
// Tên cuối mô phỏng danh bạ thật: báo cáo ghi họ tên tiếng Việt, danh bạ ghi tên tiếng Anh, email "<tênanh>.<têngọi>@".
const nick = { 9: { displayName: "Max | Demo", userPrincipalName: "max.minh@example.test" } };
const users = names.map((name, i) => ({
  id: "sales-" + (i + 1), displayName: name, userPrincipalName: "demo" + (i + 1) + "@example.test", report: name, ...nick[i],
}));
const finance = { id: "fin-demo", displayName: "Tài khoản FIN mẫu", userPrincipalName: "finance@example.test" };
const staff = [
  { id: "head-demo", displayName: "Trưởng FIN mẫu", userPrincipalName: "headfin@example.test" },
  { id: "ceo-demo", displayName: "Giám đốc mẫu", userPrincipalName: "ceo@example.test" },
  { id: "lead-demo", displayName: "Trưởng nhóm Sales mẫu", userPrincipalName: "salesleader@example.test" },
  { id: "mia-demo", displayName: "Mia | Demo", userPrincipalName: "mia.minh@example.test" },   // cùng tên gọi "minh", không phải Sales
];
const user = all ? finance : args.get("role") === "lead" ? staff[2] : users[0];
const idx = (key) => HEADER.indexOf(key);
const setValue = (row, header, value) => { row[idx(header)] = value; };
const rows = sample();
setValue(rows[5], "Total", 300000000);
setValue(rows[5], "Current", 180000000);
setValue(rows[5], "1 - 30", 120000000);
setValue(rows[5], "Reason last week (read only)", "Chờ chứng từ");
setValue(rows[7], "Reason for late payment", "Chờ đối chiếu");
for (let i = 4; i <= 60; i += 1) {
  const code = "C" + String(i).padStart(3, "0");
  const overdue = i % 7 === 0 ? 0 : 95000000 - i * 1200000;
  const data = {
    "No.": i, Code: code, "Customer's Name": "Công ty mẫu " + String(i).padStart(2, "0"),
    Total: overdue + 10000000 + i * 170000, Current: 10000000 + i * 170000,
    [["1 - 30", "1 - 30", "1 - 30", "31 - 60", "31 - 60", "61 - 90", "1 - 30", "91 - 120", "31 - 60", "120+"][i % 10]]: overdue,
    Salesman: names[(i - 4) % names.length],
    "Reason last week (read only)": i % 3 === 0 ? "Chờ chứng từ" : "",
    "Reason for late payment": i % 4 === 0 ? "Khách đã hẹn lịch thanh toán" : "",
  };
  rows.push(HEADER.map((key) => data[key] ?? ""));
}
if (args.has("empty")) rows.splice(5);
if (args.has("complete")) {
  for (const row of rows.slice(5)) {
    if (row[idx("Code")]) setValue(row, "Reason for late payment", "Khách đã hẹn lịch thanh toán");
  }
}
demo.addReport(reportId, reportName, rows, demoSheets(rows));
demo.addReport("report-next", "2026_W50_Credit_Report_Demo.xlsx", structuredClone(rows));
demo.putJson(TOOL + "/so-ghi.json", {});
// tuần trước (W48): bớt 6 khách cuối để số khác tuần này, chỉ dùng cho ô chọn tuần ở Tổng quan
const rowsW48 = structuredClone(rows).slice(0, rows.length > 11 ? -6 : rows.length);
demo.addReport("report-w48", "2026_W48_Credit_Report_Demo.xlsx", rowsW48, demoSheets(rowsW48, "At 29 Nov 2026 · Period 23/11/2026 - 29/11/2026"));
demo.putJson(TOOL + "/reports.json", { weeks: { [week]: { id: reportId, name: reportName },
  "2026-W48": { id: "report-w48", name: "2026_W48_Credit_Report_Demo.xlsx" } } });
const completeMap = Object.fromEntries(users.map((u) => [u.report, { id: u.id, upn: u.userPrincipalName, name: u.displayName }]));
if (rows.length > 5) completeMap.Admin = { skip: true };
const savedMap = { ...completeMap };
if (all && !args.has("prepared")) {
  delete savedMap.Admin;
  delete savedMap[names.at(-1)];
}
demo.putJson(TOOL + "/salesmen.json", { names: savedMap });
const who = (u) => ({ upn: u.userPrincipalName, id: u.id, name: u.displayName });
const teamSeed = args.has("noteam") ? null : { headFin: [who(staff[0])], leaders: [who(staff[1])],
  managers: Object.fromEntries(users.slice(0, 4).map((u) => [u.userPrincipalName, who(staff[2])])) };
// tuần đã mở sẵn: dựng như nút Mở cho Sales (quản lý nhận thêm team, FD-12)
const seededSales = addTeams(Object.fromEntries(users.map((u) => [u.userPrincipalName, {
  id: u.id, name: u.displayName, salesmen: [u.report],
}])), teamSeed);
if ((!all && !args.has("unpublished")) || args.has("published")) {
  demo.putJson(currentPath, {
    week, report: { id: reportId, name: reportName }, published: now().toISOString(),
    sales: seededSales, notified: {},
  });
}
if (teamSeed) demo.putJson(TOOL + "/team.json", teamSeed);
demo.g.users = async () => [...users, ...staff, finance];
const sendChat = demo.g.sendChat;
const sendMail = demo.g.sendMail;
let reject = false;
let rejectMail = false;
let noConsent = false;
demo.g.sendChat = async (chatId, html) => {
  if (reject && chatId.endsWith(":sales-2")) throw new Error("Teams demo 503");
  await sendChat(chatId, html);
};
demo.g.sendMail = async (message) => {
  if (rejectMail && message.toRecipients[0].emailAddress.address === users[2].userPrincipalName) throw new Error("Mail demo 503");
  await sendMail(message);
};
demo.g.ready = async (scopes) => {
  if (noConsent && scopes.includes("Mail.Send")) throw Object.assign(new Error("AADSTS65001"), { code: "consent_missing", params: { scopes: "Mail.Send" } });
  return true;
};
const pause = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));
let forbidWrite = false;
let failRead = args.has("fatal");
function workbook(...params) {
  const book = demo.workbook(...params);
  return {
    ...book,
    async open(...options) {
      await pause();
      if (forbidWrite) throw Object.assign(new Error("Demo 403"), { status: 403 });
      return book.open(...options);
    },
    async values(...options) {
      if (args.has("slow")) await pause(600);
      if (failRead) throw Object.assign(new Error("Demo unreadable"), { code: "report_missing", params: { id: reportId } });
      return book.values(...options);
    },
    async grid(...options) {
      await pause(args.has("slow") ? 600 : 60);
      if (failRead) throw Object.assign(new Error("Demo unreadable"), { code: "report_missing", params: { id: reportId } });
      return book.grid(...options);
    },
  };
}

const sheet = new DOMParser().parseFromString(await (await fetch("index.html")).text(), "text/html");
sheet.querySelectorAll("script").forEach((script) => script.remove());
document.body.replaceChildren(...sheet.body.children);
document.body.insertAdjacentHTML("beforeend", '<details id="demo-controls" class="card"><summary>SharePoint giả / Demo</summary>'
  + '<a class="button small" href="tests/desk.html?role=fin">FIN</a> <a class="button small" href="tests/desk.html?role=sales">Sales</a></details>');

const listing = {
  url: "https://sp.test/demo", weeks: [week],
  files: ["Summary", "Detail", "Payables", "SMS", "Sales", "Ledger"].map((name, i) => ({
    name: "Demo_" + name + ".xlsx", size: 100000 * (i + 1), lastModifiedDateTime: now().toISOString(),
  })),
};
const desk = {
  open: async () => listing, list: async () => listing, bootPython: async () => {},
  async run(options, step) {
    for (const key of ["read", "python", "run", "write", "move"]) { step(key); await pause(30); }
    return { status: "ok", week: options.rerunWeek || week, report: reportName, reportUrl: "https://sp.test/demo-report" };
  },
};

window.demo = {
  count: (action) => demo.log.filter(([key]) => key === action).length,
  historyLength: () => demo.books.get(reportId).history.length,
  failTeams: (value) => { reject = value; },
  failMail: (value) => { rejectMail = value; },
  noMailConsent: (value) => { noConsent = value; },
  mails: () => demo.log.filter(([key]) => key === "mail").map(([, m]) => m),
  team: () => demo.readJson(TOOL + "/team.json"),
  current: () => demo.readJson(currentPath),
  salesmen: () => demo.readJson(TOOL + "/salesmen.json"),
  deny: (value) => { forbidWrite = value; },
  setReason(code, reason) {
    const row = rows.find((r) => r[idx("Code")] === code);
    if (!row) throw new Error("Unknown demo customer " + code);
    setValue(row, "Reason for late payment", reason);
  },
  remove(code) {
    const index = rows.findIndex((r) => r[idx("Code")] === code);
    if (index < 0) throw new Error("Unknown demo customer " + code);
    rows.splice(index, 1);
  },
  lock() {
    const current = demo.readJson(currentPath);
    demo.putJson(currentPath, { ...current, week: "2026-W50", report: { id: "report-next", name: "2026_W50_Credit_Report_Demo.xlsx" } });
  },
  failRead(value) { failRead = value; },
};

await start({
  initialTab: args.get("tab") || undefined,
  getAccount: async () => { await pause(250); return { name: user.displayName, username: user.userPrincipalName }; },
  getSales: async () => new SalesDesk(SITE, demo.g, user, { workbook, now }),
  getDesk: () => desk,
  pageUrl: new URL("tests/desk.html?role=sales", document.baseURI).href,
  signOut: () => location.assign("tests/desk.html"),
});
