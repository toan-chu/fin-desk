// Biểu đồ của tab Tổng quan, vẽ bằng HTML và SVG thuần, không thư viện.
// Luật (dataviz + slide-design): thanh ≤ 24px, đầu bo 4px, khe 2px giữa các phần; đường 2px, chấm cuối ≥ 8px;
// lưới mảnh; chữ luôn màu chữ, không màu dữ liệu; rê chuột hoặc Tab tới một phần tử là hiện số (một khung nhắc dùng chung).
// Bảng màu đã chạy validate_palette (light): xu hướng tím/đỏ/xanh ngọc đạt cả mù màu; tuổi nợ là dải đậm dần một sắc.
import { escapeHtml as esc } from "./view-controls.js";

export const AGE_COLORS = ["#2e9e63", "#f7c59f", "#f09a6a", "#e2673f", "#c23b2b", "#7d1d3f"];
export const TIER_COLORS = { N4: "#7d1d3f", N3: "#d93a3a", N2: "#f09a6a", N1: "#f7c59f", X: "#7a4fd0", N0: "#2e9e63" };
export const SERIES = { total: "#7a4fd0", overdue: "#d93a3a", collected: "#1a93a8" };

const locale = (lang) => (lang === "vi" ? "vi-VN" : "en-GB");
/** Số tiền đủ, nhóm nghìn theo ngôn ngữ; 0 hoặc trống là "—". */
export function money(v, lang) {
  return typeof v === "number" && Math.abs(v) >= 0.5 ? Math.round(v).toLocaleString(locale(lang)) : "—";
}
/** Số gọn: vi "1,25 tỷ", "350 tr"; en "1.25B", "350M". */
export function compact(v, lang) {
  if (typeof v !== "number" || Math.abs(v) < 0.5) return "—";
  const a = Math.abs(v), vi = lang === "vi";
  const f = (x, d) => x.toLocaleString(locale(lang), { maximumFractionDigits: d });
  if (a >= 1e9) return f(v / 1e9, 2) + (vi ? " tỷ" : "B");
  if (a >= 1e6) return f(v / 1e6, a >= 1e8 ? 0 : 1) + (vi ? " tr" : "M");
  if (a >= 1e4) return f(v / 1e3, 0) + (vi ? " ng" : "K");
  return f(v, 0);
}
export const pct = (a, b, lang) => (b ? (a / b * 100).toLocaleString(locale(lang), { maximumFractionDigits: 1 }) + "%" : "—");

/** Nội dung khung nhắc: [{label, value, color?}] — ghi vào thuộc tính, lúc hiện dựng bằng textContent. */
export const tip = (title, rows) => ' data-tip="' + esc(JSON.stringify({ title, rows })) + '" tabindex="0"';

let tipBox = null;
function showTip(el) {
  let data;
  try { data = JSON.parse(el.dataset.tip); } catch { return; }
  if (!tipBox) {
    tipBox = document.createElement("div");
    tipBox.className = "chart-tip";
    tipBox.setAttribute("role", "tooltip");
    document.body.append(tipBox);
  }
  tipBox.replaceChildren();
  if (data.title) tipBox.append(Object.assign(document.createElement("strong"), { textContent: data.title }));
  for (const r of data.rows) {
    const line = document.createElement("div");
    if (r.color) line.append(Object.assign(document.createElement("i"), { style: "background:" + r.color }));
    line.append(Object.assign(document.createElement("b"), { textContent: r.value }),
      Object.assign(document.createElement("span"), { textContent: r.label }));
    tipBox.append(line);
  }
  tipBox.hidden = false;
  const box = el.getBoundingClientRect(), w = tipBox.offsetWidth, h = tipBox.offsetHeight;
  const left = Math.min(window.innerWidth - w - 8, Math.max(8, box.left + box.width / 2 - w / 2));
  const top = box.top - h - 8 > 8 ? box.top - h - 8 : box.bottom + 8;
  tipBox.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}
export function hideTip() { if (tipBox) tipBox.hidden = true; }

/** Gắn khung nhắc cho mọi phần tử có data-tip trong root (một lần cho mỗi root). */
export function attachTips(root) {
  const over = (e) => { const el = e.target.closest?.("[data-tip]"); if (el && root.contains(el)) showTip(el); };
  root.addEventListener("pointerover", over);
  root.addEventListener("focusin", over);
  root.addEventListener("pointerout", (e) => { if (e.target.closest?.("[data-tip]")) hideTip(); });
  root.addEventListener("focusout", hideTip);
  window.addEventListener("scroll", hideTip, { passive: true });
}

