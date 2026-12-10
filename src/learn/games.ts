// The app checks: only the kinds it can check reliably. Taps (quizzes,
// fretboard), ear games where the app plays and you tap, and single notes
// through the mic in a quiet room (with a tap fallback anywhere).
import { bus } from "../state";
import { $, escapeHtml, storage } from "../utils";
import { pushStep, removeStep } from "../ui/back";
import * as mic from "../tuner/engine";
import { detectPitch, freqToMidi } from "../tuner/pitch";
import { playGroups, playMidis, stopPluck } from "../tabs/pluck";
import { INTERVAL_LONG, pcAt, pcName, pretty, STRING_NAMES, chordPcs, type IntervalName, INTERVALS } from "../theory/music";
import { earProgression, earHome } from "./ear";
import { neckSvg, type Mark } from "./neck";
import { GENERATORS, NATURAL_PCS, pickFresh, pickTarget, type Question, type Target } from "./quiz";
import type { GameSpec } from "./types";
import { stopTrainer } from "./trainer";

const short = (pc: number) => pretty(pcName(pc));
const strName = (s: number) => (s === 6 ? "low E" : s === 1 ? "high e" : STRING_NAMES[s]);

// --- The game screen ------------------------------------------------------------------

interface Run {
  spec: GameSpec;
  title: string;
  /** Called with passed or not when the game ends. */
  done: (passed: boolean) => void;
  n: number;
  right: number;
  /** Per-question timer. */
  qTimer?: ReturnType<typeof setTimeout>;
  qStart: number;
  over: boolean;
  /** How often each question / spot was asked in this game (none more than twice). */
  seen: Map<string, number>;
  last: string | null;
}

let run: Run | null = null;
let micOurs = false;
let useMic = storage.get<boolean>("fretline:learn-mic", true);

function body(): HTMLElement {
  return $("game-body");
}

function total(spec: GameSpec): number {
  return spec.type === "find-all" ? spec.rounds : spec.count;
}

function need(spec: GameSpec): number {
  return spec.type === "find-all" ? spec.rounds : spec.pass;
}

function head(): void {
  if (!run) return;
  $("game-count").textContent = `${Math.min(run.n + 1, total(run.spec))} / ${total(run.spec)}`;
  $("game-score").textContent = `${run.right} right · need ${need(run.spec)}`;
}

function timerBar(seconds: number | null): void {
  const bar = $("game-timer");
  bar.hidden = seconds === null;
  if (seconds === null) return;
  const fill = bar.firstElementChild as HTMLElement;
  fill.style.transition = "none";
  fill.style.width = "100%";
  void fill.offsetWidth;
  fill.style.transition = `width ${seconds}s linear`;
  fill.style.width = "0%";
}

export function openGame(spec: GameSpec, title: string, done: (passed: boolean) => void): void {
  stopTrainer();
  run = { spec, title, done, n: 0, right: 0, qStart: 0, over: false, seen: new Map(), last: null };
  $("game-title").textContent = title;
  $("learn-game").hidden = false;
  document.documentElement.classList.add("in-game");
  pushStep("game", () => closeGame(false));
  next();
}

export function closeGame(fromCode = true): void {
  if (run?.qTimer) clearTimeout(run.qTimer);
  run = null;
  releaseMic();
  stopPluck();
  $("learn-game").hidden = true;
  document.documentElement.classList.remove("in-game");
  if (fromCode) removeStep("game");
}

function next(): void {
  if (!run) return;
  if (run.qTimer) clearTimeout(run.qTimer);
  const t = total(run.spec);
  // can't pass any more, or all asked: finish
  const left = t - run.n;
  if (run.n >= t || run.right + left < need(run.spec)) return finish();
  head();
  switch (run.spec.type) {
    case "quiz":
      return quizQ(run.spec);
    case "name-fret":
      return nameFretQ(run.spec);
    case "find-all":
      return findAllQ(run.spec);
    case "play-note":
      return playNoteQ(run.spec);
    case "ear":
      return earQ(run.spec);
  }
}

function answered(ok: boolean, wait = ok ? 700 : 1400): void {
  if (!run) return;
  if (run.qTimer) clearTimeout(run.qTimer);
  run.n++;
  if (ok) run.right++;
  head();
  const r = run;
  setTimeout(() => {
    if (run === r) next();
  }, wait);
}

