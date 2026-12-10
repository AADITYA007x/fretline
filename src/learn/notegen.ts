// The note generator: a random note (and, if you like, a string) every few
// seconds for you to find on the neck, optionally getting faster. After a
// moment it can show where the note is, so you can check yourself.
import { escapeHtml, storage } from "../utils";
import { audio, scheduleClick } from "../tabs/pluck";
import { pcAt, STRING_NAMES } from "../theory/music";
import { neckSvg, type Mark } from "./neck";
import { markActive } from "./progress";
import type { Rng } from "./quiz";

export interface GenSettings {
  /** Which sharp/flat notes to add to the naturals. */
  extra: "none" | "sharps" | "flats" | "both";
  /** 0 = any string, not named; -1 = a random string, named; 1–6 = only that string. */
  string: number;
  /** Seconds per note at the start. */
  start: number;
  speedUp: boolean;
  /** Fastest it goes when speeding up. */
  fastest: number;
  /** Seconds taken off… */
  step: number;
  /** …every this many notes. */
  every: number;
  /** Show where the note is, halfway through its time. */
  reveal: boolean;
  click: boolean;
}

export const GEN_DEFAULTS: GenSettings = { extra: "none", string: -1, start: 4, speedUp: true, fastest: 1.5, step: 0.25, every: 8, reveal: true, click: true };
const KEY = "fretline:notegen";

const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
const NATURALS = [0, 2, 4, 5, 7, 9, 11];

export interface GenNote {
  pc: number;
  /** The name shown: sharps and flats both turn up, so you learn both. */
  name: string;
  /** 0 when no string is named. */
  string: number;
}

/** The next note: never the same note (or the same note + string) twice in a row. */
export function nextNote(s: GenSettings, rng: Rng, last?: GenNote): GenNote {
  for (let i = 0; ; i++) {
    const pcs = s.extra === "none" ? NATURALS : Array.from({ length: 12 }, (_, k) => k);
    const pc = pcs[Math.floor(rng() * pcs.length)];
    const string = s.string > 0 ? s.string : s.string < 0 ? 1 + Math.floor(rng() * 6) : 0;
    if (i < 50 && last && last.pc === pc) continue;
    const name = s.extra === "sharps" ? SHARP[pc] : s.extra === "flats" ? FLAT[pc] : rng() < 0.5 ? SHARP[pc] : FLAT[pc];
    return { pc, name, string };
  }
}

/** Seconds for note number n (0-based) with speeding up. */
export function secondsFor(s: GenSettings, n: number): number {
  if (!s.speedUp) return s.start;
  const steps = Math.floor(n / Math.max(1, s.every));
  return Math.max(Math.min(s.fastest, s.start), +(s.start - steps * s.step).toFixed(2));
}

function load(): GenSettings {
  const saved = storage.get<Partial<GenSettings> & { naturals?: boolean }>(KEY, {});
  // older setting: "naturals" on/off
  if (!saved.extra && saved.naturals === false) saved.extra = "both";
  delete saved.naturals;
  return { ...GEN_DEFAULTS, ...saved };
}

// --- Screen -----------------------------------------------------------------------------

let host: HTMLElement | null = null;
let settings = load();
let running = false;
let n = 0;
let current: GenNote | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let revealTimer: ReturnType<typeof setTimeout> | undefined;

const strName = (s: number) => (s === 6 ? "low E" : s === 1 ? "high e" : STRING_NAMES[s]);

function seg(name: keyof GenSettings, options: [string | number | boolean, string][]): string {
  return `<div class="seg ng-seg" role="group" data-k="${name}">${options.map(([v, l]) => `<button type="button" data-v="${String(v)}" aria-pressed="${settings[name] === v}">${escapeHtml(l)}</button>`).join("")}</div>`;
}

export function noteGenHtml(): string {
  return `<div class="ng">
  <div class="ng-stage" aria-live="polite">
    <div class="ng-note">—</div>
    <div class="ng-where muted">Tap Start</div>
    <div class="ng-bar"><i></i></div>
    <div class="ng-neck"></div>
  </div>
  <div class="ng-info muted"><span class="ng-speed"></span><span class="ng-count"></span></div>
  <button type="button" class="btn-primary ng-go">Start</button>
  <section class="lc ng-opts">
    <h2>Settings</h2>
    <label class="ng-label">Notes</label>${seg("extra", [["none", "Naturals only"], ["sharps", "+ Sharps ♯"], ["flats", "+ Flats ♭"], ["both", "+ Both"]])}
    <label class="ng-label">String</label>${seg("string", [[-1, "Random string, named"], [0, "Any string"]])}
    <label class="ng-label">…or only one string</label>${seg("string", [[6, "E"], [5, "A"], [4, "D"], [3, "G"], [2, "B"], [1, "e"]])}
    <label class="ng-label">Seconds per note</label>
    <div class="ng-row"><button type="button" class="ctl small" data-adj="start:-0.5">−</button><b class="ng-start">${settings.start}</b><button type="button" class="ctl small" data-adj="start:0.5">+</button></div>
    <label class="ng-label">Speed up</label>${seg("speedUp", [[true, "Yes: faster as you go"], [false, "No: steady"]])}
    <div class="ng-row ng-up" ${settings.speedUp ? "" : "hidden"}>
      <span>−${settings.step}s every</span>
      <button type="button" class="ctl small" data-adj="every:-2">−</button><b class="ng-every">${settings.every}</b><button type="button" class="ctl small" data-adj="every:2">+</button>
      <span>notes, down to</span>
      <button type="button" class="ctl small" data-adj="fastest:-0.25">−</button><b class="ng-fastest">${settings.fastest}</b><button type="button" class="ctl small" data-adj="fastest:0.25">+</button><span>s</span>
    </div>
    <label class="ng-label">Show where it is (halfway through)</label>${seg("reveal", [[true, "Yes"], [false, "No"]])}
    <label class="ng-label">Click on each new note</label>${seg("click", [[true, "Yes"], [false, "No"]])}
  </section>
  <p class="muted ng-how">How to use it: find each note before the next one comes, saying its name. With a string named, play it on that string; with "Any", find it on every string you can. The answer shows halfway, so you can check yourself.</p>
</div>`;
}

