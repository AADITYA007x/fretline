// Dropdowns in the app's own colours. Android draws a native <select> list
// in the phone's style (white, out of theme), so each select gets a button
// that shows its choice and opens a Fretline sheet with the options. The
// select stays (invisible) and keeps doing the work: picking an option sets
// its value and sends "change", exactly like before.
import { escapeHtml } from "../utils";
import { closeSheet, openSheet } from "./sheets";

const linked = new Map<HTMLSelectElement, HTMLButtonElement>();
let current: HTMLSelectElement | null = null;

function label(sel: HTMLSelectElement): string {
  return sel.selectedOptions[0]?.textContent?.trim() || "—";
}

function refresh(): void {
  for (const [sel, btn] of linked) {
    const full = label(sel);
    // narrow button: just the first part ("1 · 0:02" → "1")
    const text = btn.clientWidth > 0 && btn.clientWidth < 92 ? full.split(" · ")[0] : full;
    const span = btn.firstElementChild as HTMLElement;
    if (span.textContent !== text) span.textContent = text;
    btn.disabled = sel.disabled || sel.options.length === 0;
    btn.hidden = sel.hidden;
  }
}

function open(sel: HTMLSelectElement): void {
  current = sel;
  document.getElementById("pick-title")!.textContent = sel.getAttribute("aria-label") ?? "Choose";
  const list = document.getElementById("pick-list")!;
  list.innerHTML = [...sel.options]
    .map((o, i) => `<button type="button" class="sort-opt" data-i="${i}" aria-pressed="${o.selected}"${o.disabled ? " disabled" : ""}>${escapeHtml(o.textContent ?? "")}</button>`)
    .join("");
  openSheet("pick-sheet", () => (current = null));
  list.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: "center" });
}

/** Give these selects a themed button and picker. */
export function themeSelects(ids: string[]): void {
  for (const id of ids) {
    const sel = document.getElementById(id) as HTMLSelectElement | null;
    if (!sel || linked.has(sel)) continue;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `sel-btn ${sel.className}`;
    btn.setAttribute("aria-label", sel.getAttribute("aria-label") ?? "Choose");
    btn.innerHTML = `<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5" /></svg>`;
    btn.addEventListener("click", () => open(sel));
    sel.classList.add("sel-native");
    sel.tabIndex = -1;
    sel.after(btn);
    sel.addEventListener("change", refresh);
    linked.set(sel, btn);
  }
  refresh();
}

export function initSelects(): void {
  document.getElementById("pick-list")!.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-i]");
    if (!b || !current) return;
    const sel = current;
    sel.selectedIndex = Number(b.dataset.i);
    closeSheet();
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    refresh();
  });
  // values set from code (no "change" event) still show
  setInterval(refresh, 250);
}
