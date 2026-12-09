// Đọc báo cáo tuần thành số cho tab Tổng quan (FD-06, FD-07). Chuyển từ dashboard cũ web/debtor/charts.js
// (parse, tierOf, salesStats), cùng luật Head of FIN: tiền lấy từ file, chỉ tính lại nhóm rủi ro và mức màu theo lý do mới nhất.
// Vào: mỗi sheet là mảng giá trị căn từ ô A1 (như Graph Excel API trả về, ngày là số seri Excel). Không gọi mạng,
// không chứa chữ giao diện: trả về khoá (N0–N4, X, S1–S7, trend…) để giao diện tự dịch.
import { normName, splitSalesmen } from "./receivables.js";
import { fold } from "./view-controls.js";

export const BUCKETS = ["Current", "1 - 30", "31 - 60", "61 - 90", "91 - 120", "120+"];
/** Sheet đọc cho người thấy hết, và cho Sales (chỉ phần khách). */
export const SHEETS = ["Summary", "Receivables", "AR Risk", "Đánh giá", "Tham số", "Contracts", "Invoices", "Payable", "Cash Flow"];
export const SALES_SHEETS = ["Summary", "Receivables", "AR Risk", "Invoices"];
export const TIERS = ["N4", "N3", "N2", "N1", "X", "N0"];
export const LEVELS = 5;   // mức màu Head FIN 0–4: Trắng, Vàng, Cam, Đỏ, Tím

const AUTO = "[TỰ ĐỘNG]";
// Từ khoá trong lý do Sales gõ (nội dung, không dịch) — cùng wr/danhgia và dashboard cũ
const KW_RED = ["mất liên lạc", "không liên lạc được", "hứa không trả", "từ chối thanh toán", "từ chối trả",
  "không chịu thanh toán", "không chịu trả", "bỏ trốn"];
const KW_X = ["cấn trừ", "bù trừ", "thanh toán hộ", "supplier của mình"];
const KW_N4 = ["đang kiện", "mất liên lạc", "khó đòi", "công nợ xấu", "phá sản"];
const MONTHS = "JanFebMarAprMayJunJulAugSepOctNovDec";
const DAY = 864e5;

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const str = (v) => String(v ?? "").trim();
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);

/** Số seri Excel hoặc chữ dd/mm/yyyy → ngày (giờ địa phương, 0 giờ). */
export function toDate(v) {
  if (typeof v === "number" && v > 0) {
    const d = new Date(Math.round((v - 25569) * DAY));
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  }
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(str(v));
  return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
}

const findRow = (R, pred) => (R || []).findIndex((r) => Array.isArray(r) && pred(r.map(str)));
const header = (R, i) => (R[i] || []).map(str);
function colOf(H, name, fallback = -1) {
  const k = H.indexOf(name);
  return k >= 0 ? k : fallback;
}
function layoutError(sheet) {
  return Object.assign(new Error("credit_layout"), { code: "credit_layout", params: { sheet } });
}

/** Sheet Summary: kỳ báo cáo, ngày chốt, số chính tuần này / tuần trước (khoá máy đọc ở cột F), lịch sử các tuần. */
export function parseSummary(S, d = { period: "", range: null, asOf: null, now: {}, last: {}, history: [] }) {
  if (!S) throw layoutError("Summary");
  d.period = str(S[2]?.[0]);
  const at = /At\s+(\d{1,2})\s+(\w{3})\s+(\d{4})/.exec(d.period);
  d.asOf = at ? new Date(+at[3], MONTHS.indexOf(at[2]) / 3, +at[1]) : null;
  const rg = /(\d{2}\/\d{2}\/\d{4})\s*-\s*(\d{2}\/\d{2}\/\d{4})/.exec(d.period);
  d.range = rg ? [toDate(rg[1]), toDate(rg[2])] : null;
  for (const r of S) {
    const k = str(r?.[5]);
    if (/^[a-z_0-9]+$/.test(k)) {
      if (typeof r[2] === "number") d.now[k] = r[2];
      if (typeof r[1] === "number") d.last[k] = r[1];
    }
  }
  const hi = findRow(S, (r) => r[0] === "Week" && r[1] === "Period end");
  if (hi >= 0) {
    const h = header(S, hi);
    for (let i = hi + 1; i < S.length && str(S[i]?.[0]); i++) d.history.push(Object.fromEntries(h.map((k, j) => [k, S[i][j]])));
  }
  return d;
}

