// Ba bước mở tuần cho Sales: ① phân quyền đủ chưa (sửa ở tab Phân quyền), ② mở file cho Sales, ③ gửi tin Teams + thư Outlook.
// Mọi thao tác qua SalesDesk; bước ③ có xem trước người nhận và thư mẫu trước khi gửi.
import { escapeHtml as esc, format, loader } from "./view-controls.js";
import { groupSales, addTeams } from "./people.js";

const labels = {
  vi: {
    preparing: "Đang đọc báo cáo mới nhất…", noReport: "Chưa có báo cáo tuần. Hãy chạy tuần trước.",
    openFile: "Mở báo cáo mới nhất",
    map: "Phân quyền", publish: "Mở cho Sales", notify: "Gửi thông báo",
    openPeople: "Mở Phân quyền", missingNames: "Còn {n} tên chưa nối", openFirst: "Chưa mở cho Sales.",
    publishAgain: "Mở lại", opening: "Đang mở…", changed: "Phân quyền đã đổi sau lần mở trước. Bấm để cập nhật ai thấy khách của ai.", opened: "✓ Đã mở {at}", published: "Đã cấp quyền sửa file cho {n} người (Sales và quản lý), thu {r} quyền cũ.",
    reportChanged: "Báo cáo đã đổi. Tải lại trước khi gửi.",
    send: "Gửi", sending: "Đang gửi…", resend: "Gửi lại", cancel: "Thôi", confirm: "Gửi lại tin Teams và thư cho {n} người?",
    sent: "✓ Teams {t}/{total} · Thư {m}/{total} · {at}", sentSome: "Teams {t}/{total} · Thư {m}/{total} · {at}", sendNone: "Không có người nhận đủ điều kiện.",
    notifySelf: "Bỏ qua tài khoản đang dùng: {list}.", waiting: "Chưa nhận đủ: {list}.", notSent: "Chưa gửi được tin hay thư nào.",
    leadersSent: "Đã gửi thư tổng hợp.", noManager: "Chưa có quản lý để CC: {list}.",
    channel: { teams: "Teams", mail: "Thư" },
    preview: "Xem trước", hidePreview: "Ẩn xem trước", previewLoading: "Đang soạn thư mẫu…",
    to: "Gửi tới", cc: "CC", sample: "Thư mẫu gửi {name}", leaders: "Thư tổng hợp", noLeaders: "Chưa chọn người nhận thư tổng hợp (tab Phân quyền).",
    each: "Mỗi Sales nhận một tin Teams và một thư từ hộp thư của bạn.",
    consent: "Ứng dụng chưa được cấp quyền {scopes}. Nhờ IT cấp quyền cho ứng dụng. Chưa tin hay thư nào được gửi.",
    error: "Thao tác chưa hoàn tất: {detail}", waitForEdits: "Chờ trang đọc xong hoặc lưu xong lý do.",
    testTo: "Gửi thử tới", test: "Gửi thử", testing: "Đang gửi thử…", me: "{name} (bạn)",
    testHint: "Mọi tin và thư chỉ tới người này, không CC ai, không tính là đã gửi.",
    testSent: "Đã gửi thử tới {name}: thư {m}/{total}, Teams {t}/{total}.", testLeaders: "Thư tổng hợp: đã gửi thử.",
    testNoTeams: "Không thử Teams: Teams không mở chat với chính mình. Muốn thử Teams thì chọn người khác.",
  },
  en: {
    preparing: "Reading the latest report…", noReport: "No weekly report yet. Run the week first.",
    openFile: "Open latest report",
    map: "Access", publish: "Open for Sales", notify: "Send notices",
    openPeople: "Open Access", missingNames: "{n} names still unlinked", openFirst: "The report is not open for Sales yet.",
    publishAgain: "Reopen", opening: "Opening…", changed: "Access changed since the last opening. Press to update who sees which customers.", opened: "✓ Opened {at}", published: "Granted file access to {n} people (salesmen and managers), removed {r} previous permissions.",
    reportChanged: "The report changed. Refresh before sending.",
    send: "Send", sending: "Sending…", resend: "Resend", cancel: "Cancel", confirm: "Resend Teams messages and emails to {n} people?",
    sent: "✓ Teams {t}/{total} · Email {m}/{total} · {at}", sentSome: "Teams {t}/{total} · Email {m}/{total} · {at}", sendNone: "There are no eligible recipients.",
    notifySelf: "Skipped the signed-in account: {list}.", waiting: "Not fully delivered: {list}.", notSent: "No message or email was sent.",
    leadersSent: "Summary email sent.", noManager: "No manager to CC: {list}.",
    channel: { teams: "Teams", mail: "Email" },
    preview: "Preview", hidePreview: "Hide preview", previewLoading: "Composing the sample email…",
    to: "To", cc: "CC", sample: "Sample email to {name}", leaders: "Summary email", noLeaders: "No summary email recipients yet (Access tab).",
    each: "Each salesman gets one Teams message and one email from your mailbox.",
    consent: "The app has not been granted {scopes}. Ask IT to grant app access. Nothing was sent.",
    error: "Could not complete the action: {detail}", waitForEdits: "Wait for the report to finish loading or saving reasons.",
    testTo: "Send a test to", test: "Send test", testing: "Sending test…", me: "{name} (you)",
    testHint: "Every message and email goes only to this person, no CC, and does not count as sent.",
    testSent: "Test sent to {name}: email {m}/{total}, Teams {t}/{total}.", testLeaders: "Summary email: test sent.",
    testNoTeams: "Teams not tested: Teams cannot open a chat with yourself. Pick someone else to test Teams.",
  },
};

