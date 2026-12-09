// Các bước chuẩn bị báo cáo, cấp quyền và gửi tin. Mọi thao tác qua SalesDesk.
import { escapeHtml as esc, fold, format, loader } from "./view-controls.js";

const labels = {
  vi: {
    preparing: "Đang đọc báo cáo mới nhất…", noReport: "Chưa có báo cáo tuần. Hãy chạy tuần trước.",
    openFile: "Mở báo cáo mới nhất", steps: "Chuẩn bị cho Sales",
    map: "Nối tên Sales", publish: "Mở cho Sales", notify: "Gửi tin Teams",
    edit: "Sửa", close: "Thu gọn",
    mapHint: "Nối tên trên báo cáo với tài khoản công ty để cấp quyền đúng người.",
    account: "Tài khoản cho {name}", pick: "Chọn tài khoản", change: "Đổi tài khoản", skip: "Bỏ qua (không phải Sales)", noResults: "Không có tài khoản khớp.",
    saveMap: "Lưu bảng nối tên", saving: "Đang lưu…", mapSaved: "Đã lưu bảng nối tên.",
    missingNames: "Còn {n} tên chưa nối", saveFirst: "Lưu bảng nối tên trước.", openFirst: "Chưa mở cho Sales.",
    publishAgain: "Mở lại", opening: "Đang mở…", opened: "✓ Đã mở {at}", published: "Đã cấp quyền cho {n} Sales, thu {r} quyền cũ.",
    reportChanged: "Báo cáo đã đổi. Tải lại trước khi gửi tin.",
    send: "Gửi", sending: "Đang gửi…", resend: "Gửi lại", cancel: "Thôi", confirm: "Gửi lại cho {n} người?",
    sent: "✓ Đã gửi {n}/{total} · {at}", sentSome: "Đã gửi {n}/{total} · {at}", sendNone: "Không có người nhận đủ điều kiện.",
    notifySelf: "Bỏ qua tài khoản đang dùng: {list}.", waiting: "Chưa gửi thành công: {list}.", notSent: "Chưa gửi được tin nào.",
    consent: "Ứng dụng chưa được cấp quyền {scopes}. Nhờ IT cấp quyền cho ứng dụng.",
    dirError: "Không đọc được danh bạ công ty: {detail}", error: "Thao tác chưa hoàn tất: {detail}",
    waitForEdits: "Chờ trang đọc xong hoặc lưu xong lý do.",
  },
  en: {
    preparing: "Reading the latest report…", noReport: "No weekly report yet. Run the week first.",
    openFile: "Open latest report", steps: "Prepare for Sales",
    map: "Link Sales names", publish: "Open for Sales", notify: "Send Teams messages",
    edit: "Edit", close: "Collapse",
    mapHint: "Link the names in the report to company accounts so the right people get access.",
    account: "Account for {name}", pick: "Pick account", change: "Change account", skip: "Skip (not Sales)", noResults: "No matching account.",
    saveMap: "Save name links", saving: "Saving…", mapSaved: "Name links saved.",
    missingNames: "{n} names still unlinked", saveFirst: "Save the name links first.", openFirst: "The report is not open for Sales yet.",
    publishAgain: "Reopen", opening: "Opening…", opened: "✓ Opened {at}", published: "Granted access to {n} Sales, removed {r} previous permissions.",
    reportChanged: "The report changed. Refresh before sending messages.",
    send: "Send", sending: "Sending…", resend: "Resend", cancel: "Cancel", confirm: "Resend to {n} people?",
    sent: "✓ Sent {n}/{total} · {at}", sentSome: "Sent {n}/{total} · {at}", sendNone: "There are no eligible recipients.",
    notifySelf: "Skipped the signed-in account: {list}.", waiting: "Not yet delivered: {list}.", notSent: "No messages sent.",
    consent: "The app has not been granted {scopes}. Ask IT to grant app access.",
    dirError: "Could not read the company directory: {detail}", error: "Could not complete the action: {detail}",
    waitForEdits: "Wait for the report to finish loading or saving reasons.",
  },
};

const unlinked = (map, name) => !map[name]?.skip && !map[name]?.upn;