export function parseCreditReport(sheets) {
  const d = { period: "", range: null, asOf: null, now: {}, last: {}, history: [], customers: [], contracts: [], vendors: [], payers: [],
    threshold: null, has: Object.fromEntries(SHEETS.map((n) => [n, Array.isArray(sheets[n])])) };
  parseSummary(sheets.Summary, d);

  // Receivables: dòng khách (cột No. là số) + dòng job con (tên bắt đầu bằng └)
  const R = sheets.Receivables;
  const ri = findRow(R, (r) => r.includes("Code") && r.includes("Total"));
  if (ri < 0) throw layoutError("Receivables");
  const H = header(R, ri);
  const c = {
    code: colOf(H, "Code", 1), name: colOf(H, "Customer's Name", 2), term: colOf(H, "Credit Term", 3), total: colOf(H, "Total", 4),
    b0: colOf(H, "Current", 5), salesman: colOf(H, "Salesman", 11), job: colOf(H, "Job Number", 12),
    reason: colOf(H, "Reason for late payment", 13), last: H.findIndex((v) => v.startsWith("Reason last week")),
    check: H.findIndex((v) => v.startsWith("Đối chiếu")),
    sales3: ["Adverse info? (Sales)", "Customer responds? (Sales)", "Broken promises / often late? (Sales)"].map((n) => H.indexOf(n)),
  };
  let cur = null;
  for (let i = ri + 1; i < R.length; i++) {
    const r = R[i];
    if (!Array.isArray(r)) continue;
    if (str(r[c.code]).toUpperCase() === "TOTAL") break;
    const name = str(r[c.name]);
    const b = BUCKETS.map((_, k) => num(r[c.b0 + k]));
    if (name.startsWith("└")) {
      if (cur) {
        const salesman = splitSalesmen(r[c.salesman]).join(", ");
        cur.jobs.push({ label: name.replace(/^└\s*/, ""), amount: num(r[c.total]), salesman, job: str(r[c.job]), b,
          status: c.check >= 0 ? str(r[c.check]) : "" });
        for (const n of splitSalesmen(r[c.salesman])) if (!cur.salesmen.includes(n)) cur.salesmen.push(n);
      }
      continue;
    }
    if (!str(r[c.code]) || typeof r[c.total] !== "number") continue;
    const salesmanText = str(r[c.salesman]);
    cur = {
      code: str(r[c.code]), name, term: str(r[c.term]), total: r[c.total], b, salesmanText,
      owner: splitSalesmen(salesmanText)[0] || "", salesmen: splitSalesmen(salesmanText), job: str(r[c.job]),
      reason: str(r[c.reason]), reasonLastWeek: c.last >= 0 ? str(r[c.last]) : "", check: c.check >= 0 ? str(r[c.check]) : "",
      sales3: c.sales3.map((k, j) => (k >= 0 && str(r[k])) || ["Không", "Có", "Không"][j]),
      jobs: [], invoices: [], alerts: [], row: i + 1,
    };
    cur.overdue = sum(b.slice(1), (v) => v);
    cur.oldest = b.reduce((m, v, k) => (v > 0.5 ? k : m), 0);
    d.customers.push(cur);
  }
  const byCode = new Map(d.customers.map((x) => [x.code.toUpperCase(), x]));
  const customer = (code) => byCode.get(str(code).toUpperCase());

  // AR Risk: số tuần trước, ngày hẹn, ngày quá hạn lớn nhất, mức gốc (các cột S1–S7 trong file là công thức: tính lại)
  const K = sheets["AR Risk"];
  const ki = findRow(K, (r) => r.includes("Risk Tier"));
  if (ki >= 0) {
    const kh = header(K, ki);
    const col = (n) => kh.indexOf(n);
    for (let i = ki + 1; i < K.length; i++) {
      const r = K[i];
      if (!Array.isArray(r) || typeof r[0] !== "number") continue;
      const x = customer(r[1]);
      if (!x) continue;
      x.lwTotal = num(r[col("Last week total")]);
      x.lwOverdue = num(r[col("Last week overdue")]);
      x.lw61 = num(r[col("Last week 61+")]);
      x.jobsBySales = str(r[col("Jobs by Salesman")]);
      x.promiseFile = toDate(r[col("Promise date")]);
      x.maxDays = col("Max days overdue") >= 0 && typeof r[col("Max days overdue")] === "number" ? r[col("Max days overdue")] : null;
      x.base = col("Base level (0-4)") >= 0 ? num(r[col("Base level (0-4)")]) : null;
      x.up = col("Upgrade +1") >= 0 ? num(r[col("Upgrade +1")]) : 0;
      x.watch = col("Watch (not overdue)") >= 0 ? str(r[col("Watch (not overdue)")]) : "";
      x.opening = num(r[col("Opening (Misa)")]);
      x.increase = num(r[col("Increase")]);
      x.decrease = num(r[col("Decrease")]);
    }
  }

  // Đánh giá + Tham số: mức màu theo 3 tiêu chí T1–T3 (WR-17), cùng luật wr/tindung.danh_gia_mau5
  const G = sheets["Đánh giá"], TS = sheets["Tham số"];
  const gi = findRow(G, (r) => r.includes("T3: Chưa HĐ / khách mới, ≥ Y"));
  if (gi >= 0 && TS) {
    const gh = header(G, gi);
    const gc = (n) => gh.indexOf(n);
    const param = (label) => {
      const r = TS.find((x) => Array.isArray(x) && str(x[0]) === label);
      return r ? r[1] : null;
    };
    const gross = ["Lãi gộp tháng 1 của quý (VND)", "Lãi gộp tháng 2 của quý (VND)", "Lãi gộp tháng 3 của quý (VND)"]
      .map(param).filter((v) => typeof v === "number" && v > 0);
    const rate = num(param("Tỷ lệ áp dụng trên lãi gộp")), top = num(param("Tỷ lệ top khách đang quá hạn"));
    const buffer = num(param("Buffer hạn mức tạm tính (T2)")) || 1.3;
    const rows = [];
    for (let i = gi + 1; i < G.length; i++) {
      const r = G[i];
      if (!Array.isArray(r) || typeof r[0] !== "number") continue;
      rows.push({ code: str(r[gc("Code")]).toUpperCase(), E: num(r[gc("Total Outstanding")]), F: num(r[gc("Overdue Amount")]),
        billing: num(r[gc("Billing TB/tháng (6 tháng gần nhất)")]), limit: num(r[gc("Credit limit trong hợp đồng")]),
        months: r[gc("Hệ số điều khoản (tháng)")], noContract: str(r[gc("Chưa có HĐ")]) === "Có", isNew: str(r[gc("Khách mới")]) === "Có",
        base: num(r[gc("Mức gốc (0-4)")]) });
    }
    const q = rows.map((x) => x.F).filter((v) => v > 0.5).sort((a, b) => b - a);
    const k = q.length ? Math.ceil(+(q.length * top).toFixed(9)) : 0;
    const x1 = gross.length ? (sum(gross, (v) => v) / gross.length) * rate : 0, x2 = k ? q[k - 1] : 0;
    const X = x1 > 0 && x2 > 0 ? Math.min(x1, x2) : Math.max(x1, x2);
    d.threshold = { X, Y: X / 2 };
    for (const x of rows) {
      const cust = byCode.get(x.code);
      if (!cust) continue;
      const temp = x.billing > 0 && typeof x.months === "number" ? x.billing * x.months * buffer : null;
      const lim = x.limit > 0 ? x.limit : temp;
      const t = [x.F > 0.5 && x.F >= X, lim != null && x.E > lim, (x.noContract || x.isNew) && x.E > 0.5 && x.E >= X / 2];
      const hit = t.some(Boolean);
      cust.base = x.base;
      cust.up = hit && x.F > 0.5 ? 1 : 0;
      cust.watch = hit && x.F <= 0.5 ? "↑" + t.map((v, i) => (v ? "T" + (i + 1) : "")).filter(Boolean).join(" ") : "";
      cust.ceoRule = true;
    }
  }
  for (const x of d.customers) applyRisk(x, d.asOf || new Date());

  // Contracts: cảnh báo hợp đồng và credit term
  const CT = sheets.Contracts;
  const ci = findRow(CT, (r) => r.includes("Alert"));
  if (ci >= 0) {
    const ch = header(CT, ci);
    const cc = (n, f) => colOf(ch, n, f);
    for (let i = ci + 1; i < CT.length; i++) {
      const r = CT[i];
      if (!Array.isArray(r) || typeof r[0] !== "number") continue;
      const exp = r[cc("Contract expiry", 8)];
      const a = { type: str(r[cc("Alert", 1)]), code: str(r[cc("Code", 2)]), name: str(r[cc("Customer's Name", 3)]),
        salesman: str(r[cc("Salesman", 4)]), balance: num(r[cc("Balance", 5)]), contract: str(r[cc("Contract No.", 6)]),
        term: str(r[cc("Credit Term", 7)]), expiry: toDate(exp) || null, expiryText: toDate(exp) ? "" : str(exp),
        daysLeft: typeof r[cc("Days left", 9)] === "number" ? r[cc("Days left", 9)] : null, note: str(r[cc("Note", 10)]) };
      a.level = a.type.startsWith("Hợp đồng đã hết hạn") ? "red"
        : /≤30|Chưa có credit|Chưa có trong (Client Master|file credit term)|vừa đổi/.test(a.type) ? "amber" : "";
      d.contracts.push(a);
      customer(a.code)?.alerts.push(a);
    }
  }

  // Invoices: hoá đơn còn nợ của từng khách
  const V = sheets.Invoices;
  const vi = findRow(V, (r) => r.includes("Invoice No."));
  if (vi >= 0) {
    const vh = header(V, vi);
    const vc = (n, f) => colOf(vh, n, f);
    for (let i = vi + 1; i < V.length; i++) {
      const r = V[i];
      if (!Array.isArray(r) || typeof r[0] !== "number") continue;
      const x = customer(r[vc("Code", 1)]);
      if (!x) continue;
      x.invoices.push({ code: x.code, no: str(r[vc("Invoice No.", 3)]), date: toDate(r[vc("Invoice Date", 4)]),
        due: toDate(r[vc("Due Date", 6)]), days: num(r[vc("Days Overdue", 7)]), bucket: str(r[vc("Bucket", 8)]),
        amount: num(r[vc("Amount", 9)]), note: str(r[vc("Note", 11)]) });
    }
  }
  for (const x of d.customers) {
    if (x.maxDays == null && x.invoices.length) x.maxDays = Math.max(...x.invoices.map((v) => v.days));
  }

  // Payable (FIN 09/10: No · Code · Vendor's Name · Current · Total) và Cash Flow (A: khách trả, B: đã trả vendor)
  const P = sheets.Payable;
  const pi = findRow(P, (r) => r.includes("Vendor's Name"));
  if (pi >= 0) {
    const ph = header(P, pi);
    for (let i = pi + 1; i < P.length; i++) {
      const r = P[i];
      if (!Array.isArray(r) || typeof r[0] !== "number") continue;
      d.vendors.push({ code: str(r[1]), name: str(r[2]), balance: num(r[colOf(ph, "Total", 4)]), paid: 0 });
    }
  }
  const C = sheets["Cash Flow"];
  const bi = findRow(C, (r) => r.includes("Vendor's Name") && r.includes("Paid this week"));
  if (bi >= 0) {
    const byVendor = new Map(d.vendors.map((v) => [v.code, v]));
    for (let i = bi + 1; i < C.length; i++) {
      const r = C[i];
      if (!Array.isArray(r) || typeof r[0] !== "number") break;
      const v = byVendor.get(str(r[1]));
      if (v) v.paid = num(r[3]);
      else d.vendors.push({ code: str(r[1]), name: str(r[2]), balance: num(r[4]), paid: num(r[3]) });
    }
  }
  const pa = findRow(C, (r) => r.includes("Customer's Name") && r.includes("Bank"));
  if (pa >= 0) {
    for (let i = pa + 1; i < C.length; i++) {
      const r = C[i];
      if (!Array.isArray(r) || typeof r[0] !== "number") break;
      d.payers.push({ code: str(r[1]), name: str(r[2]), bank: num(r[3]), cash: num(r[4]), offset: num(r[5]), fx: num(r[6]),
        other: num(r[7]), total: num(r[8]) });
    }
  }
  return d;
}

