// Đọc sheet Receivables của báo cáo tuần, lọc dòng theo Sales, soạn tin thông báo, soạn dòng History.
// Không gọi mạng: nhận mảng giá trị như Graph Excel API trả về (usedRange.values), để thử được bằng Node.

/** Tiêu đề cột trong báo cáo (động cơ wr/ sinh ra). Vị trí cột tìm theo tiêu đề, không viết cứng chữ cái. */
export const COLS = {
  no: "No.", code: "Code", name: "Customer's Name", term: "Credit Term", total: "Total", current: "Current",
  b1: "1 - 30", b2: "31 - 60", b3: "61 - 90", b4: "91 - 120", b5: "120+",
  salesman: "Salesman", job: "Job Number", last: "Reason last week (read only)", reason: "Reason for late payment",
};
const BUCKETS = ["b1", "b2", "b3", "b4", "b5"];

/**
 * Sheet và bảng lịch sử sửa lý do trong chính file báo cáo. pipeline.py dùng cùng tên khi chạy lại tuần.
 * Không đặt tên sheet là "History": Excel giữ tên đó cho lịch sử theo dõi thay đổi, Graph trả 400 khi tạo sheet.
 */
export const HISTORY = {
  sheet: "Reason History",
  table: "ReasonHistory",
  header: ["Time", "Week", "Code", "Customer", "Old reason", "New reason", "Edited by", "Email"],
};

export const normName = (s) => String(s ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
const num = (v) => (typeof v === "number" ? v : Number(String(v ?? "").replace(/[,\s]/g, "")) || 0);
const text = (v) => (v === null || v === undefined ? "" : String(v));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function colLetter(i) {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** Một ô Salesman có thể ghi nhiều người: "A, B", "A; B", "A / B", "A & B". */
export function splitSalesmen(cell) {
  return text(cell).split(/[,;/&]/).map(normName).filter(Boolean);
}

/**
 * values: mảng 2 chiều của vùng đọc; firstRow: số dòng Excel của values[0].
 * Trả về dòng tiêu đề, chữ cái từng cột, và các dòng khách (cột No. là số). Tên Sales ở dòng job con gộp vào dòng khách.
 */
export function parseReceivables(values, firstRow = 1) {
  const h = values.findIndex((r) => r.some((c) => normName(c).toLowerCase() === COLS.reason.toLowerCase()));
  const bad = () => Object.assign(new Error("receivables_header"), { code: "receivables_header" });
  if (h < 0) throw bad();
  const head = values[h].map((c) => normName(c).toLowerCase());
  const idx = {};
  for (const [k, title] of Object.entries(COLS)) {
    const t = title.toLowerCase();
    idx[k] = head.findIndex((c) => c === t || (k === "last" && c.startsWith("reason last week")));
  }
  for (const k of ["no", "code", "name", "salesman", "reason"]) if (idx[k] < 0) throw bad();
  const col = Object.fromEntries(Object.entries(idx).filter(([, i]) => i >= 0).map(([k, i]) => [k, colLetter(i)]));
  const get = (r, k) => (idx[k] >= 0 ? r[idx[k]] : "");

  const rows = [];
  let cur = null;
  for (let i = h + 1; i < values.length; i++) {
    const r = values[i];
    const no = get(r, "no");
    if (typeof no === "number" || (/^\d+$/.test(text(no).trim()))) {
      const salesmanText = text(get(r, "salesman"));
      cur = {
        row: firstRow + i, no: num(no), code: normName(get(r, "code")), name: normName(get(r, "name")),
        total: num(get(r, "total")), overdue: BUCKETS.reduce((s, k) => s + num(get(r, k)), 0),
        salesmanText, salesmen: splitSalesmen(salesmanText), last: text(get(r, "last")), reason: text(get(r, "reason")),
      };
      rows.push(cur);
    } else if (cur) {
      for (const n of splitSalesmen(get(r, "salesman"))) if (!cur.salesmen.includes(n)) cur.salesmen.push(n);
    }
  }
  return { headerRow: firstRow + h, col, rows };
}

export function salesmenIn(rows) {
  return [...new Set(rows.flatMap((r) => r.salesmen))].sort((a, b) => a.localeCompare(b, "vi"));
}

export function rowsForNames(rows, names) {
  const want = new Set(names.map(normName));
  return rows.filter((r) => r.salesmen.some((n) => want.has(n)));
}

export function summaryFor(rows) {
  const overdue = rows.reduce((s, r) => s + r.overdue, 0);
  return { customers: rows.length, overdueCustomers: rows.filter((r) => r.overdue > 0.5).length, overdue: Math.round(overdue) };
}

/** Tin Teams gửi riêng cho một Sales, theo ngôn ngữ đang chọn của người bấm gửi. */
export function noticeHtml(lang, { week, customers, overdueCustomers, overdue, url }) {
  const u = esc(url);
  if (lang === "en") {
    return `The weekly receivables report <b>${esc(week)}</b> is ready on fin-desk.<br>`
      + `You look after ${customers} customer(s), ${overdueCustomers} with overdue debt `
      + `(overdue total ${Math.round(overdue).toLocaleString("en-US")} VND).<br>`
      + `Enter late-payment reasons here: <a href="${u}">${u}</a>`;
  }
  return `Công nợ tuần <b>${esc(week)}</b> đã có trên fin-desk.<br>`
    + `Bạn đang theo ${customers} khách, ${overdueCustomers} khách có nợ quá hạn `
    + `(tổng quá hạn ${Math.round(overdue).toLocaleString("vi-VN")} đ).<br>`
    + `Vào ghi lý do trễ hạn tại: <a href="${u}">${u}</a>`;
}

export function historyRow({ time, week, code, customer, old, now, by, email }) {
  return [time, week, code, customer, text(old), text(now), by, email];
}