function finish(): void {
  if (!run) return;
  const r = run;
  r.over = true;
  releaseMic();
  timerBar(null);
  const passed = r.right >= need(r.spec);
  body().innerHTML = `<div class="game-end ${passed ? "pass" : "fail"}">
  <div class="game-big">${passed ? "Passed" : "Not yet"}</div>
  <p>${r.right} of ${total(r.spec)} right${passed ? "." : ` (needed ${need(r.spec)}). Read the lesson again or slow down, then retry. Nothing is lost.`}</p>
  <div class="game-end-actions">
    <button type="button" class="btn-secondary" id="game-again">Try again</button>
    <button type="button" class="btn-primary" id="game-close-2">${passed ? "Done" : "Back to the lesson"}</button>
  </div>
</div>`;
  $("game-count").textContent = "";
  $("game-score").textContent = "";
  r.done(passed);
  $("game-again").addEventListener("click", () => openGame(r.spec, r.title, r.done));
  $("game-close-2").addEventListener("click", () => closeGame());
}

// --- Quiz --------------------------------------------------------------------------------

function quizQ(spec: Extract<GameSpec, { type: "quiz" }>): void {
  const make = () => (GENERATORS[spec.gens[Math.floor(Math.random() * spec.gens.length)]] ?? GENERATORS["step-up"])(Math.random);
  const q: Question = fresh(make, (x) => x.prompt);
  timerBar(null);
  body().innerHTML = `<p class="game-q">${escapeHtml(q.prompt)}</p>
<div class="game-choices">${q.choices.map((c, i) => `<button type="button" class="game-choice" data-i="${i}">${escapeHtml(c)}</button>`).join("")}</div>
<p class="game-why" hidden></p>`;
  body()
    .querySelectorAll<HTMLButtonElement>(".game-choice")
    .forEach((b) =>
      b.addEventListener("click", () => {
        if (b.disabled) return;
        const i = Number(b.dataset.i);
        const ok = i === q.answer;
        body().querySelectorAll<HTMLButtonElement>(".game-choice").forEach((x, k) => {
          x.disabled = true;
          if (k === q.answer) x.classList.add("good");
          else if (k === i) x.classList.add("bad");
        });
        const why = body().querySelector<HTMLElement>(".game-why")!;
        why.hidden = false;
        why.textContent = (ok ? "Right. " : "Not quite. ") + q.explain;
        if (ok) answered(true, 1100);
        else {
          run!.n++;
          head();
          const nb = document.createElement("button");
          nb.type = "button";
          nb.className = "btn-primary game-next";
          nb.textContent = "Next";
          nb.addEventListener("click", () => next());
          body().appendChild(nb);
        }
      }),
    );
}

// --- Name the fret ------------------------------------------------------------------------

/** A question not asked yet if possible; never more than twice, never twice in a row. */
function fresh<T>(make: () => T, key: (t: T) => string): T {
  const t = pickFresh(make, key, run!.seen, run!.last);
  run!.last = key(t);
  return t;
}

function noteButtons(naturals: boolean): string {
  const pcs = naturals ? NATURAL_PCS : Array.from({ length: 12 }, (_, i) => i);
  return `<div class="game-notes${naturals ? " naturals" : ""}">${pcs.map((pc) => `<button type="button" class="game-note" data-pc="${pc}">${short(pc)}</button>`).join("")}</div>`;
}

function nameFretQ(spec: Extract<GameSpec, { type: "name-fret" }>): void {
  const t = fresh(() => pickTarget(spec.strings, spec.to, !!spec.naturals), (x) => `${x.s}:${x.f}`);
  const marks: Mark[] = [{ s: t.s, f: t.f, role: "root", label: "?" }];
  body().innerHTML = `<p class="game-q">Which note is this? <span class="muted">(${strName(t.s)} string, fret ${t.f})</span></p>
<div class="game-neck">${neckSvg(marks, { to: Math.max(12, spec.to), focus: spec.strings })}</div>
${noteButtons(!!spec.naturals)}
<p class="game-why" hidden></p>`;
  run!.qStart = performance.now();
  timerBar(spec.seconds);
  let settled = false;
  run!.qTimer = setTimeout(() => {
    if (settled || !run) return;
    settled = true;
    show(false, `Time's up: it's ${short(t.pc)}.`);
    answered(false);
  }, spec.seconds * 1000);
  const show = (ok: boolean, text: string) => {
    const why = body().querySelector<HTMLElement>(".game-why")!;
    why.hidden = false;
    why.textContent = text;
    why.className = `game-why ${ok ? "good" : "bad"}`;
    body().querySelectorAll<HTMLButtonElement>(".game-note").forEach((b) => {
      b.disabled = true;
      if (Number(b.dataset.pc) === t.pc) b.classList.add("good");
    });
  };
  body()
    .querySelectorAll<HTMLButtonElement>(".game-note")
    .forEach((b) =>
      b.addEventListener("click", () => {
        if (settled) return;
        settled = true;
        const ok = Number(b.dataset.pc) === t.pc;
        if (!ok) b.classList.add("bad");
        show(ok, ok ? "Right." : `It's ${short(t.pc)}.`);
        answered(ok);
      }),
    );
}