/** S7 lỡ hẹn (user 13/10): ngày hẹn trả muộn nhất ghi trong lý do — cùng luật tindung.ngay_hen. */
export function promiseDate(text, asOf) {
  let t = String(text || "").toLowerCase();
  if (!t.trim() || t.startsWith(AUTO.toLowerCase())) return null;
  const found = [];
  const add = (dd, mm, yy, endOfMonth) => {
    dd = +dd; mm = +mm;
    if (mm < 1 || mm > 12) return;
    let year = yy ? +yy + (+yy < 100 ? 2000 : 0) : asOf.getFullYear();
    if (!yy && new Date(year, mm - 1, 1) - asOf > 183 * DAY) year--;
    else if (!yy && asOf - new Date(year, mm - 1, 28) > 183 * DAY) year++;
    const x = new Date(year, mm - 1, endOfMonth ? new Date(year, mm, 0).getDate() : dd);
    if (x.getMonth() === mm - 1) found.push(x);
  };
  const R1 = /ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})(?:\s*(?:năm|\/)\s*(\d{4}))?/g;
  const R2 = /(?<![\d.,/])(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d{2}))?(?![.,]?\d)/g;
  const R3 = /(đầu|giữa|cuối)?\s*(?:tháng|(?<![\p{L}\d])t)\s*(\d{1,2})(?:\s*(?:năm|\/)\s*(\d{4}))?(?!\d)/gu;
  for (const m of t.matchAll(R1)) add(m[1], m[2], m[3]);
  t = t.replace(R1, " ");
  for (const m of t.matchAll(R2)) add(m[1], m[2], m[3]);
  t = t.replace(R2, " ");
  for (const m of t.matchAll(R3)) {
    const mark = { "đầu": 10, "giữa": 20 }[m[1] || ""];
    add(mark || 1, m[2], m[3], !mark);
  }
  return found.length ? new Date(Math.max(...found)) : null;
}

