// Tab Lý do Sales. Bộ lọc giữ lại các phần tử dòng để không mất bản nháp hoặc vị trí khi lưu.
import { createReleaseView } from "./release-view.js";
import { format, escapeHtml, fold, loader, setSegment } from "./view-controls.js";

const labels = {
  vi: {
    title: "Lý do trễ hạn", tabHint: "Báo cáo được tạo ở tab Chạy tuần. Mở tuần tại đây để Sales ghi lý do vào báo cáo.",
    salesHint: "Ghi lý do và bấm Lưu để cập nhật báo cáo tuần.",
    noWeek: "Chưa có tuần nào mở cho Sales ghi lý do.", noRows: "Không có khách nào trong báo cáo dành cho bạn.",
    loadError: "Không đọc được báo cáo tuần.", noMatch: "Không có khách nào khớp bộ lọc.",
    loading: "Đang đọc báo cáo tuần…", openFile: "Mở báo cáo", reload: "Tải lại",
    bySales: "Theo Sales", ratios: "Đã ghi / Quá hạn", search: "Tìm khách, mã…", filters: "Lọc theo lý do", clear: "Xoá lọc",
    need: "Cần lý do", all: "Tất cả", done: "Đã có", counts: "{n} trên {total} khách",
    progress: "Còn {n}/{total} khách cần lý do", complete: "✓ Đã đủ lý do", overdue: "Quá hạn", total: "Tổng nợ",
    customer: "Khách", reason: "Lý do", reasonFor: "Lý do của {name}", last: "Tuần trước",
    save: "Lưu", overwrite: "Lưu đè", unsaved: "Chưa lưu", saving: "Đang lưu…",
    saved: "✓ Đã lưu {at}", unchanged: "✓ Nội dung đã khớp với báo cáo.", absent: "Chưa có lý do",
    conflict: "Người khác vừa lưu: «{reason}». Chọn Lưu đè để thay bằng lý do bạn đang gõ.",
    locked: "Đã khoá", lockedHint: "Tuần này vừa khoá. Tải lại để mở tuần hiện tại.",
    forbidden: "Dòng này không còn ghi tên bạn. Hãy tải lại.",
    missing: "Không còn khách này trong báo cáo. Hãy tải lại.",
    denied: "Tài khoản của bạn chưa có quyền sửa báo cáo. Nhờ FIN kiểm tra bước Mở cho Sales.",
    failed: "Không lưu được: {detail}",
  },
  en: {
    title: "Overdue reasons", tabHint: "The Run week tab creates the report. Open the week here so Sales can enter reasons in the report.",
    salesHint: "Enter a reason and press Save to update the weekly report.",
    noWeek: "No week is open for Sales to enter reasons.", noRows: "There are no customers for you in the report.",
    loadError: "Could not read the weekly report.", noMatch: "No customer matches the filters.",
    loading: "Reading the weekly report…", openFile: "Open report", reload: "Refresh",
    bySales: "By salesperson", ratios: "Entered / Overdue", search: "Name or code…", filters: "Filter by reason", clear: "Clear filters",
    need: "Needs reason", all: "All", done: "Has reason", counts: "{n} of {total} customers",
    progress: "{n}/{total} customers still need a reason", complete: "✓ All reasons entered", overdue: "Overdue", total: "Total due",
    customer: "Customer", reason: "Reason", reasonFor: "Reason for {name}", last: "Last week",
    save: "Save", overwrite: "Overwrite", unsaved: "Unsaved", saving: "Saving…",
    saved: "✓ Saved at {at}", unchanged: "✓ The reason already matches the report.", absent: "Needs a reason",
    conflict: "Someone just saved: «{reason}». Select Overwrite to replace it with what you typed.",
    locked: "Locked", lockedHint: "This week has just been locked. Refresh to open the current week.",
    forbidden: "This row no longer lists you. Refresh the page.",
    missing: "This customer is no longer in the report. Refresh the page.",
    denied: "Your account cannot edit the report yet. Ask Finance to check Open for Sales.",
    failed: "Could not save: {detail}",
  },
};