export function createReleaseView(box, sales, { getLang, pageUrl, reloadReport, canPublish, onBusyChange }) {
  const t = (key, params) => format(labels[getLang()][key], params);
  const locale = () => getLang() === "vi" ? "vi-VN" : "en-GB";
  function time(iso, date = false) {
    if (!iso) return "";
    const value = new Date(iso);
    const clock = value.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
    return date ? value.toLocaleDateString(locale(), { day: "2-digit", month: "2-digit" }) + " " + clock : clock;
  }
  let info = null;
  let directory = null;
  let map = {};
  let loaded = false;
  let loadPromise = null;
  let expanded = false;
  let dirty = false;
  let busy = null;
  let confirm = false;
  let directoryError = null;
  let loadError = null;
  const messages = { map: [], publish: [], notify: [] };

  box.hidden = false;
  box.innerHTML = '<div class="release-head"></div><ol class="release-steps" hidden>'
    + '<li class="release-step" data-step="map"></li><li class="release-step" data-step="publish"></li><li class="release-step" data-step="notify"></li></ol>'
    + '<div class="map-panel" id="map-panel" hidden></div>';
  const $ = (selector) => box.querySelector(selector);
  const panel = $("#map-panel");
  const note = (key, params, kind = "") => ({ key, params, kind });
  const error = (e, key = "error") => e.code === "consent_missing" ? note("consent", e.params, "bad")
    : note(key, { detail: e.message || String(e) }, "bad");
  const feedback = (items) => '<div class="step-feedback scroll" aria-live="polite">' + items.map((m) =>
    '<p class="' + m.kind + '">' + esc(t(m.key, m.params)) + '</p>').join("") + "</div>";
  const button = (action, label, cls = "", disabled = false, attrs = "") =>
    '<button type="button" data-release="' + action + '" class="' + cls + '" ' + (disabled ? "disabled " : "") + attrs + '>' + esc(label) + "</button>";

  function status() {
    const current = sales.current;
    const names = info.names;
    const missing = names.filter((name) => unlinked(map, name));
    const sameReport = current?.week === info.latest.week && current?.report?.id === info.latest.id;
    const wanted = names.filter((name) => !unlinked(map, name) && !map[name].skip);
    const matches = sameReport && wanted.every((name) => current.sales?.[map[name].upn]?.salesmen?.includes(name))
      && Object.values(current.sales || {}).reduce((count, person) => count + (person.salesmen?.length || 0), 0) === wanted.length;
    const ready = missing.length === 0 && !dirty;
    const open = ready && matches;
    const recipients = Object.entries(sameReport ? current.sales || {} : {}).filter(([upn, person]) =>
      upn !== sales.myUpn && (!person.id || person.id.toLowerCase() !== String(sales.me.id).toLowerCase()));
    const times = recipients.map(([upn]) => current.notified?.[upn]).filter(Boolean).sort();
    return { current, names, missing, ready, open, recipients, times, sameReport };
  }

  function step(key, n, state, content) {
    const el = $('[data-step="' + key + '"]');
    el.dataset.state = state;
    el.innerHTML = '<div class="step-title"><span class="step-marker" aria-hidden="true">' + (state === "done" ? "✓" : n) + '</span>'
      + '<h3>' + t(key) + '</h3></div><div class="step-body">' + content + '</div>' + feedback(messages[key]);
  }

  function renderSteps() {
    const { current, names, missing, ready, open, recipients, times } = status();
    const mapState = ready ? "done" : "next";
    const publishState = open ? "done" : ready ? "next" : "wait";
    const allSent = times.length > 0 && times.length === recipients.length;
    const notifyState = !open ? "wait" : allSent || !recipients.length ? "done" : "next";
    const mapActions = '<span class="chip ' + (missing.length ? "amber" : ready ? "good" : "neutral") + '">'
      + (ready ? "✓ " : "") + (names.length - missing.length) + "/" + names.length + '</span>'
      + (!expanded ? button("toggle", t("edit"), "small", !!busy, 'aria-controls="map-panel" aria-expanded="false"')
        : button("save-map", t(busy === "map" ? "saving" : "saveMap"), "small" + (!ready ? " next" : ""), !dirty || !!busy)
        + (ready ? button("toggle", t("close"), "small", !!busy, 'aria-controls="map-panel" aria-expanded="true"') : ""));
    step("map", 1, mapState, mapActions);

    const blocked = missing.length ? t("missingNames", { n: missing.length }) : dirty ? t("saveFirst") : "";
    const openLabel = t(busy === "publish" ? "opening" : open ? "publishAgain" : "publish");
    step("publish", 2, publishState, (open ? '<span class="chip good">' + esc(t("opened", { at: time(current.published, true) })) + "</span>" : "")
      + button("publish", openLabel, "small" + (publishState === "next" ? " next" : ""), !!busy || !ready || !canPublish())
      + '<span class="step-hint" data-publish-blocked>' + esc(blocked || (!canPublish() ? t("waitForEdits") : "")) + "</span>");

    let sendContent = "";
    if (times.length && open) sendContent = '<span class="chip ' + (allSent ? "good" : "amber") + '">'
      + esc(t(allSent ? "sent" : "sentSome", { n: times.length, total: recipients.length, at: time(times.at(-1)) })) + '</span>';
    if (times.length && open && !allSent && !messages.notify.some((m) => m.kind === "bad")) {
      const remaining = recipients.filter(([upn]) => !current.notified[upn]).map(([upn, person]) => person.name || upn);
      sendContent += '<span class="step-hint">' + esc(t("waiting", { list: remaining.join(", ") })) + '</span>';
    }
    if (confirm && open) {
      sendContent += '<div class="resend-confirm"><span>' + esc(t("confirm", { n: recipients.length })) + '</span>'
        + button("confirm", t("resend"), "small primary", !!busy) + button("cancel", t("cancel"), "small", !!busy) + '</div>';
    } else {
      const resend = open && (times.length > 0 || Object.keys(current?.notified || {}).length > 0);
      if (!open || recipients.length || busy === "notify") sendContent += button("notify",
        t(busy === "notify" ? "sending" : resend ? "resend" : "send"), "small" + (notifyState === "next" && !resend ? " next" : ""),
        !!busy || !open);
      if (!open || !recipients.length) sendContent += '<span class="step-hint">' + t(open ? "sendNone" : "openFirst") + '</span>';
    }
    step("notify", 3, notifyState, sendContent);
  }

  function renderPanel() {
    panel.hidden = !info || !expanded;
    if (panel.hidden) return;
    const names = [...info.names].sort((a, b) => Number(unlinked(map, b)) - Number(unlinked(map, a)));
    panel.innerHTML = '<p class="map-hint">' + t("mapHint") + '</p>' + (directoryError ? feedback([directoryError]) : "")
      + '<div class="map-list">' + names.map((name, i) => {
        const id = "map-input-" + i;
        const selected = map[name];
        const value = selected?.skip ? t("skip") : selected?.name || selected?.upn || "";
        return '<div class="map-entry" data-name="' + esc(name) + '"><label for="' + id + '">' + esc(name)
          + '<small id="' + id + '-selected">' + esc(value) + '</small></label>'
          + '<div class="map-combo select-wrap"><input id="' + id + '" type="text" ' + (busy ? "disabled " : "")
          + 'class="' + (unlinked(map, name) ? "need-link" : "") + '" placeholder="' + t(value ? "change" : "pick")
          + '" role="combobox" aria-label="' + esc(t("account", { name })) + '" aria-autocomplete="list" aria-expanded="false"'
          + ' aria-controls="' + id + '-list" aria-describedby="' + id + '-selected" autocomplete="off">'
          + '<div id="' + id + '-list" class="map-options scroll" role="listbox" aria-label="' + esc(t("account", { name })) + '" hidden></div>'
          + '</div></div>';
      }).join("") + '</div>';
  }

  function render() {
    closeCombo();
    $(".release-steps").hidden = !info;
    if (!info) {
      $(".release-head").innerHTML = loadError ? feedback([loadError])
        : '<div class="inline-loading" role="status">' + (loaded ? t("noReport") : loader + t("preparing")) + "</div>";
    } else {
      $(".release-head").innerHTML = '<h2><span class="release-week">' + esc(info.latest.week.split("-").at(-1)) + '</span>'
        + '<a href="' + esc(info.item.webUrl) + '" aria-label="' + esc(t("openFile") + " · " + info.item.name)
        + '" target="_blank" rel="noopener">' + esc(info.item.name) + '</a></h2>';
      renderSteps();
    }
    renderPanel();
  }

  async function read() {
    try {
      info = await sales.publishInfo();
      map = { ...(info?.map || {}) };
      dirty = false;
      confirm = false;
      expanded = Boolean(info?.names.some((name) => unlinked(map, name)));
      loadError = directoryError = null;
      if (info && !directory) {
        try { directory = await sales.directory(); } catch (e) { directoryError = error(e, "dirError"); }
      }
    } catch (e) {
      info = null;
      loadError = error(e);
    } finally {
      loaded = true;
      render();
    }
  }

  function load() {
    if (loadPromise) return loadPromise;
    loadPromise = read().finally(() => { loadPromise = null; });
    return loadPromise;
  }

  async function action(key, fn) {
    if (busy) return;
    busy = key;
    messages[key] = [];
    render();
    onBusyChange?.();
    try { await fn(); } catch (e) { messages[key] = [error(e)]; }
    finally {
      busy = null;
      render();
      onBusyChange?.();
    }
  }

  async function saveMap() {
    await sales.saveSalesmen(map);
    dirty = false;
    expanded = info.names.some((name) => unlinked(map, name));
    messages.map = [note("mapSaved", {}, "good")];
  }

  async function publish() {
    const result = await sales.publish();
    if (result.status !== "ok") {
      await load();
      messages.publish = [result.status === "unmapped" ? note("missingNames", { n: result.unmapped.length }, "bad") : note("noReport", {}, "bad")];
      return;
    }
    messages.publish = [note("published", { n: result.granted, r: result.revoked }, "good")];
    messages.notify = [];
    await reloadReport();
  }

  async function notify(force) {
    const previous = status();
    // Verify the week and recipients again before confirming a send.
    await sales.reloadCurrent();
    const current = status();
    const recipientKey = (s) => s.recipients.map(([upn, person]) => upn + ":" + person.id).sort().join("|");
    if (!current.open || previous.current?.report?.id !== current.current?.report?.id || recipientKey(previous) !== recipientKey(current)) {
      messages.notify = [note("reportChanged", {}, "bad")];
      return;
    }
    const result = await sales.notify(getLang(), pageUrl, { force });
    if (result.status === "already") {
      confirm = true;
      return;
    }
    if (result.status !== "ok") {
      messages.notify = [note("openFirst", {}, "bad")];
      return;
    }
    const name = (upn) => sales.current?.sales?.[upn]?.name || upn;
    if (result.skipped.length) messages.notify.push(note("notifySelf", { list: result.skipped.map(name).join(", ") }, "muted"));
    if (!result.sent.length) messages.notify.push(note("notSent", {}, "bad"));
    for (const f of result.failed) messages.notify.push(note("error", { detail: (f.name || f.upn) + " · " + f.message }, "bad"));
  }

  let combo = null;
  let choice = -1;
  let choices = [];
  function closeCombo() {
    if (!combo) return;
    combo.value = "";
    combo.setAttribute("aria-expanded", "false");
    combo.removeAttribute("aria-activedescendant");
    combo.nextElementSibling.hidden = true;
    combo = null;
  }

  function setChoice(i) {
    choice = i;
    const options = [...combo.nextElementSibling.querySelectorAll("[role='option']")];
    options.forEach((option, index) => option.setAttribute("aria-selected", String(index === i)));
    const active = options[i];
    if (!active) {
      combo.removeAttribute("aria-activedescendant");
      return;
    }
    combo.setAttribute("aria-activedescendant", active.id);
    active.scrollIntoView({ block: "nearest" });
  }

  function showChoices(input, query = "") {
    if (combo !== input) closeCombo();
    combo = input;
    const search = fold(query.trim());
    choices = [{ skip: true, name: t("skip") }, ...(directory || [])]
      .filter((u) => u.skip || fold(u.name + " " + (u.upn || "")).includes(search));
    const list = combo.nextElementSibling;
    list.innerHTML = choices.map((u, i) => '<div role="option" id="' + list.id + '-' + i
      + '" data-option="' + i + '" aria-selected="false"><span>' + esc(u.name || u.upn) + '</span>'
      + (u.upn ? '<small>' + esc(u.upn) + '</small>' : "") + '</div>').join("")
      + (search && choices.length === 1 ? '<p class="muted">' + t("noResults") + '</p>' : "");
    list.hidden = false;
    const { bottom, left, width, top } = input.getBoundingClientRect();
    const below = window.innerHeight - bottom;
    const fitBelow = below >= 185 || below >= top;
    list.style.width = width + "px";
    list.style.left = left + "px";
    list.style.maxHeight = Math.max(50, Math.min(180, (fitBelow ? below : top) - 8)) + "px";
    list.style.top = fitBelow ? bottom + 4 + "px" : "auto";
    list.style.bottom = fitBelow ? "auto" : window.innerHeight - top + 4 + "px";
    input.setAttribute("aria-expanded", "true");
    setChoice(-1);
  }

  function pick(i) {
    if (!combo || !choices[i]) return;
    const entry = combo.closest(".map-entry");
    const u = choices[i];
    const next = u.skip ? { skip: true } : { upn: u.upn, id: u.id, name: u.name };
    if (JSON.stringify(map[entry.dataset.name]) !== JSON.stringify(next)) {
      map[entry.dataset.name] = next;
      dirty = true;
      confirm = false;
      messages.map = [];
    }
    combo.classList.remove("need-link");
    combo.placeholder = t("change");
    entry.querySelector("small").textContent = u.skip ? t("skip") : u.name || u.upn;
    closeCombo();
    renderSteps();
  }

  box.addEventListener("input", ({ target }) => {
    if (target.getAttribute("role") === "combobox") showChoices(target, target.value);
  });
  box.addEventListener("focusout", (e) => { if (e.target === combo) closeCombo(); });
  panel.addEventListener("scroll", (e) => { if (!e.target.matches(".map-options")) closeCombo(); }, true);
  window.addEventListener("resize", () => closeCombo());
  box.addEventListener("pointerdown", (e) => { if (e.target.closest("[data-option]")) e.preventDefault(); });
  box.addEventListener("keydown", (e) => {
    const input = e.target;
    if (input.getAttribute("role") !== "combobox") return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (combo !== input) showChoices(input);
      const delta = e.key === "ArrowDown" ? 1 : -1;
      setChoice(choice < 0 ? (delta > 0 ? 0 : choices.length - 1) : (choice + delta + choices.length) % choices.length);
    } else if (e.key === "Enter" && combo === input && choice >= 0) {
      e.preventDefault();
      pick(choice);
    } else if (e.key === "Escape" && combo === input) {
      e.preventDefault();
      closeCombo();
    }
  });
  box.addEventListener("click", (e) => {
    const el = e.target.closest("[data-release], [data-option], input[role='combobox']");
    if (!el) return;
    if ("option" in el.dataset) pick(Number(el.dataset.option));
    else if (el.matches("input")) {
      if (combo === el) closeCombo();
      else { el.select(); showChoices(el); }
    } else if (el.dataset.release === "toggle") {
      expanded = !expanded;
      render();
      (expanded ? panel.querySelector("input") : $('[data-release="toggle"]'))?.focus();
    } else if (el.dataset.release === "save-map") action("map", saveMap);
    else if (el.dataset.release === "publish" && canPublish() && status().ready) action("publish", publish);
    else if (el.dataset.release === "notify" && status().open) {
      if (Object.keys(sales.current.notified || {}).length) {
        confirm = true;
        renderSteps();
        $('[data-release="confirm"]')?.focus();
      } else action("notify", () => notify(false));
    } else if (el.dataset.release === "cancel") {
      confirm = false;
      renderSteps();
      $('[data-release="notify"]')?.focus();
    } else if (el.dataset.release === "confirm" && confirm) {
      confirm = false;
      action("notify", () => notify(true));
    }
  });

  function updateAvailability() {
    const pub = $('[data-release="publish"]');
    if (!pub) return;
    const { ready } = status();
    pub.disabled = !!busy || !ready || !canPublish();
    if (ready) $("[data-publish-blocked]").textContent = canPublish() ? "" : t("waitForEdits");
  }

  render();
  return { render, load, updateAvailability, isPublishing: () => busy === "publish" };
}