/** Nhóm rủi ro, dấu hiệu S1–S7, xu hướng, việc cần làm, mức màu: cùng luật dashboard cũ (tierOf). */
export function applyRisk(c, asOf) {
  const reason = c.reason.startsWith(AUTO) ? "" : c.reason;
  // WR-11 PA1: Sales chưa ghi lý do tuần này thì xét pháp lý, cấn trừ, ngày hẹn theo lý do tuần trước
  const effective = reason ? reason : c.reasonLastWeek.startsWith(AUTO) ? "" : c.reasonLastWeek;
  const low = effective.toLowerCase();
  c.promise = promiseDate(effective, asOf) || c.promiseFile || null;
  const J = c.total, Q = c.overdue, U = c.lwTotal || 0, Vw = c.lwOverdue || 0, W = c.lw61 || 0;
  c.signals = [
    +(U > 0 && J - U > 0.5 && Q - Vw >= -0.5), +(Q > 0.5 && Math.abs(Q - Vw) < 1),
    +(c.b[3] + c.b[4] + c.b[5] - W > 0.5), +(!reason), +(!c.term),
    +(J > 0.5 && Math.abs(Q - J) < 1),
    +(!!c.promise && c.promise < asOf && Q > 0.5 && Q - Vw >= -0.5),
  ];
  const s = c.signals, hits = s[0] + s[1] + s[2] + s[6];
  if (Q < 0.5) c.tier = "N0";
  else if (KW_X.some((k) => low.includes(k))) c.tier = "X";
  else if (KW_N4.some((k) => low.includes(k))) c.tier = "N4";
  else if (c.b[5] > 0.5 || hits >= 2) c.tier = "N3";
  else if (hits >= 1) c.tier = "N2";
  else c.tier = "N1";
  c.ceo = Q >= 100e6 && !reason;
  c.trend = [];
  const add = (key, params = {}) => c.trend.push({ key, ...params });
  if (Q < 0.5) add("notDue");
  if (U < 0.5) add("newCustomer");
  if (s[0]) add("newNotReduced");
  if (s[1]) add("stuck");
  if (s[6]) add("brokenPromise", { date: c.promise });
  if (U > 0.5 && Q > 0.5 && Q < Vw - 0.5) add("collected", { amount: Math.round(Vw - Q) });
  if (s[2]) add("aging");
  if (s[5]) add("allOverdue");
  if (c.b[5] > 0.5) add("over120", { amount: Math.round(c.b[5]) });
  if (s[4]) add("noTerm");
  if (s[3]) add("noReason");
  c.action = c.tier === "N4" ? "N4" : c.tier === "N3" ? (c.b[5] > 0.5 ? "N3_120" : "N3") : "";
  c.reasonShown = reason || (c.reasonLastWeek && !c.reasonLastWeek.startsWith(AUTO) ? c.reasonLastWeek : "");
  c.reasonFromLastWeek = !reason && !!c.reasonShown;
  // WR-15: 5 mức màu Head FIN — cùng luật wr/danhgia.muc_cuoi5
  const overdue = Q > 0.5;
  const base = c.base != null ? c.base : c.b[4] + c.b[5] > 0.5 ? 4 : c.b[3] > 0.5 ? 3 : c.b[2] > 0.5 ? 2 : c.b[1] > 0.5 ? 1 : 0;
  const said = (reason || c.reasonLastWeek || "").toLowerCase();
  // WR-17: luật CEO không còn nâng thẳng Đỏ (file cũ vẫn theo luật cũ)
  const jump = !c.ceoRule && (c.sales3[0] === "Có" || (overdue && c.sales3[2] === "Có") || KW_RED.some((k) => said.includes(k)));
  let level = jump ? Math.max(base, 3) : base + (c.up || 0);
  if (overdue && c.sales3[1] === "Không") level = Math.max(level, 2);
  c.level = Math.min(4, level);
  c.watchShown = c.level === 0 ? c.watch || "" : "";   // WR-15b: "Trắng ↑T3"
  return c;
}

