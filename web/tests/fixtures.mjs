// Dữ liệu thử dùng chung cho phép thử web/. Tự bịa, không phải số liệu thật.

export const HEADER = ["No.", "Code", "Customer's Name", "Credit Term", "Total", "Current", "1 - 30", "31 - 60", "61 - 90",
  "91 - 120", "120+", "Salesman", "Job Number", "Reason last week (read only)", "Reason for late payment", "Đối chiếu job (FIN)"];
const blank = () => new Array(16).fill("");
const row = (o) => { const r = blank(); for (const [k, v] of Object.entries(o)) r[HEADER.indexOf(k)] = v; return r; };

/** Sheet Summary giả tối thiểu: kỳ báo cáo ở A3, số chính tuần trước / tuần này ở cột B / C, khoá máy đọc ở cột F. */
export function summarySheet() {
  const r = (label, last, now, key) => [label, last, now, "", "", key];
  return [["CÔNG TY GIẢ"], ["Credit summary"], ["At 05 Dec 2026 · Period 29/11/2026 - 05/12/2026"], [],
    r("Total receivables", 150, 180, "tong_phai_thu"), r("Overdue", 70, 90, "qua_han"), r("Bad debt", 20, 30, "no_xau"), r("Collected", 5, 12, "da_thu")];
}

/** Bảng giả: 4 dòng tiêu đề, dòng 5 là tiêu đề cột, 3 khách + 2 dòng job con. */
export function sample() {
  return [
    ["CÔNG TY GIẢ", ...blank().slice(1)], ["Overdue Debtors Reports", ...blank().slice(1)],
    ["At 05 Dec 2026", ...blank().slice(1)], ["Accounts receivables", ...blank().slice(1)],
    HEADER,
    row({ "No.": 1, Code: "C001", "Customer's Name": "Alpha Co", Total: 100, Current: 40, "1 - 30": 60, Salesman: "An Nguyen",
      "Reason last week (read only)": "đã hẹn", "Reason for late payment": "" }),
    row({ "Customer's Name": "    └ JOB1 · x", "Job Number": "JOB1" }),
    row({ "No.": 2, Code: "C002", "Customer's Name": "Beta <Ltd>", Total: 50, Current: 50, Salesman: "An Nguyen, Binh Tran",
      "Reason for late payment": "chờ duyệt" }),
    row({ "No.": 3, Code: "C003", "Customer's Name": "Gamma", Total: 30, "120+": 30, Salesman: "Admin" }),
    row({ "Customer's Name": "    └ JOB9 · y", Salesman: "Binh Tran", "Job Number": "JOB9" }),
  ];
}

export const CFG = {
  sharepoint: {
    host: "x.sharepoint.test", sitePath: "/sites/fin",
    debtor: { workspace: "Fin/debtor", folders: { raw: "raw", master: "master", tool: "_tool" } },
  },
};
const WS = CFG.sharepoint.debtor.workspace;
export const TOOL = `${WS}/master/_tool`;

/**
 * SharePoint giả cho SalesDesk: file theo đường dẫn, JSON, quyền, chat, và sổ Excel trong bộ nhớ.
 * canReadMaster = false giả lập Sales (đọc master/ bị từ chối).
 */
export function fakeSharePoint({ canReadMaster = true } = {}) {
  const opt = { canReadMaster };
  const byPath = new Map(), byId = new Map(), json = new Map(), books = new Map(), perms = new Map();
  const log = [];
  const add = (path, extra = {}) => {
    const it = { id: extra.id || `id:${path}`, name: path.split("/").pop(), path, webUrl: `https://sp.test/${path}`, ...extra };
    byPath.set(path, it);
    byId.set(it.id, it);
    return it;
  };
  for (const p of [WS, `${WS}/master`, TOOL]) add(p, { folder: {} });
  const denied = (p) => !opt.canReadMaster && p.startsWith(`${WS}/master`);

  const g = {
    siteDrive: async () => ({ id: "D" }),
    async itemByPath(_d, p) {
      if (denied(p)) throw Object.assign(new Error("403"), { status: 403 });
      return byPath.get(p) || null;
    },
    itemById: async (_d, id) => byId.get(id) || null,
    getJson: async (_d, it) => structuredClone(json.get(it.id)),
    async putJson(_d, parentId, name, obj) {
      const path = `${byId.get(parentId).path}/${name}`;
      const it = byPath.get(path) || add(path, { file: {} });
      json.set(it.id, structuredClone(obj));
      log.push(["putJson", path]);
      return it;
    },
    invite: async (_d, id, upns, role) => { log.push(["invite", id, [...upns], role]); },
    permissions: async (_d, id) => structuredClone(perms.get(id) || []),
    deletePermission: async (_d, id, pid) => { log.push(["delete", id, pid]); },
    users: async () => [],
    createChat: async (a, b) => ({ id: `chat:${a}:${b}` }),
    sendChat: async (chatId, html) => { log.push(["send", chatId, html]); },
    ready: async (scopes) => { log.push(["ready", scopes.join(" ")]); return true; },
    sendMail: async (message) => { log.push(["mail", structuredClone(message)]); },
  };

  const workbook = (_g, _d, id) => {
    const b = books.get(id);
    return {
      open: async () => { b.sessions += 1; },
      close: async () => {},
      values: async () => ({ firstRow: 1, values: structuredClone(b.values) }),
      grid: async (name) => structuredClone(name === "Receivables" ? b.values : b.sheets?.[name] ?? null),
      async write(_sheet, address, values) {
        const m = /^([A-Z]+)(\d+)$/.exec(address);
        const ci = [...m[1]].reduce((s, c) => s * 26 + c.charCodeAt(0) - 64, 0) - 1;
        b.values[Number(m[2]) - 1][ci] = values[0][0];
        b.writes.push([address, values[0][0]]);
      },
      appendHistory: async (row) => { b.history.push(row); },
    };
  };

  return {
    g, log, workbook, books, perms, opt,
    putJson(path, obj) { const it = byPath.get(path) || add(path, { file: {} }); json.set(it.id, structuredClone(obj)); return it; },
    readJson: (path) => structuredClone(json.get(byPath.get(path)?.id)),
    addFolder: (path) => add(path, { folder: {} }),
    addReport(id, name, values, sheets = {}) {
      add(`${WS}/${name}`, { id, file: {} });
      books.set(id, { values, sheets, writes: [], history: [], sessions: 0 });
    },
  };
}
