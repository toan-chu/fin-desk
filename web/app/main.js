// Giao diện tạm của fin-desk: tab Chạy tuần (FD-02) và tab Lý do Sales (FD-03). Giao diện thật lấy từ mockup ở phiếu sau.
// Người thấy hết (đọc được master/) có cả hai tab; Sales chỉ có tab Lý do Sales.
// Chữ của nền tảng có hai bản vi/en; tên file và nhật ký động cơ là nội dung, giữ nguyên.
import { initAuth, login, logout, getToken, currentAccount } from "./auth.js";
import { DebtorDesk } from "./debtor.js";
import { createGraph } from "./graph.js";
import { SalesDesk } from "./sales.js";
import { createReasonsView } from "./reasons-view.js";

const T = {
  vi: {
    title: "Công nợ tuần", lang: "English", tabRun: "Chạy tuần", tabReasons: "Lý do Sales", signin: "Đăng nhập bằng Microsoft", signout: "Đăng xuất",
    signinHint: "Đăng nhập bằng tài khoản Microsoft của công ty để chạy báo cáo công nợ tuần.",
    folder: "Thư mục debtor/ trên SharePoint", open: "Mở trên SharePoint", refresh: "Tải lại", empty: "Gốc debtor/ đang trống.",
    name: "Tên file", size: "Dung lượng", modified: "Sửa lúc",
    runTitle: "Chạy", run: "Chạy tuần mới", rerun: "Chạy lại tuần", noWeek: "Chưa có tuần nào trong raw/",
    runHint: "Thả đủ 6 file của một tuần vào gốc debtor/ rồi bấm Chạy tuần mới. Báo cáo ra ở gốc debtor/, 6 file gốc tự dời vào raw/<tuần>/.",
    rerunHint: "Chạy lại một tuần từ raw/<tuần>/: báo cáo của tuần đó được ghi đè, lý do đã ghi được giữ.",
    progress: "Tiến trình", result: "Kết quả", log: "Nhật ký động cơ", busy: "Đang chạy, đừng đóng tab…",
    steps: { read: "Đọc SharePoint", python: "Tải Python", run: "Tính công nợ", write: "Ghi lên SharePoint", move: "Dời file gốc vào raw/" },
    ok: "Đã chạy {week}. Báo cáo: {report}.", moved: "Đã dời {n} file vào raw/{week}/.", openReport: "Mở báo cáo",
    emptyRun: "Gốc debtor/ không có file mới. Thả 6 file của tuần vào rồi bấm Chạy, hoặc chọn một tuần để chạy lại.",
    missing: "Chưa chạy, không file nào bị dời. Thiếu: {list}.", notRun: "Chưa chạy, không file nào bị dời.",
    failed: "Lỗi, chưa ghi gì lên SharePoint.", failedLate: "Lỗi giữa lúc ghi lên SharePoint. Bấm Tải lại để xem hiện trạng rồi chạy lại.",
    kinds: { "tong-hop": "Tổng hợp công nợ phải thu", "chi-tiet": "Chi tiết công nợ phải thu", "phai-tra": "Tổng hợp công nợ phải trả",
      sms: "AR-AP của SMS", "ban-hang": "Bán hàng", "so-chi-tiet": "Sổ chi tiết tài khoản" },
    codes: {
      duplicate: "Có {n} file {kind}: {files}. Mỗi lần chỉ để một tuần, mỗi loại một file.",
      detail_short: "File Chi tiết công nợ phải thu chỉ tới {detail_end}, trước ngày cuối kỳ {period_end}. Xuất lại tới ít nhất ngày đó.",
      payable_period: "File Tổng hợp công nợ phải trả tới {payable_end}, khác ngày cuối kỳ {period_end}. Hai file phải cùng kỳ.",
      bad_week: "Tuần {week} không đúng dạng yyyy-Www.", no_raw_week: "Không có thư mục {folder} để chạy lại.",
      week_mismatch: "File trong {folder} là của tuần {found}, không phải {week}.",
      master_clash: "Hai thư mục cùng có file {file}: {folders}. Đổi tên hoặc bỏ một file.",
      engine: "Động cơ báo lỗi: {detail}", skipped: "Bỏ qua (không phải file của tuần): {file}",
      workspace_missing: "Không thấy thư mục {path} trên SharePoint, hoặc tài khoản này không có quyền vào.",
      folder_missing: "Không thấy thư mục {path} trong debtor/.", other: "{detail}",
      report_missing: "Không mở được báo cáo tuần (ID {id}): file đã bị xoá hoặc tài khoản này không có quyền.",
      receivables_header: "Báo cáo tuần không có sheet Receivables đúng mẫu (thiếu cột Reason for late payment).",
      consent_missing: "App fin-desk chưa được cấp quyền {scopes}. IT cần thêm quyền đó cho app và bấm Grant admin consent.",
    },
  },
  en: {
    title: "Weekly receivables", lang: "Tiếng Việt", tabRun: "Run week", tabReasons: "Sales reasons", signin: "Sign in with Microsoft", signout: "Sign out",
    signinHint: "Sign in with your company Microsoft account to run the weekly receivables report.",
    folder: "debtor/ folder on SharePoint", open: "Open in SharePoint", refresh: "Refresh", empty: "The debtor/ folder is empty.",
    name: "File name", size: "Size", modified: "Modified",
    runTitle: "Run", run: "Run new week", rerun: "Re-run week", noWeek: "No weeks in raw/ yet",
    runHint: "Drop the week's 6 files into debtor/ and press Run new week. The report lands in debtor/; the 6 source files move to raw/<week>/.",
    rerunHint: "Re-run a week from raw/<week>/: that week's report is overwritten and the reasons already entered are kept.",
    progress: "Progress", result: "Result", log: "Engine log", busy: "Running, keep this tab open…",
    steps: { read: "Read SharePoint", python: "Load Python", run: "Compute receivables", write: "Save to SharePoint", move: "Move source files to raw/" },
    ok: "Ran {week}. Report: {report}.", moved: "Moved {n} files to raw/{week}/.", openReport: "Open report",
    emptyRun: "No new files in debtor/. Drop the week's 6 files there and press Run, or pick a week to re-run.",
    missing: "Not run, no file moved. Missing: {list}.", notRun: "Not run, no file moved.",
    failed: "Failed, nothing was saved to SharePoint.", failedLate: "Failed while saving to SharePoint. Press Refresh to check the folder, then run again.",
    kinds: { "tong-hop": "Receivables summary (MISA)", "chi-tiet": "Receivables detail (MISA)", "phai-tra": "Payables summary (MISA)",
      sms: "SMS AR-AP", "ban-hang": "Sales (MISA)", "so-chi-tiet": "Account ledger (MISA)" },
    codes: {
      duplicate: "{n} files of type {kind}: {files}. Keep one week at a time, one file per type.",
      detail_short: "Receivables detail ends {detail_end}, before the period end {period_end}. Re-export it to at least that date.",
      payable_period: "Payables summary ends {payable_end}, not the period end {period_end}. Both must cover the same period.",
      bad_week: "Week {week} is not in yyyy-Www form.", no_raw_week: "Folder {folder} does not exist.",
      week_mismatch: "Files in {folder} belong to week {found}, not {week}.",
      master_clash: "Two folders both contain {file}: {folders}. Rename or remove one.",
      engine: "Engine error: {detail}", skipped: "Skipped (not one of the week's files): {file}",
      workspace_missing: "Folder {path} not found on SharePoint, or this account cannot open it.",
      folder_missing: "Folder {path} not found in debtor/.", other: "{detail}",
      report_missing: "Cannot open the weekly report (ID {id}): it was deleted or this account has no access.",
      receivables_header: "The weekly report has no Receivables sheet in the expected layout (no Reason for late payment column).",
      consent_missing: "The fin-desk app has not been granted {scopes}. IT needs to add it to the app and press Grant admin consent.",
    },
  },
};