/** Khách cần Sales ghi lý do: cùng định nghĩa tab Lý do (quá hạn, ô lý do tuần này trống). */
export const needsReason = (c) => c.overdue > 0.5 && !c.reason.trim();

/** Khách có tên một trong các Sales (tên trên báo cáo), cùng cách lọc tab Lý do. */
export function customersFor(model, names) {
  const want = new Set(names.map(normName));
  return model.customers.filter((c) => c.salesmen.some((n) => want.has(n)));
}

export function totals(list) {
  return {
    customers: list.length, total: sum(list, (c) => c.total), overdue: sum(list, (c) => c.overdue),
    b: BUCKETS.map((_, i) => sum(list, (c) => c.b[i])), needReason: list.filter(needsReason).length,
    lastTotal: sum(list, (c) => c.lwTotal || 0), lastOverdue: sum(list, (c) => c.lwOverdue || 0),
    bad: sum(list.filter((c) => c.tier === "N3" || c.tier === "N4"), (c) => c.overdue),
  };
}

/** Hoá đơn có hạn trong `days` ngày sau ngày chốt, hạn gần nhất trước. */
export function dueSoon(model, list, days = 14) {
  if (!model.asOf) return [];
  const from = model.asOf.getTime(), to = from + days * DAY;
  return list.flatMap((c) => c.invoices.map((v) => ({ ...v, customer: c })))
    .filter((v) => v.due && v.due.getTime() > from && v.due.getTime() <= to && v.amount > 0.5)
    .sort((a, b) => a.due - b.due || b.amount - a.amount);
}