/** Thanh chồng một dòng (một tổng chia phần): parts [{label, value, color}], chữ % trong phần đủ rộng. */
export function segmentBar(parts, lang, { tall = true } = {}) {
  const total = parts.reduce((s, p) => s + Math.max(0, p.value), 0);
  if (!total) return '<div class="seg-bar empty"></div>';
  return '<div class="seg-bar' + (tall ? " tall" : "") + '">' + parts.filter((p) => p.value > 0.5).map((p) => {
    const share = p.value / total;
    const label = tall && share >= 0.09 ? '<span class="' + (p.dark ? "on-dark" : "") + '">' + esc(pct(p.value, total, lang)) + "</span>" : "";
    return '<i style="flex:' + share.toFixed(5) + ' 1 0;background:' + p.color + '"' + tip(p.label, [{ label: pct(p.value, total, lang), value: money(p.value, lang) }]) + ">" + label + "</i>";
  }).join("") + "</div>";
}

/** Chú thích của thanh chồng: tên, số tiền. */
export function legend(parts, lang) {
  return '<ul class="legend">' + parts.map((p) => '<li><i style="background:' + p.color + '"></i><span>' + esc(p.label)
    + '</span><b>' + esc(compact(p.value, lang)) + "</b></li>").join("") + "</ul>";
}

/**
 * Thanh ngang xếp hàng: items [{label, value, color, tipRows, action, sub}]. action là chuỗi đặt vào data-action để
 * view bắt sự kiện bấm; số ở đầu thanh.
 */
export function barList(items, lang, { max } = {}) {
  if (!items.length) return "";
  const top = max || Math.max(...items.map((x) => x.value), 1);
  return '<ol class="bar-list">' + items.map((x) => {
    const w = Math.max(0.5, x.value / top * 100);
    const inner = '<span class="bl-name">' + esc(x.label) + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + "</span>"
      + '<span class="bl-track"><i style="width:' + w.toFixed(2) + "%;background:" + (x.color || SERIES.total) + '"></i></span>'
      + '<span class="bl-value">' + esc(compact(x.value, lang)) + "</span>";
    const tipAttr = tip(x.label, x.tipRows || [{ label: "", value: money(x.value, lang) }]);
    return "<li>" + (x.action ? '<button type="button" class="bl-row" data-action="' + esc(x.action) + '"' + tipAttr + ">" + inner + "</button>"
      : '<div class="bl-row"' + tipAttr + ">" + inner + "</div>") + "</li>";
  }).join("") + "</ol>";
}

/** Đường nhỏ trong ô số. */
export function sparkline(values) {
  const v = values.filter((x) => typeof x === "number");
  if (v.length < 2) return "";
  const W = 84, H = 26, lo = Math.min(...v), hi = Math.max(...v);
  const pts = v.map((x, i) => [i * W / (v.length - 1), H - 3 - ((x - lo) / (hi - lo || 1)) * (H - 6)]);
  const last = pts.at(-1);
  return '<svg class="spark" viewBox="-4 0 ' + (W + 8) + " " + H + '" aria-hidden="true"><polyline points="'
    + pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ") + '"/><circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="3"/></svg>';
}

/**
 * Biểu đồ đường theo tuần: series [{key, label, color, values}], labels: tên tuần. Một trục (số ở mép trái); nhãn ở cuối mỗi đường;
 * rê chuột hoặc dùng phím ← → khi đang chọn biểu đồ để đọc mọi đường tại một tuần. Khung vẽ 280px để chữ 11px không bị thu nhỏ.
 */