// --- Find every place ------------------------------------------------------------------------

function findAllQ(spec: Extract<GameSpec, { type: "find-all" }>): void {
  const t = fresh(() => pickTarget([6, 5], 11, !!spec.naturals), (x) => String(x.pc));
  const want = new Set<string>();
  for (const s of spec.strings) for (let f = 0; f <= spec.to; f++) if (pcAt(s, f) === t.pc) want.add(`${s}:${f}`);
  const found = new Set<string>();
  let wrong = 0;
  let settled = false;
  const draw = (extra: Mark[] = []) => {
    const marks: Mark[] = [...[...found].map((k) => ({ s: Number(k.split(":")[0]), f: Number(k.split(":")[1]), label: short(t.pc), role: "good" as const })), ...extra];
    body().querySelector(".game-neck")!.innerHTML = neckSvg(marks, { to: spec.to, tappable: true, strings: spec.strings });
  };
  body().innerHTML = `<p class="game-q">Tap every <b>${short(t.pc)}</b> up to fret ${spec.to} <span class="muted">(${want.size} places)</span></p>
<div class="game-neck"></div>
<p class="game-why muted">Found 0 of ${want.size}</p>`;
  draw();
  timerBar(spec.seconds);
  const end = (ok: boolean, text: string) => {
    settled = true;
    const missing = [...want].filter((k) => !found.has(k)).map((k) => ({ s: Number(k.split(":")[0]), f: Number(k.split(":")[1]), label: short(t.pc), role: "faint" as const }));
    draw(missing);
    const why = body().querySelector<HTMLElement>(".game-why")!;
    why.className = `game-why ${ok ? "good" : "bad"}`;
    why.textContent = text;
    answered(ok, 1600);
  };
  run!.qTimer = setTimeout(() => {
    if (!settled) end(false, `Time's up: ${found.size} of ${want.size} found (the faint ones are the rest).`);
  }, spec.seconds * 1000);
  body().querySelector(".game-neck")!.addEventListener("click", (e) => {
    if (settled) return;
    const hit = (e.target as Element).closest<SVGElement>("[data-s][data-f]");
    if (!hit) return;
    const key = `${hit.getAttribute("data-s")}:${hit.getAttribute("data-f")}`;
    if (found.has(key)) return;
    if (want.has(key)) {
      found.add(key);
      draw();
      body().querySelector<HTMLElement>(".game-why")!.textContent = `Found ${found.size} of ${want.size}`;
      if (found.size === want.size) end(wrong === 0, wrong === 0 ? "All found." : `All found, but ${wrong} wrong tap${wrong > 1 ? "s" : ""}.`);
    } else {
      wrong++;
      const [s, f] = key.split(":").map(Number);
      body().querySelector<HTMLElement>(".game-why")!.textContent = `That's ${short(pcAt(s, f))}. Found ${found.size} of ${want.size}`;
    }
  });
}

// --- Play the note ------------------------------------------------------------------------

