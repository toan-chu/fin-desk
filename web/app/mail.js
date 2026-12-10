// Thư Outlook gửi từ hộp thư người bấm (FD-05). Không gọi mạng: chỉ soạn tiêu đề và HTML để thử được bằng Node.
// HTML dùng kiểu viết thẳng trong thẻ (Outlook bỏ <style>), màu Control Tower, chữ theo ngôn ngữ người bấm đang chọn.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const vnd = (v, lang) => Math.round(v || 0).toLocaleString(lang === "vi" ? "vi-VN" : "en-US");
const TOP = 10;

const W = {
  vi: {
    salesSubject: "Công nợ tuần {week}: {n} khách cần lý do trễ hạn", salesSubjectDone: "Công nợ tuần {week} của bạn",
    hi: "Chào {name},", intro: "Công nợ tuần <b>{week}</b>{range} đã có trên fin-desk.",
    stats: "Bạn đang theo <b>{customers}</b> khách, <b>{overdueCustomers}</b> khách có nợ quá hạn, tổng quá hạn <b>{overdue} đ</b>.",
    need: "<b>{n}</b> khách quá hạn chưa có lý do tuần này{more}:", more: " (10 khách quá hạn nhiều nhất)", none: "Các khách quá hạn đều đã có lý do. Cảm ơn bạn.",
    cols: ["Khách hàng", "Mã", "Quá hạn (đ)"], cta: "Mở fin-desk để ghi lý do", sign: "Gửi từ fin-desk bởi {by}.",
    leadSubject: "Credit Dashboard tuần {week}", leadIntro: "Số chính của công nợ tuần <b>{week}</b>{range}.",
    kpi: ["Tổng phải thu", "Quá hạn", "Nợ xấu (N3 + N4)", "Thu được tuần này"], last: "Tuần trước", now: "Tuần này",
    top: "5 khách quá hạn nhiều nhất", leadCta: "Mở Credit Dashboard trên fin-desk",
    testTag: "[Thử]", testNote: "<b>Bản thử.</b> Bản thật gửi tới <b>{to}</b>{cc}.", testCc: ", CC {cc}",
  },
  en: {
    salesSubject: "Receivables {week}: {n} customer(s) need a late-payment reason", salesSubjectDone: "Your receivables for {week}",
    hi: "Hello {name},", intro: "The weekly receivables report <b>{week}</b>{range} is ready on fin-desk.",
    stats: "You look after <b>{customers}</b> customer(s), <b>{overdueCustomers}</b> with overdue debt, overdue total <b>{overdue} VND</b>.",
    need: "<b>{n}</b> overdue customer(s) have no reason this week{more}:", more: " (the 10 largest)", none: "Every overdue customer has a reason. Thank you.",
    cols: ["Customer", "Code", "Overdue (VND)"], cta: "Open fin-desk to enter reasons", sign: "Sent from fin-desk by {by}.",
    leadSubject: "Credit dashboard {week}", leadIntro: "Key receivables figures for <b>{week}</b>{range}.",
    kpi: ["Total receivables", "Overdue", "Bad debt (N3 + N4)", "Collected this week"], last: "Last week", now: "This week",
    top: "5 largest overdue customers", leadCta: "Open the credit dashboard on fin-desk",
    testTag: "[Test]", testNote: "<b>Test copy.</b> The real one goes to <b>{to}</b>{cc}.", testCc: ", CC {cc}",
  },
};
const fill = (s, p) => s.replace(/\{(\w+)\}/g, (_, k) => p[k] ?? "");
const period = (range) => (range ? " (" + esc(range) + ")" : "");
const wrap = (inner) => '<div style="font-family:Montserrat,Segoe UI,Arial,sans-serif;font-size:14px;line-height:1.5;color:#1d1430">'
  + '<div style="font-family:Quicksand,Segoe UI,Arial,sans-serif;font-weight:700;font-size:18px;color:#4d148c">TRUST<span style="color:#ed7d31">ANA</span> · Fin Desk</div>'
  + inner + "</div>";
const button = (url, label) => '<p style="margin:18px 0"><a href="' + esc(url) + '" style="display:inline-block;padding:10px 18px;border-radius:999px;'
  + 'background:#ed7d31;color:#1d1430;font-weight:700;text-decoration:none">' + esc(label) + "</a></p>";
const th = 'style="text-align:left;padding:6px 8px;border-bottom:2px solid #d8cdea;color:#5d5470;font-size:12px"';
const td = 'style="padding:6px 8px;border-bottom:1px solid #e8e1f2"';
const tdNum = 'style="padding:6px 8px;border-bottom:1px solid #e8e1f2;text-align:right;white-space:nowrap"';