const unlinked = (map, name) => !map[name]?.skip && !map[name]?.upn;

export function createReleaseView(box, sales, { getLang, pageUrl, reloadReport, canPublish, onBusyChange, onOpenPeople }) {
  const t = (key, params) => {
    const v = key.split(".").reduce((o, k) => o?.[k], labels[getLang()]);
    return format(v, params);
  };
  const locale = () => getLang() === "vi" ? "vi-VN" : "en-GB";
  function time(iso, date = false) {
    if (!iso) return "";
    const value = new Date(iso);
    const clock = value.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
    return date ? value.toLocaleDateString(locale(), { day: "2-digit", month: "2-digit" }) + " " + clock : clock;
  }
  let info = null;
  let map = {};
  let loaded = false;
  let loadPromise = null;
  let busy = null;
  let confirm = false;
  let loadError = null;
  let preview = null;   // null: đóng; {loading} | {plan, sample} | {error}
  let team = null;      // team.json: quản lý của từng Sales quyết định ai thấy khách của ai (FD-12)
  let people = [];      // người nhận Gửi thử (FD-11); người bấm đứng đầu
  let testTo = "";
  const messages = { map: [], publish: [], notify: [] };

  box.hidden = false;
  box.innerHTML = '<div class="release-head"></div><ol class="release-steps" hidden>'
    + '<li class="release-step" data-step="map"></li><li class="release-step" data-step="publish"></li><li class="release-step" data-step="notify"></li></ol>'
    + '<div class="notify-preview" id="notify-preview" hidden></div>';
  const $ = (selector) => box.querySelector(selector);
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
    // đã mở đúng như phân quyền hiện tại: cùng người, cùng tên của mình, cùng tên của team (đổi Quản lý thì phải Mở lại)
    const sig = (list) => JSON.stringify(Object.entries(list || {}).map(([upn, p]) => [upn.toLowerCase(), [...(p.salesmen || [])].sort(),
      [...(p.team || [])].sort()]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
    const matches = sameReport && sig(current.sales) === sig(addTeams(groupSales(names, map), team));
    const ready = missing.length === 0;
    const open = ready && matches;
    const recipients = Object.entries(sameReport ? current.sales || {} : {}).filter(([upn, person]) => person.salesmen?.length
      && upn !== sales.myUpn && (!person.id || person.id.toLowerCase() !== String(sales.me.id).toLowerCase()));
    const teams = recipients.filter(([upn]) => current.notified?.[upn]).length;
    const mails = recipients.filter(([upn]) => current.mailed?.[upn]).length;
    const times = recipients.flatMap(([upn]) => [current.notified?.[upn], current.mailed?.[upn]]).filter(Boolean).sort();
    const anySent = !!(Object.keys(current?.notified || {}).length || Object.keys(current?.mailed || {}).length || current?.leadersMailed);
    return { current, names, missing, ready, open, recipients, teams, mails, times, anySent, sameReport, changed: sameReport && ready && !matches };
  }

  function step(key, n, state, content) {
    const el = $('[data-step="' + key + '"]');
    el.dataset.state = state;
    el.innerHTML = '<div class="step-title"><span class="step-marker" aria-hidden="true">' + (state === "done" ? "✓" : n) + '</span>'
      + '<h3>' + t(key) + '</h3></div><div class="step-body">' + content + '</div>' + feedback(messages[key]);
  }

  function renderSteps() {
    const { current, names, missing, ready, open, recipients, teams, mails, times, anySent, changed } = status();
    step("map", 1, ready ? "done" : "next", '<span class="chip ' + (missing.length ? "amber" : "good") + '">'
      + (ready ? "✓ " : "") + (names.length - missing.length) + "/" + names.length + '</span>'
      + button("people", t("openPeople"), "small" + (ready ? "" : " next"), !!busy)
      + (missing.length ? '<span class="step-hint">' + esc(t("missingNames", { n: missing.length })) + "</span>" : ""));

    const publishState = open ? "done" : ready ? "next" : "wait";
    const openLabel = t(busy === "publish" ? "opening" : open ? "publishAgain" : "publish");
    step("publish", 2, publishState, (open ? '<span class="chip good">' + esc(t("opened", { at: time(current.published, true) })) + "</span>" : "")
      + button("publish", openLabel, "small" + (publishState === "next" ? " next" : ""), !!busy || !ready || !canPublish())
      + '<span class="step-hint" data-publish-blocked>' + esc(!ready ? t("missingNames", { n: missing.length }) : !canPublish() ? t("waitForEdits") : "") + "</span>"
      + (changed ? '<span class="step-hint amber-note" data-publish-changed>' + esc(t("changed")) + "</span>" : ""));

    const allSent = recipients.length > 0 && teams === recipients.length && mails === recipients.length;
    const notifyState = !open ? "wait" : allSent || !recipients.length ? "done" : "next";
    let sendContent = "";
    if (times.length && open) sendContent = '<span class="chip ' + (allSent ? "good" : "amber") + '">'
      + esc(t(allSent ? "sent" : "sentSome", { t: teams, m: mails, total: recipients.length, at: time(times.at(-1)) })) + '</span>';
    if (times.length && open && !allSent && !messages.notify.some((m) => m.kind === "bad")) {
      const remaining = recipients.filter(([upn]) => !current.notified?.[upn] || !current.mailed?.[upn]).map(([upn, person]) => person.name || upn);
      sendContent += '<span class="step-hint">' + esc(t("waiting", { list: remaining.join(", ") })) + '</span>';
    }
    if (confirm && open) {
      sendContent += '<div class="resend-confirm"><span>' + esc(t("confirm", { n: recipients.length })) + '</span>'
        + button("confirm", t("resend"), "small primary", !!busy) + button("cancel", t("cancel"), "small", !!busy) + '</div>';
    } else {
      if (!open || recipients.length || busy === "notify") sendContent += button("notify",
        t(busy === "notify" ? "sending" : anySent ? "resend" : "send"), "small" + (notifyState === "next" && !anySent ? " next" : ""),
        !!busy || !open);
      if (open && recipients.length) sendContent += button("preview", t(preview ? "hidePreview" : "preview"), "small", busy === "notify",
        'aria-controls="notify-preview" aria-expanded="' + !!preview + '"');
      if (!open || !recipients.length) sendContent += '<span class="step-hint">' + t(open ? "sendNone" : "openFirst") + '</span>';
    }
    if (open && recipients.length && !confirm) sendContent += testRow();
    step("notify", 3, notifyState, sendContent);
  }

  function testRow() {
    if (!people.length) return "";
    if (!people.some((p) => p.upn === testTo)) testTo = people[0].upn;
    return '<div class="test-send"><label for="test-to">' + esc(t("testTo")) + '</label><span class="select-wrap"><select id="test-to" data-test-to'
      + (busy ? " disabled" : "") + ">" + people.map((p) => '<option value="' + esc(p.upn) + '"' + (p.upn === testTo ? " selected" : "") + ">"
        + esc(p.me ? t("me", { name: p.name }) : p.name) + "</option>").join("") + "</select></span>"
      + button("test", t(busy === "test" ? "testing" : "test"), "small", !!busy) + '<span class="step-hint">' + esc(t("testHint")) + "</span></div>";
  }

  function renderPreview() {
    const el = $("#notify-preview");
    el.hidden = !preview || !info || !status().open;
    if (el.hidden) return;
    if (preview.loading) { el.innerHTML = '<p class="inline-loading">' + loader + esc(t("previewLoading")) + "</p>"; return; }
    if (preview.error) { el.innerHTML = feedback([preview.error]); return; }
    const { plan, sample } = preview;
    const who = (list) => list.map((p) => esc(p.name || p.upn)).join(", ") || "—";
    el.innerHTML = '<div class="np-list"><p class="muted">' + esc(t("each")) + '</p><div class="table-wrap scroll"><table class="mini"><thead><tr><th>'
      + esc(t("to")) + "</th><th>" + esc(t("cc")) + "</th></tr></thead><tbody>" + plan.sales.map((s) => "<tr><td>" + who(s.to) + "</td><td>" + who(s.cc)
      + "</td></tr>").join("") + "</tbody></table></div>"
      + (plan.missingManager.length ? '<p class="step-hint">' + esc(t("noManager", { list: plan.missingManager.join(", ") })) + "</p>" : "")
      + '<p class="np-leaders"><b>' + esc(t("leaders")) + ":</b> " + (plan.leaders ? esc(t("to")) + " " + who(plan.leaders.to)
        + (plan.leaders.cc.length ? " · " + esc(t("cc")) + " " + who(plan.leaders.cc) : "") : '<span class="muted">' + esc(t("noLeaders")) + "</span>") + "</p></div>"
      + (sample ? '<figure class="np-sample"><figcaption>' + esc(t("sample", { name: sample.name })) + "</figcaption><p class=\"np-subject\">"
        + esc(sample.subject) + '</p><div class="np-mail scroll">' + sample.html + "</div></figure>" : "");
  }

  function render() {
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
    renderPreview();
  }

  async function read() {
    try {
      info = await sales.publishInfo();
      map = { ...(info?.map || {}) };
      team = info ? await sales.loadTeam() : null;
      people = info ? await sales.testPeople() : [];
      confirm = false;
      preview = null;
      loadError = null;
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

  async function action(key, fn, box = key) {
    if (busy) return;
    busy = key;
    messages[box] = [];
    render();
    onBusyChange?.();
    try { await fn(); } catch (e) { messages[box] = [error(e)]; }
    finally {
      busy = null;
      render();
      onBusyChange?.();
    }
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
    preview = null;
    people = await sales.testPeople();
    await reloadReport();
  }

  async function showPreview() {
    preview = { loading: true };
    render();
    try {
      preview = await sales.notifySample(getLang(), pageUrl);
    } catch (e) {
      preview = { error: error(e) };
    }
    render();
  }

  async function notify(force) {
    const previous = status();
    // Kiểm lại tuần và người nhận ngay trước khi gửi.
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
    preview = null;
    const name = (upn) => sales.current?.sales?.[upn]?.name || upn;
    if (result.skipped.length) messages.notify.push(note("notifySelf", { list: result.skipped.map(name).join(", ") }, "muted"));
    if (!result.sent.length && !result.mailed.length && !result.leaders) messages.notify.push(note("notSent", {}, "bad"));
    if (result.leaders) messages.notify.push(note("leadersSent", {}, "good"));
    if (result.missingManager.length) messages.notify.push(note("noManager", { list: result.missingManager.join(", ") }, "muted"));
    for (const f of result.failed) messages.notify.push(note("error", { detail: t("channel." + f.channel) + " · " + (f.name || f.upn) + " · " + f.message }, "bad"));
  }

  async function sendTest() {
    const person = people.find((p) => p.upn === testTo) || people[0];
    const result = await sales.notifyTest(getLang(), pageUrl, person);
    if (result.status !== "ok") {
      messages.notify = [note("openFirst", {}, "bad")];
      return;
    }
    messages.notify = [note("testSent", { name: person.name, m: result.mails, t: result.chats, total: result.total }, result.failed.length ? "" : "good")];
    if (result.leaders) messages.notify.push(note("testLeaders", {}, "good"));
    if (!result.teams) messages.notify.push(note("testNoTeams", {}, "muted"));
    for (const f of result.failed) messages.notify.push(note("error", { detail: t("channel." + f.channel) + " · " + f.name + " · " + f.message }, "bad"));
  }

  box.addEventListener("change", (e) => {
    if (e.target.matches("[data-test-to]")) testTo = e.target.value;
  });

  box.addEventListener("click", (e) => {
    const el = e.target.closest("[data-release]");
    if (!el) return;
    const act = el.dataset.release;
    if (act === "people") onOpenPeople?.();
    else if (act === "publish" && canPublish() && status().ready) action("publish", publish);
    else if (act === "preview") {
      if (preview) { preview = null; render(); } else showPreview();
    } else if (act === "notify" && status().open) {
      if (status().anySent) {
        confirm = true;
        renderSteps();
        $('[data-release="confirm"]')?.focus();
      } else action("notify", () => notify(false));
    } else if (act === "test" && status().open && people.length) {
      action("test", sendTest, "notify");
    } else if (act === "cancel") {
      confirm = false;
      renderSteps();
      $('[data-release="notify"]')?.focus();
    } else if (act === "confirm" && confirm) {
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