const cfg = window.FIN_DESK_CONFIG;
const $ = (s) => document.querySelector(s);
let lang = localStorage.getItem("fin-desk-lang") || "vi";
let desk = null;
let sales = null;
let view = null;
let tab = localStorage.getItem("fin-desk-tab") || "run";
let state = { listing: null, steps: {}, outcome: null, busy: false, error: null };

const fmt = (s, p = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (p[k] ?? `{${k}}`));
const t = (k) => k.split(".").reduce((o, x) => o?.[x], T[lang]);
const date = (iso) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("/") : iso);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function codeText(v) {
  const p = { ...v };
  if (v.code === "duplicate") Object.assign(p, { n: v.files.length, kind: t(`kinds.${v.kind}`), files: v.files.join(", ") });
  if (v.code === "master_clash") p.folders = v.folders.join(", ");
  for (const k of ["detail_end", "period_end", "payable_end"]) if (p[k]) p[k] = date(p[k]);
  return fmt(t(`codes.${v.code}`) || t("codes.other"), p);
}

function renderStatic() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  $("#lang").textContent = t("lang");
}

function renderListing() {
  const L = state.listing;
  if (!L) return;
  $("#open").href = L.url;
  $("#files").innerHTML = L.files.length
    ? `<table><thead><tr><th>${t("name")}</th><th class="num">${t("size")}</th><th>${t("modified")}</th></tr></thead><tbody>${
      L.files.map((x) => `<tr><td>${esc(x.name)}</td><td class="num">${Math.round(x.size / 1024).toLocaleString()} KB</td><td>${
        new Date(x.lastModifiedDateTime).toLocaleString(lang === "vi" ? "vi-VN" : "en-GB")}</td></tr>`).join("")}</tbody></table>`
    : `<p class="muted">${t("empty")}</p>`;
  const sel = $("#week");
  sel.innerHTML = L.weeks.length ? L.weeks.map((w) => `<option>${esc(w)}</option>`).join("") : `<option value="">${t("noWeek")}</option>`;
}