function playNoteQ(spec: Extract<GameSpec, { type: "play-note" }>): void {
  // keyed by note name: the same note twice in a row could be "heard" from the last one still ringing
  const t = fresh(() => pickTarget(spec.strings, spec.to, !!spec.naturals), (x) => String(x.pc));
  let settled = false;
  body().innerHTML = `<p class="game-q">Play <b class="game-target">${short(t.pc)}</b> on the <b>${strName(t.s)}</b> string</p>
<div class="seg game-how" role="group" aria-label="How to answer">
  <button type="button" data-v="mic" aria-pressed="${useMic}">Play it (mic)</button>
  <button type="button" data-v="tap" aria-pressed="${!useMic}">Tap the fret</button>
</div>
<div class="game-mic" ${useMic ? "" : "hidden"}><span class="level"><i id="game-level"></i></span><p class="muted">Quiet room, phone near the guitar. It checks the note's name, not which string, so use the string it asks for.</p></div>
<div class="game-neck" ${useMic ? "hidden" : ""}>${neckSvg([], { to: spec.to, tappable: true, strings: [t.s], focus: [t.s] })}</div>
<p class="game-why muted"></p>`;
  timerBar(spec.seconds);
  const why = () => body().querySelector<HTMLElement>(".game-why")!;
  const end = (ok: boolean, text: string) => {
    if (settled) return;
    settled = true;
    mic.onFrame(null);
    why().className = `game-why ${ok ? "good" : "bad"}`;
    why().textContent = text;
    answered(ok, ok ? 900 : 1600);
  };
  run!.qTimer = setTimeout(() => end(false, `Time's up. ${short(t.pc)} on the ${strName(t.s)} string is fret ${fretsOf(t.s, t.pc, spec.to).join(" or ")}.`), spec.seconds * 1000);
  body().querySelector(".game-how")!.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-v]");
    if (!b) return;
    useMic = b.dataset.v === "mic";
    storage.set("fretline:learn-mic", useMic);
    body().querySelectorAll<HTMLButtonElement>(".game-how button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    body().querySelector<HTMLElement>(".game-mic")!.hidden = !useMic;
    body().querySelector<HTMLElement>(".game-neck")!.hidden = useMic;
    if (useMic) void listenFor(t, end, why);
    else mic.onFrame(null);
  });
  body().querySelector(".game-neck")!.addEventListener("click", (e) => {
    const hit = (e.target as Element).closest<SVGElement>("[data-s][data-f]");
    if (!hit || settled) return;
    const s = Number(hit.getAttribute("data-s"));
    const f = Number(hit.getAttribute("data-f"));
    const ok = s === t.s && pcAt(s, f) === t.pc;
    end(ok, ok ? "Right." : `That's ${short(pcAt(s, f))}. ${short(t.pc)} is fret ${fretsOf(t.s, t.pc, spec.to).join(" or ")}.`);
  });
  if (useMic) void listenFor(t, end, why);
}

function fretsOf(s: number, pc: number, to: number): number[] {
  const out: number[] = [];
  for (let f = 0; f <= to; f++) if (pcAt(s, f) === pc) out.push(f);
  return out;
}

async function listenFor(t: Target, end: (ok: boolean, text: string) => void, why: () => HTMLElement): Promise<void> {
  try {
    if (!mic.isListening()) {
      await mic.startListening();
      micOurs = true;
    }
  } catch {
    bus.emit("toast", "Can't use the mic: allow it in Android settings, or tap the fret instead");
    return;
  }
  // Only a fresh pluck counts: a note still ringing from the last question
  // (or from before) mustn't answer this one.
  let lastLevel = -1;
  let quietest = Infinity;
  let onsetAt = 0;
  let agree = 0;
  let lastPc = -1;
  const from = performance.now() + 250;
  mic.onFrame((frame, sampleRate, level) => {
    const meter = document.getElementById("game-level");
    meter?.style.setProperty("--level", String(Math.min(1, level * 12)));
    const now = performance.now();
    if (now < from || lastLevel < 0) {
      lastLevel = level;
      quietest = level;
      return;
    }
    quietest = Math.min(quietest, level);
    if (level > 0.012 && (level > lastLevel * 1.7 || level > quietest * 3)) {
      if (!onsetAt) onsetAt = now;
      quietest = level;
    }
    lastLevel = level;
    if (!onsetAt || now - onsetAt < 80 || level < 0.006) return;
    const p = detectPitch(frame, { sampleRate, minFreq: 70, maxFreq: 1400 });
    if (!p || p.clarity < 0.8) return;
    const midi = freqToMidi(p.freq);
    const near = Math.round(midi);
    if (Math.abs(midi - near) > 0.4) return; // between notes: out of tune or still settling
    const pc = ((near % 12) + 12) % 12;
    agree = pc === lastPc ? agree + 1 : 1;
    lastPc = pc;
    if (agree < 2) return;
    if (pc === t.pc) end(true, `Heard ${short(pc)}. Right.`);
    else if (now - onsetAt > 250) {
      why().className = "game-why bad";
      why().textContent = `Heard ${short(pc)}: try again.`;
      onsetAt = 0;
    }
  });
}

function releaseMic(): void {
  mic.onFrame(null);
  if (micOurs) mic.stopListening();
  micOurs = false;
}