/**
 * Thư cho một Sales. rows: khách của Sales đó (code, name, overdue, reason).
 * Trả về {subject, html}.
 */
export function salesMail(lang, { week, range, name, rows, url, by }) {
  const w = W[lang] || W.vi;
  const overdueRows = rows.filter((r) => r.overdue > 0.5);
  const need = overdueRows.filter((r) => !String(r.reason ?? "").trim()).sort((a, b) => b.overdue - a.overdue);
  const list = need.slice(0, TOP);
  const table = list.length ? '<table style="border-collapse:collapse;margin:8px 0"><tr><th ' + th + ">" + w.cols[0] + "</th><th " + th + ">" + w.cols[1]
    + '</th><th style="text-align:right;padding:6px 8px;border-bottom:2px solid #d8cdea;color:#5d5470;font-size:12px">' + w.cols[2] + "</th></tr>"
    + list.map((r) => "<tr><td " + td + ">" + esc(r.name) + "</td><td " + td + ">" + esc(r.code) + "</td><td " + tdNum + ">" + vnd(r.overdue, lang) + "</td></tr>").join("")
    + "</table>" : "";
  const html = wrap("<p>" + fill(w.hi, { name: esc(name) }) + "</p><p>" + fill(w.intro, { week: esc(week), range: period(range) }) + "</p><p>"
    + fill(w.stats, { customers: rows.length, overdueCustomers: overdueRows.length, overdue: vnd(overdueRows.reduce((s, r) => s + r.overdue, 0), lang) }) + "</p>"
    + (need.length ? "<p>" + fill(w.need, { n: need.length, more: need.length > TOP ? w.more : "" }) + "</p>" + table : "<p>" + w.none + "</p>")
    + button(url, w.cta) + '<p style="color:#5d5470;font-size:12px">' + fill(w.sign, { by: esc(by) }) + "</p>");
  return { subject: fill(need.length ? w.salesSubject : w.salesSubjectDone, { week, n: need.length }), html };
}

/**
 * Thư tổng hợp cho người nhận thư tổng hợp. now / last: số chính của sheet Summary (khoá máy đọc);
 * top: khách quá hạn nhiều nhất (name, overdue).
 */
export function leadersMail(lang, { week, range, now, last, top, url, by }) {
  const w = W[lang] || W.vi;
  const keys = ["tong_phai_thu", "qua_han", "no_xau", "da_thu"];
  const cell = (v) => (typeof v === "number" ? vnd(v, lang) : "—");
  const kpi = '<table style="border-collapse:collapse;margin:8px 0"><tr><th ' + th + "></th><th " + th + ">" + w.last + "</th><th " + th + ">" + w.now + "</th></tr>"
    + keys.map((k, i) => "<tr><td " + td + ">" + w.kpi[i] + "</td><td " + tdNum + ">" + cell(last[k]) + '</td><td style="padding:6px 8px;border-bottom:1px solid #e8e1f2;'
      + 'text-align:right;white-space:nowrap;font-weight:700">' + cell(now[k]) + "</td></tr>").join("") + "</table>";
  const list = top.slice(0, 5);
  const tops = list.length ? "<p><b>" + w.top + '</b></p><table style="border-collapse:collapse;margin:8px 0">'
    + list.map((r) => "<tr><td " + td + ">" + esc(r.name) + "</td><td " + tdNum + ">" + vnd(r.overdue, lang) + "</td></tr>").join("") + "</table>" : "";
  return {
    subject: fill(w.leadSubject, { week }),
    html: wrap("<p>" + fill(w.leadIntro, { week: esc(week), range: period(range) }) + "</p>" + kpi + tops + button(url, w.leadCta)
      + '<p style="color:#5d5470;font-size:12px">' + fill(w.sign, { by: esc(by) }) + "</p>"),
  };
}

/** Gửi thử (FD-11): tiêu đề có nhãn thử để người thử không lẫn với thư thật. */
export const testSubject = (lang, subject) => (W[lang] || W.vi).testTag + " " + subject;

/**
 * Gửi thử (FD-11): dòng đầu thư và tin Teams nói đây là bản thử và bản thật gửi tới ai.
 * to, cc: danh sách {name, upn}; cc rỗng hoặc null thì không ghi CC (tin Teams không có CC).
 */
export function testNote(lang, to, cc) {
  const w = W[lang] || W.vi;
  const names = (list) => list.map((p) => esc(p.name || p.upn)).join(", ");
  return '<p style="margin:0 0 12px;padding:8px 12px;border:1px dashed #ed7d31;border-radius:8px;background:#fff6ee;color:#1d1430">'
    + fill(w.testNote, { to: names(to) || "—", cc: cc?.length ? fill(w.testCc, { cc: names(cc) }) : "" }) + "</p>";
}
