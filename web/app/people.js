// Phân quyền (FD-05): gợi ý nối tên Sales trên báo cáo với danh bạ, chuẩn hoá team.json, tính người nhận thư.
// Không gọi mạng, không chạm giao diện, để thử được bằng Node.
import { fold } from "./view-controls.js";

const lc = (s) => String(s ?? "").trim().toLowerCase();
const words = (s) => fold(String(s ?? "")).split(/[^a-z0-9]+/).filter(Boolean);
const subset = (a, b) => a.every((x) => b.includes(x));

/** Một người trong danh bạ, dạng lưu vào salesmen.json / team.json. */
export const person = (u) => ({ upn: lc(u.upn), id: u.id || "", name: u.name || u.upn, ...(u.mail ? { mail: u.mail } : {}) });
/** Địa chỉ gửi thư: mail của danh bạ, không có thì UPN. */
export const address = (p) => ({ emailAddress: { address: p.mail || p.upn, name: p.name || p.upn } });

/**
 * Gợi ý tài khoản cho các tên chưa nối. Chỉ gợi ý khi tên có ít nhất 2 chữ và:
 * tên hiển thị (bỏ phần sau "|") trùng đủ các chữ của tên, hoặc tên hiển thị / phần trước @ của email có ≥ 2 chữ,
 * đều nằm trong tên và có chữ cuối (tên gọi). Một tên khớp nhiều người, hoặc một người khớp nhiều tên: không gợi ý.
 * Trả về {tên: người}.
 */
export function suggestLinks(names, directory, map = {}) {
  const taken = new Set(Object.values(map).filter((m) => m?.upn).map((m) => lc(m.upn)));
  const users = directory.map((u) => ({ u, display: words(String(u.name || "").split("|")[0]), local: words(String(u.upn || "").split("@")[0]) }));
  const found = {};
  for (const name of names) {
    if (map[name]) continue;
    const w = words(name);
    if (w.length < 2) continue;
    const given = w.at(-1);
    const hit = users.filter(({ display, local }) => (display.length === w.length && subset(display, w) && subset(w, display))
      || [display, local].some((x) => x.length >= 2 && subset(x, w) && x.includes(given)));
    if (hit.length === 1 && !taken.has(lc(hit[0].u.upn))) found[name] = hit[0].u;
  }
  const count = {};
  for (const u of Object.values(found)) count[lc(u.upn)] = (count[lc(u.upn)] || 0) + 1;
  return Object.fromEntries(Object.entries(found).filter(([, u]) => count[lc(u.upn)] === 1).map(([n, u]) => [n, person(u)]));
}

/**
 * Tài khoản có tên gọi trùng tên gọi trên báo cáo, để đưa lên đầu ô chọn (không tự điền).
 * Danh bạ công ty đặt tên tiếng Anh, email "<tênanh>.<têngọi>@", còn báo cáo ghi họ tên tiếng Việt:
 * khớp chữ cuối của họ tên (bỏ dấu) với phần sau dấu chấm cuối của email. Tên một chữ thì không đoán.
 */
export function givenNameMatches(name, directory) {
  const w = words(name);
  if (w.length < 2) return [];
  const given = w.at(-1);
  return (directory || []).filter((u) => {
    const local = String(u.upn || "").split("@")[0];
    return local.includes(".") && fold(local.split(".").at(-1)) === given;
  });
}

/** team.json luôn có đủ ba phần, mỗi người có upn chữ thường. */
export function normTeam(raw) {
  const list = (x) => (Array.isArray(x) ? x.filter((p) => p?.upn).map(person) : []);
  const managers = {};
  for (const [k, p] of Object.entries(raw?.managers || {})) if (p?.upn) managers[lc(k)] = person(p);
  return { headFin: list(raw?.headFin), leaders: list(raw?.leaders), managers };
}

function uniq(people, drop) {
  const seen = new Set(drop.map(lc));
  return people.filter((p) => {
    const k = lc(p?.upn);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Ai nhận gì khi bấm Gửi thông báo. sales: current.sales ({upn: {name, id, mail?, salesmen}}); me: upn người bấm.
 * Mỗi Sales: To chính họ, CC quản lý của họ + Head FIN; bỏ trùng, bỏ người bấm, bỏ người đã ở To.
 * Thư tổng hợp: To người nhận thư tổng hợp, CC Head FIN.
 */
export function mailPlan(sales, team, me) {
  const t = normTeam(team);
  const self = lc(me);
  const each = Object.entries(sales || {}).filter(([upn]) => lc(upn) !== self).map(([upn, s]) => {
    const to = { upn: lc(upn), id: s.id, name: s.name || upn, mail: s.mail };
    return { upn: to.upn, name: to.name, to: [to], cc: uniq([t.managers[to.upn], ...t.headFin].filter(Boolean), [to.upn, self]),
      manager: t.managers[to.upn] || null };
  });
  const to = uniq(t.leaders, [self]);
  return { sales: each, leaders: to.length ? { to, cc: uniq(t.headFin, [self, ...to.map((p) => p.upn)]) } : null,
    missingManager: each.filter((x) => !x.manager).map((x) => x.name), headFin: t.headFin.length };
}

/** Gom tên Salesman đã nối theo tài khoản, như lúc Mở cho Sales: {upn: {name, id, mail?, salesmen}}. Tên bỏ qua hoặc chưa nối thì không có. */
export function groupSales(names, map) {
  const sales = {};
  for (const n of names) {
    const m = map?.[n];
    if (!m?.upn || m.skip) continue;
    (sales[lc(m.upn)] ||= { name: m.name, id: m.id, ...(m.mail ? { mail: m.mail } : {}), salesmen: [] }).salesmen.push(n);
  }
  return sales;
}

/**
 * Quản lý thấy và ghi lý do cho khách của team (FD-12). Theo cột Quản lý (team.json managers), mỗi quản lý nhận thêm `team`:
 * tên Salesman của mọi người dưới quyền, kể cả cấp dưới của cấp dưới, trừ tên đã là của chính họ.
 * Quản lý không có khách nào đứng tên vẫn được thêm (salesmen rỗng) để được cấp quyền sửa file và thấy team.
 * Trả về bản mới của sales, không sửa bản truyền vào.
 */
export function addTeams(sales, team) {
  const managers = normTeam(team).managers;
  const out = Object.fromEntries(Object.entries(sales || {}).map(([k, v]) => [lc(k), { ...v, salesmen: [...(v.salesmen || [])] }]));
  const below = {}, who = {};
  for (const [sub, mgr] of Object.entries(managers)) {
    if (mgr.upn === sub) continue;
    (below[mgr.upn] ||= []).push(sub);
    who[mgr.upn] = mgr;
  }
  for (const [boss, subs] of Object.entries(below)) {
    const seen = new Set([boss]), names = new Set(), stack = [...subs];
    while (stack.length) {
      const u = stack.pop();
      if (seen.has(u)) continue;
      seen.add(u);
      for (const n of out[u]?.salesmen || []) names.add(n);
      stack.push(...(below[u] || []));
    }
    const own = new Set(out[boss]?.salesmen || []);
    const list = [...names].filter((n) => !own.has(n)).sort((a, b) => a.localeCompare(b, "vi"));
    if (!list.length) continue;
    const p = who[boss];
    out[boss] ||= { name: p.name, id: p.id, ...(p.mail ? { mail: p.mail } : {}), salesmen: [] };
    out[boss].team = list;
  }
  return out;
}
