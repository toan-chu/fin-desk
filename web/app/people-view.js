// Tab Phân quyền (FD-05): nối tên Sales trên báo cáo với tài khoản (có gợi ý theo danh bạ), quản lý của từng Sales,
// Head FIN và người nhận thư tổng hợp. Lưu một lần vào salesmen.json và team.json, tuần sau dùng lại.
import { attachAccountPicker } from "./account-picker.js";
import { suggestLinks, givenNameMatches, normTeam, person } from "./people.js";
import { escapeHtml as esc, format, loader } from "./view-controls.js";

const T = {
  vi: {
    hint: "Lưu một lần, các tuần sau dùng lại. Tên mới xuất hiện trên báo cáo sẽ hiện ở đầu danh sách.",
    save: "Lưu phân quyền", saving: "Đang lưu…", saved: "Đã lưu phân quyền.", loading: "Đang đọc báo cáo mới nhất và danh bạ…",
    names: "Nối tên Sales", namesSub: "Tên trên báo cáo {week} → tài khoản nhận quyền sửa file, tin Teams và thư",
    noReport: "Chưa có báo cáo tuần nên chưa có tên Sales để nối.", colName: "Tên trên báo cáo", colAccount: "Tài khoản", colManager: "Quản lý (CC thư)",
    customers: "{n} khách", pick: "Chọn tài khoản", skip: "Bỏ qua (không phải Sales)", noResults: "Không có tài khoản khớp.", match: "Trùng tên gọi",
    suggested: "Gợi ý", suggestedNote: "Đã gợi ý {n} tên theo danh bạ. Kiểm lại rồi bấm Lưu phân quyền.", need: "Còn {n} tên chưa nối.",
    managerFor: "Quản lý của {name}", accountFor: "Tài khoản cho {name}", noManager: "Chọn quản lý", clear: "Bỏ {name}",
    headFin: "Head FIN", headFinSub: "CC trong mọi thư gửi Sales và thư tổng hợp", leaders: "Nhận thư tổng hợp", leadersSub: "CEO và lãnh đạo: thư số chính kèm link dashboard, CC Head FIN",
    add: "Thêm người", addTo: "Thêm người vào {group}", empty: "Chưa có ai.", remove: "Bỏ {name} khỏi {group}",
    dirError: "Không đọc được danh bạ công ty: {detail}", error: "Chưa lưu được: {detail}", unsaved: "Có thay đổi chưa lưu.",
    consent: "Ứng dụng chưa được cấp quyền {scopes}. Nhờ IT cấp quyền cho ứng dụng.",
  },
  en: {
    hint: "Save once; later weeks reuse it. New names in the report appear at the top of the list.",
    save: "Save access", saving: "Saving…", saved: "Access saved.", loading: "Reading the latest report and the directory…",
    names: "Link Sales names", namesSub: "Names in report {week} → the account that gets file access, Teams messages and email",
    noReport: "No weekly report yet, so there are no Sales names to link.", colName: "Name in report", colAccount: "Account", colManager: "Manager (email CC)",
    customers: "{n} customer(s)", pick: "Pick account", skip: "Skip (not Sales)", noResults: "No matching account.", match: "Same given name",
    suggested: "Suggested", suggestedNote: "Suggested {n} name(s) from the directory. Check them, then press Save access.", need: "{n} name(s) still unlinked.",
    managerFor: "Manager of {name}", accountFor: "Account for {name}", noManager: "Pick manager", clear: "Remove {name}",
    headFin: "Head FIN", headFinSub: "CC on every email to Sales and on the summary email", leaders: "Summary email", leadersSub: "CEO and leaders: key figures with a dashboard link, CC Head FIN",
    add: "Add person", addTo: "Add a person to {group}", empty: "No one yet.", remove: "Remove {name} from {group}",
    dirError: "Could not read the company directory: {detail}", error: "Not saved: {detail}", unsaved: "Unsaved changes.",
    consent: "The app has not been granted {scopes}. Ask IT to grant app access.",
  },
};
const unlinked = (m) => !m?.skip && !m?.upn;

