// Trang thử FD-04, không tải MSAL và không gọi SharePoint thật.
import { start } from "../app/main.js";
import { SalesDesk } from "../app/sales.js";
import { CFG, HEADER, TOOL, fakeSharePoint, sample } from "./fixtures.mjs";

const args = new URLSearchParams(location.search);
const all = args.get("role") !== "sales";
const demo = fakeSharePoint({ canReadMaster: all });
const { workspace } = CFG.sharepoint.debtor;
const currentPath = workspace + "/current.json";
const week = "2026-W49";
const reportId = "report-demo";
const reportName = "2026_W49_Credit_Report_Demo.xlsx";
const now = () => new Date(2026, 11, 9, 14, 5);
const names = ["An Nguyen", "Binh Tran", "Chi Le", "Dung Ho", "Em Phan", "Giang Lu", "Hien Ly", "Khanh Vu", "Linh Do", "Minh Cao"];
const users = names.map((name, i) => ({
  id: "sales-" + (i + 1), displayName: name, userPrincipalName: "demo" + (i + 1) + "@example.test",
}));
const finance = { id: "fin-demo", displayName: "Tài khoản FIN mẫu", userPrincipalName: "finance@example.test" };
const user = all ? finance : users[0];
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
    Total: overdue + 10000000 + i * 170000, Current: 10000000 + i * 170000, "1 - 30": overdue,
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
demo.addReport(reportId, reportName, rows);
demo.addReport("report-next", "2026_W50_Credit_Report_Demo.xlsx", structuredClone(rows));
demo.putJson(TOOL + "/so-ghi.json", {});
demo.putJson(TOOL + "/reports.json", { weeks: { [week]: { id: reportId, name: reportName } } });
const completeMap = Object.fromEntries(users.map((u) => [u.displayName, { id: u.id, upn: u.userPrincipalName, name: u.displayName }]));
if (rows.length > 5) completeMap.Admin = { skip: true };
const savedMap = { ...completeMap };
if (all && !args.has("prepared")) {
  delete savedMap.Admin;
  delete savedMap[names.at(-1)];
}
demo.putJson(TOOL + "/salesmen.json", { names: savedMap });
const seededSales = Object.fromEntries(users.map((u) => [u.userPrincipalName, {
  id: u.id, name: u.displayName, salesmen: [u.displayName],
}]));
if (!all || args.has("published")) {
  demo.putJson(currentPath, {
    week, report: { id: reportId, name: reportName }, published: now().toISOString(),
    sales: seededSales, notified: {},
  });
}
demo.g.users = async () => users;
const sendChat = demo.g.sendChat;
let reject = false;
demo.g.sendChat = async (chatId, html) => {
  if (reject && chatId.endsWith(":sales-2")) throw new Error("Teams demo 503");
  await sendChat(chatId, html);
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
  initialTab: args.has("run") ? "run" : "reasons",
  getAccount: async () => { await pause(250); return { name: user.displayName, username: user.userPrincipalName }; },
  getSales: async () => new SalesDesk(CFG, demo.g, user, { workbook, now }),
  getDesk: () => desk,
  pageUrl: new URL("tests/desk.html?role=sales", document.baseURI).href,
  signOut: () => location.assign("tests/desk.html"),
});