const weekNumber = (week) => week.split("-").at(-1);
const needsReason = (row) => row.overdue > 0 && !row.reason.trim();
const keyOf = (row) => JSON.stringify([row.code, row.row]);

export function createReasonsView(root, sales, { getLang, pageUrl, onError, onReady, onOpenPeople }) {
  const all = sales.role === "all";
  // chia theo Sales khi thấy khách của nhiều người: vai Toàn bộ, hoặc quản lý thấy cả team (FD-12)
  const grouped = () => all || sales.teamNames().length > 0;
  const locale = () => getLang() === "vi" ? "vi-VN" : "en-GB";
  const money = (n) => Math.round(n).toLocaleString(locale());
  const t = (key, params) => format(labels[getLang()][key], params);
  const rows = new Map();
  const filters = { sales: "", reason: "need", search: "" };
  let visible = [];
  let week = null;
  let item = null;
  let locked = false;
  let loading = true;
  let loadFailed = false;

  root.classList.toggle("full-access", all);
  root.innerHTML = [
    '<p class="tab-hint" data-label="tabHint"></p>',
    '<section id="rs-pub" class="card release" hidden></section>',
    '<div class="reasons-heading"><div><h1 id="reasons-title"></h1><p data-label="salesHint"></p></div>',
    '<div class="reason-actions"><a id="rs-file" class="button small" target="_blank" rel="noopener" data-label="openFile" hidden></a>',
    '<button class="small" data-act="reload" data-label="reload"></button></div></div>',
    '<div class="reason-progress" hidden><p class="progress-copy" aria-live="polite"></p><progress></progress></div>',
    '<div class="reasons-layout"><aside class="card by-sales" hidden><h2 data-label="bySales"></h2><p data-label="ratios"></p><div class="sales-list scroll"></div></aside>',
    '<section class="card reasons-card" aria-labelledby="reasons-title">',
    '<div class="reason-filters" hidden><details class="sales-select select-wrap" hidden><summary></summary><div class="sales-options scroll"></div></details>',
    '<input type="search" data-act="search">',
    '<div class="seg reason-seg" role="group"><span class="glider" aria-hidden="true"></span>',
    '<button data-reason="need" data-label="need"></button><button data-reason="all" data-label="all"></button>',
    '<button data-reason="done" data-label="done"></button></div>',
    '<span class="filter-count num" aria-live="polite"></span><button class="small clear" data-act="clear" data-label="clear"></button></div>',
    '<div class="reasons-scroll scroll" hidden><table class="reasons"><thead><tr>',
    '<th scope="col" data-label="customer"></th><th scope="col" class="num" data-label="overdue"></th><th scope="col" data-label="reason"></th>',
    '</tr></thead><tbody></tbody></table></div>',
    '<div class="reason-empty" role="status"><div class="empty-copy"></div>',
    '<button class="small" data-act="clear" data-label="clear" hidden></button></div>',
    '</section></div>',
  ].join("");

  const $ = (s) => root.querySelector(s);
  const search = $('[data-act="search"]');
  const groupSelect = $(".sales-select");
  const tbody = $("tbody");
  const release = all ? createReleaseView($("#rs-pub"), sales, {
    getLang, pageUrl, reloadReport: () => loadReport(), canPublish: () => !loading && ![...rows.values()].some((x) => x.saving),
    onBusyChange: () => { for (const entry of rows.values()) paintRow(entry); }, onOpenPeople,
  }) : null;

  function makeRow(data) {
    const node = document.createElement("tr");
    node.dataset.k = keyOf(data);
    node.innerHTML = '<td class="customer"><strong></strong><span class="customer-meta"></span></td>'
      + '<td class="balance num"><div><span class="mobile-label" data-label="overdue"></span><strong></strong></div>'
      + '<div class="total"><span data-label="total"></span> <span class="total-value"></span></div></td>'
      + '<td class="reason"><div class="previous" hidden><span data-label="last"></span><span class="previous-text"></span></div>'
      + '<div class="reason-editor"><textarea rows="2" data-act="edit"></textarea>'
      + '<button type="button" class="primary save" data-act="save"></button></div>'
      + '<div class="row-status" aria-live="polite"></div></td>';
    const field = node.querySelector("textarea");
    field.value = data.reason;
    return { node, data, field, draft: null, note: null, saving: false };
  }

  function updateLabels(container) {
    container.querySelectorAll("[data-label]").forEach((el) => { el.textContent = t(el.dataset.label); });
  }

  function paintRow(entry, translate = false) {
    const { data, node, field, draft, note, saving } = entry;
    const $row = (s) => node.querySelector(s);
    if (translate) {
      updateLabels(node);
      $row(".customer strong").textContent = data.name;
      $row(".customer-meta").textContent = [data.code, ...(grouped() ? data.salesmen : [])].join(" · ");
      $row(".balance strong").textContent = money(data.overdue);
      $row(".balance strong").classList.toggle("overdue", data.overdue > 0);
      $row(".total-value").textContent = money(data.total);
      $row(".previous").hidden = !data.last;
      $row(".previous-text").textContent = data.last;
      field.setAttribute("aria-label", t("reasonFor", { name: data.name }));
    }
    const dirty = draft !== null && draft.trim() !== data.reason.trim();
    const conflict = note?.key === "conflict";
    const readOnly = locked || Boolean(item && !sales.isOpenWeek());
    const button = $row("button");
    node.classList.toggle("is-dirty", dirty);
    field.readOnly = readOnly;
    field.disabled = saving;
    button.hidden = readOnly;
    button.disabled = saving || release?.isPublishing() || (!dirty && !conflict);
    const action = t(saving ? "saving" : conflict ? "overwrite" : "save");
    button.setAttribute("aria-label", action);
    if (saving) button.innerHTML = '<span class="spinner" aria-hidden="true"></span>';
    else button.textContent = action;
    const status = $row(".row-status");
    const entries = [];
    if (readOnly) entries.push(["chip neutral", t("locked")]);
    if (note && !saving) {
      const params = note.at ? { at: note.at.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }) } : note.params;
      entries.push([note.kind === "good" ? "chip good" : "inline-feedback bad", t(note.key, params)]);
    } else if (saving) entries.push(["status-text", t("saving")]);
    else if (dirty && !readOnly) entries.push(["status-text", t("unsaved")]);
    else if (!readOnly && needsReason(data)) entries.push(["chip amber", t("absent")]);
    const markup = entries.map(([cls, msg]) => '<span class="' + cls + '">' + escapeHtml(msg) + "</span>").join("");
    if (status.innerHTML !== markup) status.innerHTML = markup;
  }

  function progress(entries) {
    const overdue = entries.filter(({ data }) => data.overdue > 0);
    const complete = overdue.filter(({ data }) => !needsReason(data)).length;
    return { n: overdue.length - complete, total: overdue.length, complete };
  }

  function renderCounts() {
    const entries = [...rows.values()];
    const scoped = filters.sales ? entries.filter(({ data }) => data.salesmen.includes(filters.sales)) : entries;
    const result = progress(scoped);
    const progressBox = $(".reason-progress");
    progressBox.hidden = all || loading || rows.size === 0;
    $(".progress-copy").textContent = result.n ? t("progress", result) : t("complete");
    $(".progress-copy").classList.toggle("good", result.n === 0);
    const track = $("progress");
    track.max = result.total || 1;
    track.value = result.total ? result.complete : 1;
    track.setAttribute("aria-label", $(".progress-copy").textContent);
    const count = $(".filter-count");
    count.textContent = visible.length + "/" + rows.size;
    count.setAttribute("aria-label", t("counts", { n: visible.length, total: rows.size }));
    if (!grouped()) return;
    for (const btn of $(".sales-list").querySelectorAll("button")) {
      const own = btn.dataset.sales ? entries.filter(({ data }) => data.salesmen.includes(btn.dataset.sales)) : entries;
      const { complete, total } = progress(own);
      const num = btn.querySelector(".num");
      num.textContent = complete + "/" + total;
      num.classList.toggle("good", total === complete && total > 0);
      btn.setAttribute("aria-pressed", String(btn.dataset.sales === filters.sales));
    }
    const summary = groupSelect.querySelector("summary");
    summary.textContent = filters.sales || t("bySales");
    summary.setAttribute("aria-label", t("bySales") + (filters.sales ? " · " + filters.sales : ""));
    groupSelect.querySelectorAll("button").forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.salesOption === filters.sales)));
  }

  function renderGroups() {
    if (!grouped()) return;
    const names = [...new Set([...rows.values()].flatMap(({ data }) => data.salesmen))].sort((a, b) => a.localeCompare(b, locale()));
    if (!names.includes(filters.sales)) filters.sales = "";
    const groups = [["", t("all")], ...names.map((n) => [n, n])];
    $(".sales-list").innerHTML = groups.map(([value, name]) =>
      '<button type="button" data-sales="' + escapeHtml(value) + '"><span>' + escapeHtml(name) + '</span><span class="num"></span></button>').join("");
    $(".sales-options").innerHTML = groups.map(([value, name]) =>
      '<button type="button" data-sales-option="' + escapeHtml(value) + '">' + escapeHtml(name) + '</button>').join("");
  }

  function showListState() {
    const haveRows = !loading && rows.size > 0;
    $(".by-sales").hidden = !grouped() || !haveRows;
    $(".sales-select").hidden = !grouped() || !haveRows;
    $(".reason-filters").hidden = !haveRows;
    $(".reason-filters .clear").hidden = !visible.length;
    $(".reasons-scroll").hidden = !haveRows || !visible.length;
    const empty = $(".reason-empty");
    empty.hidden = haveRows && visible.length > 0;
    const copy = $(".empty-copy");
    copy.classList.remove("good");
    if (loading) copy.innerHTML = loader + "<p>" + t("loading") + "</p>";
    else if (!loadFailed && haveRows && filters.reason === "need" && !filters.search.trim()
      && progress([...rows.values()].filter(({ data }) => !filters.sales || data.salesmen.includes(filters.sales))).n === 0) {
      copy.textContent = t("complete");
      copy.classList.add("good");
    } else copy.textContent = t(loadFailed ? "loadError" : !week ? "noWeek" : haveRows ? "noMatch" : "noRows");
    empty.querySelector("button").hidden = !haveRows || loadFailed;
  }

  function applyFilters() {
    const q = fold(filters.search.trim());
    visible = [...rows.values()].filter(({ data }) => (!filters.sales || data.salesmen.includes(filters.sales))
      && (!q || fold(data.name).includes(q) || fold(data.code).includes(q))
      && (filters.reason === "all" || (filters.reason === "need" ? needsReason(data) : !!data.reason.trim())))
      .sort((a, b) => Number(needsReason(b.data)) - Number(needsReason(a.data)) || b.data.overdue - a.data.overdue);
    tbody.replaceChildren(...visible.map(({ node }) => node));
    $(".reasons-scroll").scrollTop = 0;
    $(".reason-seg").dataset.active = filters.reason;
    setSegment($(".reason-seg"), "reason", filters.reason);
    showListState();
    renderCounts();
  }

  function render() {
    updateLabels(root);
    $("[data-label='tabHint']").hidden = !all;
    $("[data-label='salesHint']").hidden = all;
    $("#reasons-title").textContent = t("title") + (week ? " · " + weekNumber(week) : "");
    const link = $("#rs-file");
    link.hidden = !item?.webUrl;
    if (item?.webUrl) link.href = item.webUrl;
    search.placeholder = t("search");
    search.setAttribute("aria-label", t("search"));
    $(".reason-seg").setAttribute("aria-label", t("filters"));
    $('[data-act="reload"]').disabled = loading || [...rows.values()].some((entry) => entry.saving);
    for (const entry of rows.values()) paintRow(entry, true);
    renderGroups();
    showListState();
    renderCounts();
    release?.render();
  }

  async function loadReport() {
    loading = true;
    loadFailed = false;
    render();
    try {
      await sales.reloadCurrent();
      const current = sales.current;
      const result = current?.report?.id ? await sales.loadReport(current.report.id) : null;
      const old = item?.id === result?.item.id ? new Map(rows) : new Map();
      week = current?.week;
      item = result?.item;
      locked = false;
      rows.clear();
      for (const data of result ? sales.visibleRows(result.rows) : []) {
        const entry = old.get(keyOf(data));
        // Keep the edit baseline if an explicit refresh happens while there is a draft.
        const next = entry && entry.draft !== null ? entry : makeRow(data);
        if (next === entry) next.data = { ...data, reason: entry.data.reason };
        rows.set(keyOf(data), next);
      }
      onReady?.();
    } catch (error) {
      rows.clear();
      item = null;
      loadFailed = true;
      onError(error);
    } finally {
      loading = false;
      applyFilters();
      render();
    }
  }

  function syncActions() {
    const saving = [...rows.values()].some((entry) => entry.saving);
    $('[data-act="reload"]').disabled = loading || saving;
    release?.updateAvailability();
  }

  async function save(entry) {
    if (!entry || loading || locked || entry.saving || release?.isPublishing() || !sales.isOpenWeek()) return;
    const { data, draft } = entry;
    entry.saving = true;
    paintRow(entry);
    syncActions();
    let result;
    try {
      result = await sales.saveReason(data, draft ?? data.reason, data.reason);
    } catch (error) {
      result = { status: "error", detail: error.message || String(error) };
    }
    entry.saving = false;
    const { status } = result;
    if (status === "saved" || status === "unchanged") {
      data.reason = result.reason;
      entry.draft = null;
      entry.field.value = result.reason;
      entry.note = { key: status, kind: "good", at: status === "saved" ? new Date() : null };
    } else if (status === "conflict") {
      data.reason = result.reason;
      entry.note = { key: "conflict", params: { reason: result.reason } };
    } else if (status === "locked") {
      locked = true;
      entry.note = { key: "lockedHint" };
      for (const other of rows.values()) if (other !== entry) paintRow(other);
    } else {
      entry.note = status === "error" ? { key: "failed", params: { detail: result.detail } } : { key: status };
    }
    paintRow(entry);
    renderCounts();
    syncActions();
  }

  const entryOf = (el) => rows.get(el.closest("tr")?.dataset.k);
  root.addEventListener("input", ({ target }) => {
    if (target === search) {
      filters.search = search.value;
      applyFilters();
    } else if (target.dataset.act === "edit") {
      const entry = entryOf(target);
      entry.draft = target.value;
      if (entry.note?.kind === "good") entry.note = null;
      paintRow(entry);
    }
  });
  groupSelect.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !groupSelect.open) return;
    groupSelect.open = false;
    groupSelect.querySelector("summary").focus();
  });
  document.addEventListener("pointerdown", (e) => {
    if (groupSelect.open && !groupSelect.contains(e.target)) groupSelect.open = false;
  });
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.act === "save") save(entryOf(btn));
    else if (btn.dataset.act === "reload") load();
    else if (btn.dataset.act === "clear") {
      Object.assign(filters, { sales: "", reason: "all", search: "" });
      search.value = "";
      applyFilters();
      search.focus();
    } else if (btn.dataset.reason) {
      filters.reason = btn.dataset.reason;
      applyFilters();
    } else if ("sales" in btn.dataset || "salesOption" in btn.dataset) {
      filters.sales = btn.dataset.sales ?? btn.dataset.salesOption;
      applyFilters();
      if (groupSelect.open) {
        groupSelect.open = false;
        groupSelect.querySelector("summary").focus();
      }
    }
  });

  async function load() {
    await Promise.all([loadReport(), release?.load()]);
  }

  render();
  return { load, render, refreshRelease: () => release?.load() };
}