/** Khách nợ lâu nhất: số ngày quá hạn lớn nhất giảm dần, cùng số ngày thì quá hạn nhiều hơn trước. */
export function longestOverdue(list, n = 10) {
  return list.filter((c) => c.overdue > 0.5)
    .sort((a, b) => (b.maxDays ?? b.oldest * 30) - (a.maxDays ?? a.oldest * 30) || b.overdue - a.overdue)
    .slice(0, n);
}

/** Phần của một Sales trong một khách: các job họ phụ trách; khách không có job tính cho Sales đầu tiên của khách. */
export function portion(c, salesman) {
  if (!c.jobs.length) return c.owner === salesman ? { amount: c.total, b: [...c.b], jobs: [] } : null;
  const jobs = c.jobs.filter((k) => (k.salesman ? splitSalesmen(k.salesman)[0] : c.owner) === salesman);
  if (!jobs.length) return null;
  return { amount: sum(jobs, (k) => k.amount), b: BUCKETS.map((_, i) => sum(jobs, (k) => k.b[i])), jobs };
}

/** Bảng theo Sales (tính theo job), "" là chưa có Sales. Xếp theo số phụ trách giảm dần. */
export function salesStats(list) {
  const m = new Map();
  for (const c of list) {
    const names = c.jobs.length ? [...new Set(c.jobs.map((k) => (k.salesman ? splitSalesmen(k.salesman)[0] : c.owner)))] : [c.owner];
    for (const s of names) {
      const p = portion(c, s) || { amount: c.total, b: [...c.b], jobs: [] };
      if (!m.has(s)) m.set(s, { salesman: s, amount: 0, b: BUCKETS.map(() => 0), customers: [], jobs: 0, bad: 0, needReason: 0 });
      const o = m.get(s);
      o.amount += p.amount;
      p.b.forEach((v, i) => { o.b[i] += v; });
      o.customers.push({ customer: c, amount: p.amount });
      o.jobs += p.jobs.filter((k) => k.job).length;
      if (c.tier === "N3" || c.tier === "N4") o.bad += sum(p.b.slice(1), (v) => v);
      if (needsReason(c)) o.needReason += 1;
    }
  }
  for (const o of m.values()) o.overdue = sum(o.b.slice(1), (v) => v);
  return [...m.values()].sort((a, b) => b.amount - a.amount);
}

