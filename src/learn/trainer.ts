// The speed helper in a lesson: a click with a count-in, beat 1 higher,
// optional in-between clicks, and a speed ladder: Auto goes up a step every
// few bars up to the goal; Manual goes up when you tap Clean. Missed twice in
// a row drops it back 8 BPM. Clicks are scheduled ahead on the audio clock.
import { audio, scheduleClick } from "../tabs/pluck";
import { escapeHtml } from "../utils";
import { stopMetronome, metronomeRunning } from "../tuner/metronome";
import { bestBpm, markActive, recordBpm } from "./progress";
import type { TrainerPreset } from "./types";

interface State {
  lessonId: string;
  preset: TrainerPreset;
  bpm: number;
  sub: number;
  auto: boolean;
  running: boolean;
  /** Beats scheduled so far (count-in included). */
  count: number;
  nextAt: number;
  /** Bars played at this speed (after the count-in). */
  barsHere: number;
  misses: number;
  host: HTMLElement;
}

let st: State | null = null;
let ac: AudioContext | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
let raf = 0;
const shown: { at: number; beat: number; countIn: boolean; bar: number }[] = [];

const SUBS: [number, string][] = [
  [1, "Beats"],
  [2, "½"],
  [3, "⅓"],
  [4, "¼"],
];

export function trainerHtml(lessonId: string, p: TrainerPreset): string {
  const best = bestBpm(lessonId);
  const sub = p.sub ?? 1;
  return `<div class="tr" data-lesson="${escapeHtml(lessonId)}">
  <div class="tr-top">
    <button type="button" class="ctl small tr-down" aria-label="Slower">−</button>
    <div class="tr-bpm"><b class="tr-bpm-v">${p.start}</b><span>BPM</span></div>
    <button type="button" class="ctl small tr-up" aria-label="Faster">+</button>
  </div>
  <div class="tr-meta"><span>Start ${p.start}</span><span>Goal <b>${p.goal}</b></span><span class="tr-best">${best ? `Best clean <b>${best}</b>` : "No best yet"}</span></div>
  <div class="tr-dots" aria-hidden="true">${Array.from({ length: p.beats ?? 4 }, (_, i) => `<i class="${i === 0 ? "first" : ""}"></i>`).join("")}</div>
  <p class="tr-say muted">Tap Start: 4 clicks count you in, then play on the next 1.</p>
  <div class="seg tr-sub" role="group" aria-label="Clicks per beat">${SUBS.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === sub}">${l}</button>`).join("")}</div>
  <div class="seg tr-mode" role="group" aria-label="Speed ladder">
    <button type="button" data-v="manual" aria-pressed="true">Manual: you tap Clean</button>
    <button type="button" data-v="auto" aria-pressed="false">Auto: +${p.step ?? 4} every ${p.bars ?? 4} bars</button>
  </div>
  <div class="tr-actions">
    <button type="button" class="btn-primary tr-go">Start</button>
    <button type="button" class="btn-secondary tr-clean" disabled>Clean ✓ (+${p.step ?? 4})</button>
    <button type="button" class="btn-secondary tr-miss" disabled>Missed</button>
  </div>