function renderRun() {
  $("#run").disabled = $("#rerun").disabled = state.busy || !state.listing;
  $("#rerun").disabled ||= !state.listing?.weeks.length;
  $("#busy").hidden = !state.busy;
  $("#steps").innerHTML = Object.keys(T.vi.steps).map((k) => {
    const s = state.steps[k] || "todo";
    return `<li class="${s}"><span class="dot"></span>${t(`steps.${k}`)}</li>`;
  }).join("");
  const o = state.outcome;
  const box = $("#outcome");
  if (!o && !state.error) { box.innerHTML = ""; return; }
  const parts = [];
  if (state.error) {
    parts.push(`<p class="bad">${esc(state.error.late ? t("failedLate") : t("failed"))}</p>`);
    parts.push(`<p>${esc(state.error.code ? codeText({ code: state.error.code, ...state.error.params }) : state.error.message)}</p>`);
  } else if (o.status === "ok") {
    parts.push(`<p class="good">${esc(fmt(t("ok"), o))}${o.moves?.length ? " " + esc(fmt(t("moved"), { n: o.moves.length, week: o.week })) : ""}</p>`);
    if (o.reportUrl) parts.push(`<p><a href="${esc(o.reportUrl)}" target="_blank" rel="noopener">${t("openReport")}</a></p>`);
  } else if (o.status === "empty") {
    parts.push(`<p>${t("emptyRun")}</p>`);
  } else if (o.status === "missing") {
    parts.push(`<p class="bad">${esc(o.missing?.length ? fmt(t("missing"), { list: o.missing.map((k) => t(`kinds.${k}`)).join(", ") }) : t("notRun"))}</p>`);
  } else {
    parts.push(`<p class="bad">${t("failed")}</p>`);
  }
  if (o) {
    for (const v of o.problems || []) parts.push(`<p>${esc(codeText(v))}</p>`);
    if (o.warnings?.length) parts.push(`<ul>${o.warnings.map((v) => `<li>${esc(codeText(v))}</li>`).join("")}</ul>`);
    if (o.log?.length) parts.push(`<details><summary>${t("log")}</summary><pre>${esc(o.log.join("\n"))}</pre></details>`);
  }
  box.innerHTML = parts.join("");
}

function renderTabs() {
  const all = sales?.role === "all";
  $("#tabs").hidden = !all;
  if (!all) tab = "reasons";
  $("#pane-run").hidden = tab !== "run";
  $("#pane-reasons").hidden = tab !== "reasons";
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
}

function render() { renderStatic(); renderTabs(); renderListing(); renderRun(); view?.render(); }

async function refresh() {
  state.listing = await desk.list();
  render();
}

async function go(rerunWeek) {
  state = { ...state, busy: true, steps: {}, outcome: null, error: null };
  renderRun();
  let current = null;
  const step = (k) => {
    if (current) state.steps[current] = "done";
    current = k;
    state.steps[k] = "doing";
    renderRun();
  };
  try {
    state.outcome = await desk.run({ rerunWeek, user: currentAccount()?.username || "" }, step);
    if (current) state.steps[current] = state.outcome.status === "ok" ? "done" : "fail";
  } catch (e) {
    console.error(e);
    if (current) state.steps[current] = "fail";
    state.error = { message: String(e.message || e), code: e.code, params: e.params, late: ["write", "move"].includes(current) };
  } finally {
    state.busy = false;
    try { state.listing = await desk.list(); } catch { /* giữ danh sách cũ */ }
    render();
  }
}

async function start() {
  renderStatic();
  $("#lang").onclick = () => { lang = lang === "vi" ? "en" : "vi"; localStorage.setItem("fin-desk-lang", lang); render(); };
  const acc = await initAuth(cfg);
  $("#signin-box").hidden = !!acc;
  $("#desk").hidden = !acc;
  $("#who").textContent = acc ? acc.name || acc.username : "";
  $("#signout").hidden = !acc;
  $("#signin").onclick = () => login();
  $("#signout").onclick = () => logout();
  if (!acc) return;
  $("#tabs").onclick = (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b) return;
    tab = b.dataset.tab;
    localStorage.setItem("fin-desk-tab", tab);
    renderTabs();
  };
  try {
    const g = createGraph(getToken);
    sales = new SalesDesk(cfg, g, await g.me());
    await sales.open();
    view = createReasonsView($("#pane-reasons"), sales, { getLang: () => lang, pageUrl: cfg.entra.redirectUri, onError: showFatal });
    render();
    view.load().catch(showFatal);
    if (sales.role !== "all") return;
    desk = new DebtorDesk(cfg, getToken);
    $("#refresh").onclick = () => refresh().catch(showFatal);
    $("#run").onclick = () => go(null);
    $("#rerun").onclick = () => { if ($("#week").value) go($("#week").value); };
    state.listing = await desk.open();
    render();
    desk.bootPython().catch(() => {});   // tải Python sẵn trong lúc FIN xem danh sách
  } catch (e) {
    showFatal(e);
  }
}

function showFatal(e) {
  console.error(e);
  $("#fatal").textContent = e.code ? codeText({ code: e.code, ...e.params }) : String(e.message || e);
  $("#fatal-box").hidden = false;
}

window.finDesk = { get desk() { return desk; }, get sales() { return sales; }, get state() { return state; } };   // để soi lỗi trong console
start().catch(showFatal);