export function createPeopleView(root, sales, { getLang, onSaved }) {
  const t = (k, p) => format(T[getLang()][k], p);
  let info = null, map = {}, team = normTeam(null), directory = [], suggested = new Set();
  let loaded = false, busy = false, dirtyMap = false, dirtyTeam = false, message = null, dirError = null;

  root.innerHTML = '<div class="people-head"><p class="tab-hint"></p><span class="sp"></span><span class="people-status" role="status"></span>'
    + '<button type="button" class="next" data-act="save"></button></div><div class="people-body"></div>';
  const $ = (s) => root.querySelector(s);
  const body = $(".people-body");
  const picker = attachAccountPicker(root, {
    directory: () => directory,
    labels: () => ({ skip: t("skip"), noResults: t("noResults"), match: t("match") }),
    // ô tài khoản của một tên trên báo cáo: người có tên gọi trùng đứng đầu (không tự chọn)
    prefer: (input) => (input.dataset.kind === "sales" && input.dataset.name ? givenNameMatches(input.dataset.name, directory) : []),
    onPick,
    onClose: (input) => { input.value = input.dataset.value || ""; },
  });

  const errText = (e, key) => (e.code === "consent_missing" ? t("consent", e.params) : t(key, { detail: e.message || String(e) }));

  function renderHead() {
    $(".tab-hint").textContent = t("hint");
    const btn = $("[data-act=save]");
    btn.textContent = t(busy ? "saving" : "save");
    btn.disabled = busy || (!dirtyMap && !dirtyTeam);
    btn.classList.toggle("next", dirtyMap || dirtyTeam);
    const st = $(".people-status");
    st.className = "people-status " + (message?.kind || "");
    st.textContent = message ? message.text : dirtyMap || dirtyTeam ? t("unsaved") : "";
  }

  function input(kind, label, value, attrs = "", cls = "") {
    const id = "pp-" + kind + "-" + Math.random().toString(36).slice(2, 8);
    return '<div class="map-combo select-wrap"><input id="' + id + '" type="text" data-picker data-kind="' + kind + '" ' + attrs
      + ' class="' + cls + '" value="' + esc(value) + '" data-value="' + esc(value) + '" placeholder="' + esc(value ? "" : label.placeholder)
      + '" role="combobox" aria-label="' + esc(label.aria) + '" aria-autocomplete="list" aria-expanded="false" aria-controls="' + id
      + '-list" autocomplete="off"' + (busy ? " disabled" : "") + '><div id="' + id + '-list" class="map-options scroll" role="listbox" aria-label="'
      + esc(label.aria) + '" hidden></div></div>';
  }

  function namesCard() {
    if (!info) return '<section class="card people-card"><header><h2>' + esc(t("names")) + '</h2></header><p class="muted">' + esc(t("noReport")) + "</p></section>";
    const rank = (n) => (unlinked(map[n]) ? 0 : suggested.has(n) ? 1 : 2);   // chưa nối, rồi gợi ý, rồi đã nối
    const names = [...info.names].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, "vi"));
    const linked = names.filter((n) => !unlinked(map[n])).length;
    const need = names.length - linked;
    const note = suggested.size ? '<p class="people-note amber-note">' + esc(t("suggestedNote", { n: suggested.size })) + "</p>"
      : need ? '<p class="people-note amber-note">' + esc(t("need", { n: need })) + "</p>" : "";
    return '<section class="card people-card people-names"><header><h2>' + esc(t("names")) + ' <span class="chip ' + (need ? "amber" : "good") + '">'
      + (need ? "" : "✓ ") + linked + "/" + names.length + '</span></h2><p class="muted">' + esc(t("namesSub", { week: info.latest.week })) + "</p></header>"
      + note + (dirError ? '<p class="bad">' + esc(dirError) + "</p>" : "")
      + '<div class="table-wrap scroll"><table class="people-table"><thead><tr><th>' + esc(t("colName")) + "</th><th>" + esc(t("colAccount"))
      + "</th><th>" + esc(t("colManager")) + "</th></tr></thead><tbody>" + names.map((n) => {
        const m = map[n];
        const acct = m?.skip ? t("skip") : m?.name || m?.upn || "";
        const mgr = m?.upn ? team.managers[m.upn.toLowerCase()] : null;
        return '<tr data-name="' + esc(n) + '"><td><b>' + esc(n) + "</b><small>" + esc(t("customers", { n: info.counts[n] || 0 })) + "</small></td><td>"
          + input("sales", { placeholder: t("pick"), aria: t("accountFor", { name: n }) }, acct, 'data-skip data-name="' + esc(n) + '"',
            unlinked(m) ? "need-link" : suggested.has(n) ? "suggested" : "")
          + (suggested.has(n) ? '<span class="chip amber">' + esc(t("suggested")) + "</span>" : "") + "</td><td>"
          + (m?.upn ? '<div class="row nowrap">' + input("manager", { placeholder: t("noManager"), aria: t("managerFor", { name: n }) }, mgr?.name || "",
            'data-upn="' + esc(m.upn.toLowerCase()) + '"') + (mgr ? '<button type="button" class="small icon" data-clear="' + esc(m.upn.toLowerCase())
            + '" aria-label="' + esc(t("clear", { name: mgr.name })) + '"' + (busy ? " disabled" : "") + ">×</button>" : "") + "</div>" : '<span class="muted">—</span>')
          + "</td></tr>";
      }).join("") + "</tbody></table></div></section>";
  }

  function groupCard(key) {
    const list = team[key], name = t(key);
    return '<section class="card people-card"><header><h2>' + esc(name) + ' <span class="chip neutral">' + list.length + '</span></h2><p class="muted">'
      + esc(t(key + "Sub")) + '</p></header><ul class="people-chips">' + (list.length ? list.map((p) => '<li><span><b>' + esc(p.name) + "</b><small>"
        + esc(p.mail || p.upn) + '</small></span><button type="button" class="small icon" data-remove="' + key + ":" + esc(p.upn) + '" aria-label="'
        + esc(t("remove", { name: p.name, group: name })) + '"' + (busy ? " disabled" : "") + ">×</button></li>").join("")
        : '<li class="muted">' + esc(t("empty")) + "</li>") + "</ul>"
      + input(key, { placeholder: t("add"), aria: t("addTo", { group: name }) }, "") + "</section>";
  }

  function render() {
    picker.close();
    renderHead();
    if (!loaded) { body.innerHTML = '<div class="card ov-state inline-loading" role="status">' + loader + esc(t("loading")) + "</div>"; return; }
    body.innerHTML = namesCard() + '<div class="people-side">' + groupCard("headFin") + groupCard("leaders") + "</div>";
  }

  function onPick(el, choice) {
    const kind = el.dataset.kind;
    message = null;
    if (kind === "sales") {
      const name = el.dataset.name;
      map[name] = choice.skip ? { skip: true } : person(choice);
      suggested.delete(name);
      dirtyMap = true;
    } else if (kind === "manager") {
      if (choice.skip) return;
      team.managers[el.dataset.upn] = person(choice);
      dirtyTeam = true;
    } else if (!choice.skip) {
      const p = person(choice);
      if (!team[kind].some((x) => x.upn === p.upn)) team[kind] = [...team[kind], p];
      dirtyTeam = true;
    }
    render();
    root.querySelector('[data-kind="' + kind + '"]' + (el.dataset.name ? '[data-name="' + CSS.escape(el.dataset.name) + '"]' : "")
      + (el.dataset.upn ? '[data-upn="' + CSS.escape(el.dataset.upn) + '"]' : ""))?.focus();
  }

  root.addEventListener("click", async (e) => {
    const rm = e.target.closest("[data-remove]");
    if (rm) {
      const [key, upn] = rm.dataset.remove.split(":");
      team[key] = team[key].filter((p) => p.upn !== upn);
      dirtyTeam = true;
      message = null;
      render();
      return;
    }
    const clr = e.target.closest("[data-clear]");
    if (clr) {
      delete team.managers[clr.dataset.clear];
      dirtyTeam = true;
      message = null;
      render();
      return;
    }
    if (e.target.closest("[data-act=save]")) await save();
  });

  async function save() {
    if (busy || (!dirtyMap && !dirtyTeam)) return;
    busy = true;
    message = null;
    render();
    try {
      if (dirtyMap) await sales.saveSalesmen(map);
      dirtyMap = false;
      suggested.clear();
      if (dirtyTeam) await sales.saveTeam(team);
      dirtyTeam = false;
      message = { kind: "good", text: t("saved") };
      onSaved?.();
    } catch (e) {
      message = { kind: "bad", text: errText(e, "error") };
    } finally {
      busy = false;
      render();
    }
  }

  async function load() {
    if (dirtyMap || dirtyTeam) return;   // không đè thay đổi chưa lưu
    try {
      [info, team] = await Promise.all([sales.publishInfo(), sales.loadTeam()]);
      map = { ...(info?.map || {}) };
      dirError = null;
      try { directory = await sales.directory(); } catch (e) { directory = []; dirError = errText(e, "dirError"); }
      suggested = new Set();
      if (info) {
        const s = suggestLinks(info.names, directory, map);
        for (const [n, p] of Object.entries(s)) { map[n] = p; suggested.add(n); }
        dirtyMap = suggested.size > 0;
      }
    } catch (e) {
      message = { kind: "bad", text: errText(e, "dirError") };
    } finally {
      loaded = true;
      render();
    }
  }

  render();
  return { load, render, isDirty: () => dirtyMap || dirtyTeam };
}