function $h<T extends HTMLElement = HTMLElement>(sel: string): T {
  return host!.querySelector<T>(sel)!;
}

function info(): void {
  if (!host) return;
  $h(".ng-speed").textContent = `${secondsFor(settings, n).toFixed(2).replace(/\.?0+$/, "")} s per note`;
  $h(".ng-count").textContent = running || n ? `${n} note${n === 1 ? "" : "s"}` : "";
  $h(".ng-start").textContent = String(settings.start);
  $h(".ng-every").textContent = String(settings.every);
  $h(".ng-fastest").textContent = String(settings.fastest);
  $h<HTMLElement>(".ng-up").hidden = !settings.speedUp;
  host.querySelectorAll<HTMLElement>(".ng-seg").forEach((g) => {
    const k = g.dataset.k as keyof GenSettings;
    g.querySelectorAll<HTMLButtonElement>("button").forEach((b) => b.setAttribute("aria-pressed", String(String(settings[k]) === b.dataset.v)));
  });
}

function revealNeck(g: GenNote): void {
  const strings = g.string ? [g.string] : [1, 2, 3, 4, 5, 6];
  const marks: Mark[] = [];
  for (const s of strings) for (let f = 0; f <= 12; f++) if (pcAt(s, f) === g.pc) marks.push({ s, f, label: g.name, role: "root" });
  $h(".ng-neck").innerHTML = neckSvg(marks, { to: 12, focus: g.string ? [g.string] : undefined });
}

async function tick(): Promise<void> {
  if (!running || !host) return;
  const secs = secondsFor(settings, n);
  current = nextNote(settings, Math.random, current);
  n++;
  $h(".ng-note").textContent = current.name;
  $h(".ng-where").textContent = current.string ? `on the ${strName(current.string)} string` : settings.string === 0 ? "anywhere: find all you can" : "";
  $h(".ng-neck").innerHTML = "";
  const bar = $h(".ng-bar i");
  bar.style.transition = "none";
  bar.style.width = "100%";
  void bar.offsetWidth;
  bar.style.transition = `width ${secs}s linear`;
  bar.style.width = "0%";
  info();
  if (settings.click) {
    const ac = await audio();
    scheduleClick(ac, ac.currentTime + 0.01, true, 0.5);
  }
  clearTimeout(revealTimer);
  const g = current;
  if (settings.reveal) revealTimer = setTimeout(() => running && current === g && revealNeck(g), (secs * 1000) / 2);
  timer = setTimeout(() => void tick(), secs * 1000);
}

export function stopNoteGen(): void {
  running = false;
  clearTimeout(timer);
  clearTimeout(revealTimer);
  if (!host) return;
  $h(".ng-go").textContent = "Start";
  const bar = $h(".ng-bar i");
  bar.style.transition = "none";
  bar.style.width = "0%";
}

export function attachNoteGen(el: HTMLElement): void {
  stopNoteGen();
  host = el;
  n = 0;
  current = undefined;
  info();
  el.addEventListener("click", (e) => {
    if (host !== el) return;
    const t = e.target as HTMLElement;
    if (t.closest(".ng-go")) {
      if (running) stopNoteGen();
      else {
        running = true;
        n = 0;
        $h(".ng-go").textContent = "Stop";
        $h(".ng-stage").scrollIntoView({ block: "start", behavior: "smooth" });
        markActive();
        void tick();
      }
      return;
    }
    const adj = t.closest<HTMLElement>("[data-adj]")?.dataset.adj;
    if (adj) {
      const [k, d] = adj.split(":") as [keyof GenSettings, string];
      const lim: Record<string, [number, number]> = { start: [1, 10], every: [2, 30], fastest: [0.75, 6] };
      const v = Math.round(((settings[k] as number) + Number(d)) * 100) / 100;
      (settings[k] as number) = Math.max(lim[k][0], Math.min(lim[k][1], v));
      storage.set(KEY, settings);
      info();
      return;
    }
    const b = t.closest<HTMLButtonElement>(".ng-seg button");
    if (b) {
      const k = b.closest<HTMLElement>(".ng-seg")!.dataset.k as keyof GenSettings;
      const raw = b.dataset.v!;
      (settings as unknown as Record<string, unknown>)[k] = raw === "true" ? true : raw === "false" ? false : /^-?\d/.test(raw) ? Number(raw) : raw;
      storage.set(KEY, settings);
      info();
    }
  });
}