// ---------- Credit Dashboard đầy đủ (FD-08) ----------

/** Bộ lọc chung của Credit Dashboard: q (tìm tên, mã, job), sales ("-" là khách chưa có Sales), tier, bucket (chỉ số tuổi nợ, "" là mọi tuổi). */
export function filterCustomers(list, f = {}) {
  const q = fold(String(f.q || "").trim());
  return list.filter((c) => (!f.sales || (f.sales === "-" ? !c.salesmen.length : c.salesmen.includes(f.sales)))
    && (!f.tier || c.tier === f.tier) && (f.bucket === undefined || f.bucket === "" || c.b[+f.bucket] > 0.5)
    && (!q || fold([c.name, c.code, c.job, ...c.jobs.map((j) => j.job)].join(" ")).includes(q)));
}

export const isFiltering = (f = {}) => !!(f.q || f.sales || f.tier || (f.bucket !== undefined && f.bucket !== ""));

/**
 * Trang riêng một Sales: chỉ phần job của Sales đó (cùng cách tính bảng Sales).
 * Trả về số phụ trách, quá hạn, nợ xấu (phần quá hạn ở khách N3/N4), tuổi nợ, từng khách (phần của Sales), job, khách nợ xấu.
 */
export function salesDetail(list, salesman) {
  const customers = [];
  for (const c of list) {
    const p = portion(c, salesman);
    if (p) customers.push({ customer: c, amount: p.amount, b: p.b, overdue: sum(p.b.slice(1), (v) => v), jobs: p.jobs });
  }
  customers.sort((a, b) => b.amount - a.amount);
  const b = BUCKETS.map((_, i) => sum(customers, (x) => x.b[i]));
  const bad = customers.filter((x) => x.customer.tier === "N3" || x.customer.tier === "N4");
  const jobs = customers.flatMap((x) => x.jobs.filter((k) => k.job || k.label).map((job) => ({ customer: x.customer, job })))
    .sort((a, b) => b.job.amount - a.job.amount);
  return {
    salesman, customers, b, jobs, amount: sum(customers, (x) => x.amount), overdue: sum(b.slice(1), (v) => v),
    bad: sum(bad, (x) => x.overdue), badCustomers: bad.map((x) => x.customer).sort((a, b) => b.overdue - a.overdue),
    jobCount: customers.reduce((s, x) => s + x.jobs.filter((k) => k.job).length, 0),
  };
}

/** Ai đang phụ trách một khách: số tiền theo Sales của từng job; khách chưa có job tính hết cho Sales đầu tiên. */
export function handlers(c) {
  if (!c.jobs.length) return [{ salesman: c.owner, amount: c.total }];
  const m = new Map();
  for (const k of c.jobs) {
    const s = k.salesman ? splitSalesmen(k.salesman)[0] : c.owner;
    m.set(s, (m.get(s) || 0) + k.amount);
  }
  return [...m].map(([salesman, amount]) => ({ salesman, amount })).sort((a, b) => b.amount - a.amount);
}

/** Nợ vendor tập trung ở đâu: n vendor lớn nhất và phần còn lại (số vendor, số tiền). */
export function vendorShare(vendors, n = 7) {
  const V = vendors.filter((v) => v.balance > 0.5).sort((a, b) => b.balance - a.balance);
  const rest = V.slice(n);
  return { total: sum(V, (v) => v.balance), count: V.length, top: V.slice(0, n), rest: sum(rest, (v) => v.balance), restCount: rest.length };
}

