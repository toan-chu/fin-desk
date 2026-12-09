export const format = (text, params = {}) => text.replace(/\{(\w+)\}/g, (_, key) => params[key] ?? "");
export const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));
export const fold = (value) => String(value).normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
export const loader = '<span class="loader" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';

export function setSegment(group, key, value) {
  group.querySelectorAll(`[data-${key}]`).forEach((button, index) => {
    const active = button.dataset[key] === value;
    button.setAttribute("aria-pressed", String(active));
    if (active) group.style.setProperty("--selected", index);
  });
}