const GEO = { W: 280, H: 170, L: 48, R: 70, T: 10, B: 22 };
// lề phải đủ cho nhãn cuối đường dài nhất (chữ 600 11px ≈ 7px một ký tự)
const rightPad = (series) => Math.max(GEO.R, 12 + 7 * Math.max(...series.map((s) => String(s.label).length)));
export function lineChart(series, labels, lang, title) {
  const { W, H, L, T, B } = GEO, R = rightPad(series);
  const all = series.flatMap((s) => s.values.filter((v) => typeof v === "number"));
  if (labels.length < 2 || !all.length) return "";
  const top = Math.max(...all) * 1.08 || 1;
  const x = (i) => L + i * (W - L - R) / (labels.length - 1);
  const y = (v) => T + (H - T - B) * (1 - v / top);
  const grid = [0, 0.5, 1].map((f) => {
    const v = (top / 1.08) * f, yy = y(v).toFixed(1);
    return '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '"/><text class="tick" text-anchor="end" x="'
      + (L - 5) + '" y="' + (+yy + 4) + '">' + esc(f ? compact(v, lang) : "0") + "</text>";
  }).join("");
  const n = labels.length, step = Math.ceil(n / 4);
  const xl = labels.map((l, i) => ((n - 1 - i) % step === 0 ? '<text class="tick" text-anchor="middle" x="' + x(i).toFixed(1)
    + '" y="' + (H - 5) + '">' + esc(String(l).replace(/^\d{4}-/, "")) + "</text>" : "")).join("");
  const ends = [];
  const lines = series.map((s) => {
    const pts = s.values.map((v, i) => (typeof v === "number" ? [x(i), y(v)] : null)).filter(Boolean);
    if (!pts.length) return "";
    const last = pts.at(-1);
    ends.push({ y: last[1], label: s.label });
    return '<polyline style="stroke:' + s.color + '" points="' + pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ") + '"/>'
      + '<circle style="fill:' + s.color + '" cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="4"/>';
  }).join("");
  // nhãn cuối đường: cách nhau ít nhất 13px, không đè
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 13);
  const endLabels = ends.map((e) => '<text class="end" x="' + (W - R + 8) + '" y="' + (e.y + 4).toFixed(1) + '">' + esc(e.label) + "</text>").join("");
  const data = esc(JSON.stringify({ labels, r: R, series: series.map((s) => ({ label: s.label, color: s.color, values: s.values })), lang }));
  return '<div class="line-chart" data-line="' + data + '"><svg viewBox="0 0 ' + W + " " + H + '" role="img" tabindex="0" aria-label="' + esc(title) + '">'
    + grid + xl + '<g class="lines">' + lines + '</g><line class="cross" y1="' + T + '" y2="' + (H - B) + '" hidden/>' + endLabels
    + '<rect class="hit" x="' + L + '" y="0" width="' + (W - L - R) + '" height="' + H + '"/></svg></div>';
}

/** Gắn đường dọc dò tuần và khung nhắc cho mọi biểu đồ đường trong root. */
export function attachLineCharts(root) {
  const at = (wrap, i) => {
    const d = JSON.parse(wrap.dataset.line);
    const svg = wrap.querySelector("svg"), cross = svg.querySelector(".cross");
    const { W, L } = GEO, R = d.r ?? GEO.R, n = d.labels.length;
    i = Math.max(0, Math.min(n - 1, i));
    wrap.dataset.index = i;
    const px = L + i * (W - L - R) / (n - 1);
    cross.setAttribute("x1", px);
    cross.setAttribute("x2", px);
    cross.removeAttribute("hidden");
    const fake = { dataset: { tip: JSON.stringify({ title: d.labels[i], rows: d.series.map((s) => ({ label: s.label, color: s.color,
      value: money(s.values[i], d.lang) })) }) }, getBoundingClientRect: () => {
      const b = svg.getBoundingClientRect();
      const sx = b.left + px / W * b.width;
      return { left: sx, width: 0, top: b.top, bottom: b.bottom };
    } };
    showTip(fake);
  };
  root.addEventListener("pointermove", (e) => {
    const wrap = e.target.closest?.(".line-chart");
    if (!wrap) return;
    const b = wrap.querySelector("svg").getBoundingClientRect(), d = JSON.parse(wrap.dataset.line), n = d.labels.length;
    const fx = ((e.clientX - b.left) / b.width * GEO.W - GEO.L) / (GEO.W - GEO.L - (d.r ?? GEO.R));
    at(wrap, Math.round(fx * (n - 1)));
  });
  root.addEventListener("pointerout", (e) => {
    const wrap = e.target.closest?.(".line-chart");
    if (!wrap || wrap.contains(e.relatedTarget)) return;
    wrap.querySelector(".cross").setAttribute("hidden", "");
    hideTip();
  });
  root.addEventListener("keydown", (e) => {
    const wrap = e.target.closest?.(".line-chart");
    if (!wrap || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const n = JSON.parse(wrap.dataset.line).labels.length;
    at(wrap, (wrap.dataset.index ? +wrap.dataset.index : n - 1) + (e.key === "ArrowLeft" ? -1 : 1));
  });
  root.addEventListener("focusin", (e) => {
    const wrap = e.target.closest?.(".line-chart");
    if (wrap) at(wrap, JSON.parse(wrap.dataset.line).labels.length - 1);
  });
}