// --- Ear games ----------------------------------------------------------------------------

const QUALITY: Record<string, string> = { "": "Major", m: "Minor", "7": "Dominant 7 (like G7)", maj7: "Major 7", m7: "Minor 7" };

function earQ(spec: Extract<GameSpec, { type: "ear" }>): void {
  let midis: number[] = [];
  let together = false;
  let right = "";
  let choices: string[] = [];
  let explain = "";
  let groups: number[][] | null = null;
  let prompt = "";
  if (spec.mode === "high-low") {
    const a = 52 + Math.floor(Math.random() * 20);
    const r = Math.random();
    const d = r < 0.15 ? 0 : (r < 0.57 ? 1 : -1) * (1 + Math.floor(Math.random() * 4));
    midis = [a, a + d];
    choices = ["Higher", "Lower", "Same"];
    right = d > 0 ? "Higher" : d < 0 ? "Lower" : "Same";
    explain = d === 0 ? "Both notes were the same." : `The second note was ${Math.abs(d)} fret${Math.abs(d) > 1 ? "s" : ""} ${d > 0 ? "higher" : "lower"}.`;
  } else if (spec.mode === "interval") {
    const set = (spec.set ?? ["m3", "M3"]) as IntervalName[];
    const i = set[Math.floor(Math.random() * set.length)];
    const root = 50 + Math.floor(Math.random() * 14);
    midis = [root, root + INTERVALS[i].semis];
    choices = set.map((x) => INTERVAL_LONG[x]);
    right = INTERVAL_LONG[i];
    explain = `${INTERVAL_LONG[i]}: ${INTERVALS[i].semis} frets apart.`;
  } else if (spec.mode === "home" || spec.mode === "progression") {
    const q = spec.mode === "home" ? earHome(Math.random) : earProgression(Math.random, spec.set?.includes("bass") ?? false);
    groups = q.groups;
    choices = q.choices;
    right = q.choices[q.answer];
    explain = q.explain;
    prompt = q.prompt;
  } else {
    const set = spec.set ?? ["", "m"];
    const kind = set[Math.floor(Math.random() * set.length)];
    const rootPc = Math.floor(Math.random() * 12);
    const pcs = chordPcs(pcName(rootPc).split("/")[0] + kind);
    const base = 48 + rootPc;
    midis = pcs.map((pc) => {
      let m = base + ((pc - rootPc + 12) % 12);
      if (m < base) m += 12;
      return m;
    });
    together = true;
    choices = set.map((k) => QUALITY[k] ?? k);
    right = QUALITY[kind] ?? kind;
    explain = `It was ${right.toLowerCase()}.`;
  }
  body().innerHTML = `<p class="game-q">${prompt ? escapeHtml(prompt) : spec.mode === "high-low" ? "Is the second note higher, lower or the same?" : spec.mode === "interval" ? "Which interval is it?" : "Which kind of chord is it?"}</p>
<button type="button" class="btn-secondary game-replay">▶ Play again</button>
<div class="game-choices">${choices.map((c) => `<button type="button" class="game-choice" data-c="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}</div>
<p class="game-why" hidden></p>`;
  timerBar(null);
  const play = () => void (groups ? playGroups(groups, 0.95) : playMidis(midis, 0.75, together));
  play();
  body().querySelector(".game-replay")!.addEventListener("click", play);
  let settled = false;
  body()
    .querySelectorAll<HTMLButtonElement>(".game-choice")
    .forEach((b) =>
      b.addEventListener("click", () => {
        if (settled) return;
        settled = true;
        const ok = b.dataset.c === right;
        body().querySelectorAll<HTMLButtonElement>(".game-choice").forEach((x) => {
          x.disabled = true;
          if (x.dataset.c === right) x.classList.add("good");
          else if (x === b) x.classList.add("bad");
        });
        const why = body().querySelector<HTMLElement>(".game-why")!;
        why.hidden = false;
        why.textContent = (ok ? "Right. " : "Not quite. ") + explain;
        if (ok) answered(true, 1000);
        else {
          run!.n++;
          head();
          const nb = document.createElement("button");
          nb.type = "button";
          nb.className = "btn-primary game-next";
          nb.textContent = "Next";
          nb.addEventListener("click", () => next());
          body().appendChild(nb);
        }
      }),
    );
}

export function initGames(): void {
  $("game-close").addEventListener("click", () => closeGame());
}

export function gameOpen(): boolean {
  return !!run && !run.over;
}
