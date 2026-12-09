// Các sheet giả còn lại của báo cáo tuần cho trang thử (Summary, AR Risk, Invoices, Contracts, Payable, Cash Flow),
// dựng từ bảng Receivables giả để hai dashboard có đủ số. Tự bịa, không phải số liệu thật.
import { HEADER } from "./fixtures.mjs";

const at = (k) => HEADER.indexOf(k);
const B = ["Current", "1 - 30", "31 - 60", "61 - 90", "91 - 120", "120+"];
const serial = (y, m, d) => (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5;
const AS_OF = [2026, 12, 6];
const asOfSerial = serial(...AS_OF);

/**
 * rows: bảng Receivables giả (dòng tiêu đề + khách + job con). stamp: dòng "At … · Period …" của Summary (đổi để giả một tuần khác).
 * Trả về {tên sheet: mảng giá trị}.
 */
export function demoSheets(rows, stamp = "At 06 Dec 2026 · Period 30/11/2026 - 06/12/2026") {
  const cust = rows.filter((r) => typeof r[at("No.")] === "number" && r[at("Code")]);
  const total = cust.reduce((s, r) => s + r[at("Total")], 0);
  const bucket = (k) => cust.reduce((s, r) => s + (typeof r[at(B[k])] === "number" ? r[at(B[k])] : 0), 0);
  const overdue = [1, 2, 3, 4, 5].reduce((s, k) => s + bucket(k), 0);
  const bad = bucket(4) + bucket(5);
  const collected = Math.round(total * 0.06);
  const paid = Math.round(total * 0.045);
  const weeks = Array.from({ length: 8 }, (_, i) => 42 + i);
  const history = weeks.map((w, i) => {
    const f = 0.86 + i * 0.02 + (i % 3 === 1 ? 0.015 : 0);
    return ["2026-W" + w, serial(2026, 10, 18) + i * 7, Math.round(total * f), Math.round(overdue * (0.8 + i * 0.03)),
      Math.round(collected * (0.7 + (i % 4) * 0.15)), Math.round(bad * (0.7 + i * 0.04))];
  });
  const last = history.at(-2);
  const kv = (label, lastV, nowV, key) => [label, lastV, nowV, "", "", key];
  const Summary = [
    ["CÔNG TY GIẢ"], ["Credit summary"], [stamp], [],
    kv("Total receivables", last[2], total, "tong_phai_thu"), kv("Overdue", last[3], overdue, "qua_han"),
    kv("Bad debt (N3 + N4)", last[5], bad, "no_xau"), kv("Bad-debt customers", 6, 8, "so_khach_no_xau"), kv("CEO to review", 3, 4, "ceo_can_xem"),
    kv("Collected this week", last[4], collected, "da_thu"), kv("Bank", 0, Math.round(collected * 0.82), "thu_ngan_hang"),
    kv("Cash", 0, Math.round(collected * 0.05), "thu_tien_mat"), kv("Offset", 0, Math.round(collected * 0.1), "thu_can_tru"),
    kv("FX & fees", 0, Math.round(collected * 0.03), "thu_ty_gia_phi"), kv("Total payables", Math.round(total * 0.52), Math.round(total * 0.55), "tong_phai_tra"),
    kv("Paid to vendors", Math.round(paid * 0.9), paid, "da_tra_vendor"), kv("New vendor bills", 0, Math.round(paid * 1.2), "no_vendor_moi"),
    kv("Net cash", Math.round(last[4] - paid * 0.9), collected - paid, "dong_tien_rong"), kv("Vendors", 11, 12, "so_vendor"),
    kv("Customers", cust.length - 2, cust.length, "so_khach"), [],
    ["Week", "Period end", "Total AR", "Overdue", "Collected", "Bad debt"], ...history,
  ];

  const risk = [["Risk"], ["No.", "Code", "Customer's Name", "Risk Tier", "Last week total", "Last week overdue", "Last week 61+", "Jobs by Salesman",
    "Promise date", "Max days overdue", "Opening (Misa)", "Increase", "Decrease"]];
  const inv = [["Invoices"], ["No.", "Code", "Customer's Name", "Invoice No.", "Invoice Date", "Term", "Due Date", "Days Overdue", "Bucket", "Amount", "Salesman", "Note"]];
  let n = 0;
  cust.forEach((r, i) => {
    const code = r[at("Code")], name = r[at("Customer's Name")], od = B.slice(1).reduce((s, k) => s + (r[at(k)] || 0), 0);
    const oldest = B.reduce((m, k, j) => ((r[at(k)] || 0) > 0.5 ? j : m), 0);
    const days = oldest ? [0, 12, 44, 75, 104, 150][oldest] + (i % 9) : 0;
    risk.push([i + 1, code, name, "", Math.round(r[at("Total")] * (i % 4 === 0 ? 1.08 : 0.95)), Math.round(od * (i % 5 === 0 ? 1 : 0.9)), 0, "", "",
      oldest ? days : "", 0, 0, 0]);
    B.forEach((k, j) => {
      const v = r[at(k)];
      if (!(v > 0.5)) return;
      const due = j === 0 ? asOfSerial + 3 + (i * 5) % 26 : asOfSerial - [0, 12, 44, 75, 104, 150][j] - (i % 9);
      inv.push([++n, code, name, "HD" + String(1000 + n), due - 30, "30 days", due, j ? asOfSerial - due : 0, k, v, r[at("Salesman")], ""]);
    });
  });

  const contracts = [["Contracts"], ["No.", "Alert", "Code", "Customer's Name", "Salesman", "Balance", "Contract No.", "Credit Term", "Contract expiry", "Days left", "Note"]];
  cust.slice(2, 6).forEach((r, i) => {
    const type = ["Hợp đồng đã hết hạn", "Hợp đồng hết hạn ≤30 ngày", "Chưa có credit term", "Credit term vừa đổi"][i];
    contracts.push([i + 1, type, r[at("Code")], r[at("Customer's Name")], r[at("Salesman")], r[at("Total")], "HĐ-" + (20 + i),
      i === 2 ? "" : "30 days", i === 2 ? "Không có" : asOfSerial + [-12, 18, 0, 120][i], i === 2 ? "" : [-12, 18, 0, 120][i], i === 3 ? "Đổi 45 → 30 ngày" : ""]);
  });

  const vendors = Array.from({ length: 12 }, (_, i) => ({ code: "V" + String(i + 1).padStart(3, "0"), name: "Nhà cung cấp mẫu " + String(i + 1).padStart(2, "0"),
    balance: Math.round(total * 0.55 * [0.2, 0.15, 0.12, 0.1, 0.09, 0.08, 0.07, 0.06, 0.05, 0.04, 0.03, 0.01][i]), paid: i < 5 ? Math.round(paid * [0.35, 0.25, 0.2, 0.12, 0.08][i]) : 0 }));
  const Payable = [["Payables"], ["No.", "Code", "Vendor's Name", "Current", "Total"], ...vendors.map((v, i) => [i + 1, v.code, v.name, v.balance, v.balance])];
  const payers = cust.filter((_, i) => i % 6 === 1).slice(0, 8);
  const Cash = [["Cash flow"], ["A. Customers paid"], ["No.", "Code", "Customer's Name", "Bank", "Cash", "Offset", "FX & fees", "Other", "Total"],
    ...payers.map((r, i) => { const bank = Math.round(collected * 0.82 * [0.3, 0.2, 0.15, 0.1, 0.09, 0.07, 0.05, 0.04][i]); return [i + 1, r[at("Code")], r[at("Customer's Name")], bank, 0, 0, 0, 0, bank]; }),
    [], ["B. Paid to vendors"], ["No.", "Code", "Vendor's Name", "Paid this week", "Balance"],
    ...vendors.filter((v) => v.paid).map((v, i) => [i + 1, v.code, v.name, v.paid, v.balance])];

  return { Summary, "AR Risk": risk, Invoices: inv, Contracts: contracts, Payable, "Cash Flow": Cash };
}