</div>`;
}

function el<T extends HTMLElement = HTMLElement>(sel: string): T {
  return st!.host.querySelector<T>(sel)!;
}

function render(): void {
  if (!st) return;
  el(".tr-bpm-v").textContent = String(st.bpm);
  el(".tr-go").textContent = st.running ? "Stop" : "Start";
  (el(".tr-clean") as HTMLButtonElement).disabled = !st.running || st.auto;
  (el(".tr-miss") as HTMLButtonElement).disabled = !st.running;
  st.host.querySelectorAll<HTMLButtonElement>(".tr-sub button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.v) === st!.sub)));
  st.host.querySelectorAll<HTMLButtonElement>(".tr-mode button").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.v === "auto") === st!.auto)));
  const best = bestBpm(st.lessonId);
  el(".tr-best").innerHTML = best ? `Best clean <b>${best}</b>` : "No best yet";
}

function say(text: string): void {
  if (st) el(".tr-say").textContent = text;
}

function beats(): number {
  return st?.preset.beats ?? 4;
}

function setBpm(v: number): void {
  if (!st) return;
  st.bpm = Math.max(30, Math.min(220, Math.round(v)));
  st.barsHere = 0;
  render();
}

function schedule(): void {
  if (!st || !ac || !st.running) return;
  const b = beats();
  while (st.nextAt < ac.currentTime + 0.15) {
    const period = 60 / st.bpm;
    const countIn = st.count < b;
    const beat = st.count % b;
    scheduleClick(ac, st.nextAt, beat === 0 && !countIn, countIn ? 0.55 : 0.75);
    if (!countIn) for (let k = 1; k < st.sub; k++) scheduleClick(ac, st.nextAt + (period * k) / st.sub, false, 0.22);
    shown.push({ at: st.nextAt, beat, countIn, bar: Math.floor(st.count / b) });
    st.nextAt += period;
    st.count++;
    // a bar finished (not the count-in): maybe go up in auto mode
    if (!countIn && st.count % b === 0) {
      st.barsHere++;
      const bars = st.preset.bars ?? 4;
      if (st.auto && st.barsHere >= bars && st.bpm < st.preset.goal) {
        st.bpm = Math.min(st.preset.goal, st.bpm + (st.preset.step ?? 4));
        st.barsHere = 0;
        const at = st.nextAt;
        setTimeout(() => {
          render();
          say(`Up to ${st?.bpm} BPM`);
        }, Math.max(0, (at - ac.currentTime) * 1000));
      }
    }
  }
}

function lights(): void {
  raf = requestAnimationFrame(lights);
  if (!ac || !st) return;
  let cur: (typeof shown)[number] | null = null;
  while (shown.length && shown[0].at <= ac.currentTime) cur = shown.shift()!;
  if (!cur) return;
  st.host.querySelectorAll<HTMLElement>(".tr-dots i").forEach((d, i) => {
    d.classList.toggle("on", i === cur!.beat);
    d.classList.toggle("count", cur!.countIn);
  });
  if (cur.countIn) say(`Count-in: ${cur.beat + 1}…`);
  else if (cur.beat === 0 && cur.bar === 1) say(st.auto ? `Play! Going up ${st.preset.step ?? 4} every ${st.preset.bars ?? 4} bars until ${st.preset.goal}.` : "Play! Tap Clean when it was clean, Missed when it wasn't.");
}

async function start(): Promise<void> {
  if (!st) return;
  if (metronomeRunning()) stopMetronome();
  ac = await audio();
  st.running = true;
  st.count = 0;
  st.barsHere = 0;
  st.misses = 0;
  shown.length = 0;
  st.nextAt = ac.currentTime + 0.12;
  schedule();
  clearInterval(timer);
  timer = setInterval(schedule, 25);
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(lights);
  markActive();
  render();
}

export function stopTrainer(): void {
  clearInterval(timer);
  cancelAnimationFrame(raf);
  shown.length = 0;
  if (!st) return;
  st.running = false;
  st.host.querySelectorAll<HTMLElement>(".tr-dots i").forEach((d) => d.classList.remove("on", "count"));
  render();
}

/** Hook up a trainer rendered with trainerHtml (one at a time). */
export function attachTrainer(host: HTMLElement, lessonId: string, preset: TrainerPreset): void {
  stopTrainer();
  st = { lessonId, preset, bpm: preset.start, sub: preset.sub ?? 1, auto: false, running: false, count: 0, nextAt: 0, barsHere: 0, misses: 0, host };
  render();
  host.addEventListener("click", (e) => {
    if (!st || st.host !== host) return;
    const t = e.target as HTMLElement;
    if (t.closest(".tr-go")) {
      if (st.running) stopTrainer();
      else void start();
    } else if (t.closest(".tr-up")) setBpm(st.bpm + 1);
    else if (t.closest(".tr-down")) setBpm(st.bpm - 1);
    else if (t.closest(".tr-clean")) {
      recordBpm(st.lessonId, st.bpm);
      st.misses = 0;
      setBpm(st.bpm + (st.preset.step ?? 4));
      say(`Clean at ${st.bpm - (st.preset.step ?? 4)}: now ${st.bpm}.${st.bpm > st.preset.goal ? " You're past the goal!" : ""}`);
    } else if (t.closest(".tr-miss")) {
      st.misses++;
      if (st.misses >= 2) {
        st.misses = 0;
        setBpm(st.bpm - 8);
        say(`Missed twice: down to ${st.bpm}. Get it clean here first.`);
      } else say("Missed once. Again at this speed.");
    } else {
      const sub = t.closest<HTMLButtonElement>(".tr-sub button");
      if (sub) {
        st.sub = Number(sub.dataset.v);
        render();
      }
      const mode = t.closest<HTMLButtonElement>(".tr-mode button");
      if (mode) {
        st.auto = mode.dataset.v === "auto";
        st.barsHere = 0;
        render();
      }
    }
  });
}

export function trainerRunning(): boolean {
  return !!st?.running;
}
