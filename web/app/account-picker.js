// Ô chọn tài khoản trong danh bạ: gõ để lọc, ↑ ↓ Enter để chọn, Esc để đóng. Dùng cho mọi ô chọn người ở tab Phân quyền.
// Mỗi ô là <input role="combobox" data-picker="..."> đứng ngay trước <div role="listbox" class="map-options">.
// data-skip trên ô thêm lựa chọn "Bỏ qua" ở đầu danh sách. prefer(input) trả về những người nên đứng đầu
// (ví dụ trùng tên gọi): họ hiện trước cả "Bỏ qua", có nhãn riêng, nhưng không tự được chọn.
import { escapeHtml as esc, fold } from "./view-controls.js";

export function attachAccountPicker(root, { directory, labels, onPick, onClose, prefer }) {
  let combo = null, choice = -1, choices = [];

  function close() {
    if (!combo) return;
    const was = combo;
    combo.value = "";
    combo.setAttribute("aria-expanded", "false");
    combo.removeAttribute("aria-activedescendant");
    combo.nextElementSibling.hidden = true;
    combo = null;
    onClose?.(was);
  }

  function setChoice(i) {
    choice = i;
    const options = [...combo.nextElementSibling.querySelectorAll("[role='option']")];
    options.forEach((option, index) => option.setAttribute("aria-selected", String(index === i)));
    const active = options[i];
    if (!active) { combo.removeAttribute("aria-activedescendant"); return; }
    combo.setAttribute("aria-activedescendant", active.id);
    active.scrollIntoView({ block: "nearest" });
  }

  function show(input, query = "") {
    if (combo !== input) close();
    combo = input;
    const search = fold(query.trim());
    const L = labels();
    const hit = (u) => fold(u.name + " " + (u.upn || "")).includes(search);
    const first = (prefer?.(input) || []).filter(hit);
    const top = new Set(first.map((u) => String(u.upn).toLowerCase()));
    const people = (directory() || []).filter((u) => hit(u) && !top.has(String(u.upn).toLowerCase()));
    choices = [...first.map((u) => ({ ...u, match: true })), ...("skip" in input.dataset ? [{ skip: true, name: L.skip }] : []), ...people];
    const list = input.nextElementSibling;
    list.innerHTML = choices.slice(0, 80).map((u, i) => '<div role="option" id="' + list.id + "-" + i + '" data-option="' + i
      + '" aria-selected="false"' + (u.match ? ' class="match"' : "") + "><span>" + esc(u.name || u.upn)
      + (u.match ? ' <em class="chip amber">' + esc(L.match) + "</em>" : "") + "</span>" + (u.upn ? "<small>" + esc(u.upn) + "</small>" : "") + "</div>").join("")
      + (search && !first.length && !people.length ? '<p class="muted">' + esc(L.noResults) + "</p>" : "");
    list.hidden = false;
    place(input);
    input.setAttribute("aria-expanded", "true");
    setChoice(-1);
  }

  /** Đặt danh sách (vị trí cố định) ngay dưới ô, hoặc trên ô khi phía dưới chật. */
  function place(input) {
    const list = input.nextElementSibling;
    const { bottom, left, width, top } = input.getBoundingClientRect();
    const below = window.innerHeight - bottom;
    const fitBelow = below >= 185 || below >= top;
    list.style.width = Math.max(width, 220) + "px";
    list.style.left = Math.min(left, window.innerWidth - Math.max(width, 220) - 8) + "px";
    list.style.maxHeight = Math.max(50, Math.min(180, (fitBelow ? below : top) - 8)) + "px";
    list.style.top = fitBelow ? bottom + 4 + "px" : "auto";
    list.style.bottom = fitBelow ? "auto" : window.innerHeight - top + 4 + "px";
  }

  /** Ô còn nằm trong khung cuộn chứa nó và trong màn hình không. */
  function inView(input) {
    const r = input.getBoundingClientRect();
    const box = input.closest(".scroll")?.getBoundingClientRect() || { top: 0, bottom: window.innerHeight };
    return r.bottom > Math.max(0, box.top) && r.top < Math.min(window.innerHeight, box.bottom);
  }

  function pick(i) {
    if (!combo || !choices[i]) return;
    const input = combo, u = choices[i];
    close();
    onPick(input, u.skip ? { skip: true } : { upn: u.upn, id: u.id, name: u.name, ...(u.mail ? { mail: u.mail } : {}) });
  }

  root.addEventListener("input", ({ target }) => { if (target.matches?.("[data-picker]")) show(target, target.value); });
  root.addEventListener("focusout", (e) => { if (e.target === combo) close(); });
  // cuộn khung chứa (kể cả trình duyệt tự cuộn tới ô đang gõ): danh sách đi theo ô, chỉ đóng khi ô đã ra khỏi tầm nhìn
  root.addEventListener("scroll", (e) => {
    if (!combo || e.target.matches?.(".map-options")) return;
    if (inView(combo)) place(combo);
    else close();
  }, true);
  document.addEventListener("scroll", () => { if (combo) (inView(combo) ? place(combo) : close()); }, { passive: true });
  window.addEventListener("resize", close);
  root.addEventListener("pointerdown", (e) => { if (e.target.closest("[data-option]")) e.preventDefault(); });
  root.addEventListener("keydown", (e) => {
    const input = e.target;
    if (!input.matches?.("[data-picker]")) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (combo !== input) show(input);
      if (!choices.length) return;
      const d = e.key === "ArrowDown" ? 1 : -1;
      setChoice(choice < 0 ? (d > 0 ? 0 : choices.length - 1) : (choice + d + choices.length) % choices.length);
    } else if (e.key === "Enter" && combo === input && choice >= 0) {
      e.preventDefault();
      pick(choice);
    } else if (e.key === "Escape" && combo === input) {
      e.preventDefault();
      close();
    }
  });
  root.addEventListener("click", (e) => {
    const opt = e.target.closest("[data-option]");
    if (opt && root.contains(opt)) { pick(Number(opt.dataset.option)); return; }
    const input = e.target.closest("[data-picker]");
    if (!input || input.disabled) return;
    if (combo === input) close();
    else { input.select(); show(input); }
  });
  return { close, isOpen: () => !!combo };
}
