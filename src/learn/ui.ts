// The Learn tab: modules as cards → chapters → lessons. A lesson is a stack
// of cards: goal, read, watch, the exercise (steps you can tick as you
// follow along), the speed helper, common mistakes, and "Tick only if".
import { bus } from "../state";
import { $, escapeHtml, storage } from "../utils";
import { pushStep, removeStep } from "../ui/back";
import { playMidis } from "../tabs/pluck";
import { chordBoxSvg } from "../tabs/chords";
import { fromBook, pretty } from "../theory/music";
import { allLessons, COURSE, findLesson, findModule, type Located } from "./course";
import { YT } from "./content/youtube";
import { closeGame, initGames, openGame } from "./games";
import { neckSvg } from "./neck";
import { dueReviews, isDone, learnState, learnStreak, markActive, reviewDue, reviewResult, setDone, stepsDone, toggleStep } from "./progress";
import { attachTrainer, stopTrainer, trainerHtml } from "./trainer";
import { attachNoteGen, noteGenHtml, stopNoteGen } from "./notegen";
import type { Block, GameSpec, Lesson, Module } from "./types";

const LAST = "fretline:learn-last";
let page: { kind: "home" } | { kind: "module"; id: string } | { kind: "lesson"; id: string } | { kind: "notegen"; from?: string } = { kind: "home" };
let listens: Block[] = [];

// --- Text ------------------------------------------------------------------------------------

function inline(s: string): string {
  return escapeHtml(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
}

/** Paragraphs, with consecutive "- " / "1. " strings grouped into lists. */
function blocksHtml(blocks: Block[]): string {
  const out: string[] = [];
  let list: { tag: "ul" | "ol"; items: string[] } | null = null;
  const flush = () => {
    if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${i}</li>`).join("")}</${list.tag}>`);
    list = null;
  };
  for (const b of blocks) {
    if (typeof b === "string") {
      const bullet = /^- (.*)$/s.exec(b);
      const num = /^\d+\. (.*)$/s.exec(b);
      if (bullet || num) {
        const tag = bullet ? "ul" : "ol";
        if (!list || list.tag !== tag) {
          flush();
          list = { tag, items: [] };
        }
        list.items.push(inline((bullet ?? num)![1]));
        continue;
      }
      flush();
      out.push(`<p>${inline(b)}</p>`);
      continue;
    }
    flush();
    if ("neck" in b) out.push(`<figure class="ln-fig"><div class="ln-neck">${neckSvg(b.neck, { from: b.from, to: b.to, focus: b.focus })}</div>${b.caption ? `<figcaption>${inline(b.caption)}</figcaption>` : ""}</figure>`);
    else if ("chords" in b)
      out.push(`<div class="ln-chords">${b.chords.map((c) => `<figure class="ln-chord"><figcaption>${escapeHtml(pretty(c.name))}</figcaption>${chordBoxSvg(fromBook(c.frets))}<span class="muted">${escapeHtml(c.caption ?? c.frets.split("").join(" "))}</span></figure>`).join("")}</div>`);
    else if ("notes" in b)
      out.push(`<figure class="ln-fig"><div class="ln-notes">${b.notes.map((n, i) => `<span class="${b.mark?.includes(i) ? "hl" : ""}">${escapeHtml(n)}</span>`).join("")}</div>${b.caption ? `<figcaption>${inline(b.caption)}</figcaption>` : ""}</figure>`);
    else if ("table" in b) out.push(`<div class="ln-table-wrap"><table class="ln-table"><thead><tr>${b.table[0].map((h) => `<th>${inline(h)}</th>`).join("")}</tr></thead><tbody>${b.table.slice(1).map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    else if ("tip" in b) out.push(`<p class="ln-tip">${inline(b.tip)}</p>`);
    else if ("memorize" in b) out.push(`<aside class="ln-key mem"><span class="ln-tag">Memorize</span><p>${inline(b.memorize)}</p>${b.items ? `<ul>${b.items.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>` : ""}</aside>`);
    else if ("note" in b) out.push(`<aside class="ln-key take"><span class="ln-tag">Take note</span><p>${inline(b.note)}</p>${b.items ? `<ul>${b.items.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>` : ""}</aside>`);
    else if ("example" in b) out.push(`<aside class="ln-ex"><span class="ln-tag">Worked example</span><p><b>${inline(b.example)}</b></p><ol>${b.lines.map((l) => `<li>${inline(l)}</li>`).join("")}</ol></aside>`);
    else if ("tool" in b) out.push(`<button type="button" class="tool-card" data-tool="${b.tool}"><span class="tool-icon" aria-hidden="true">♪</span><span class="tool-text"><b>Open the note generator</b><span class="muted">${inline(b.hint)}</span></span></button>`);
    else if ("listen" in b) {
      const k = listens.length;
      listens.push(b);
      out.push(`<div class="ln-listen">${b.listen.map((x, i) => `<button type="button" class="ln-play" data-k="${k}" data-i="${i}">▶ ${escapeHtml(x.label)}</button>`).join("")}</div>`);
    }
  }
  flush();
  return out.join("");
}

// --- Counting -------------------------------------------------------------------------------

function moduleLessons(m: Module): Lesson[] {
  return m.chapters.flatMap((c) => c.lessons);
}

function moduleDone(m: Module): number {
  const done = learnState().done;
  return moduleLessons(m).filter((l) => l.id in done).length;
}

function nextLesson(): Located | undefined {
  const last = storage.get<string>(LAST, "");
  const all = allLessons();
  const lastOne = last ? all.find((x) => x.lesson.id === last) : undefined;
  if (lastOne && !isDone(lastOne.lesson.id)) return lastOne;
  const startedM0 = all.some((x) => x.module.n === 0 && isDone(x.lesson.id));
  // after the last one you opened, else from the start (Start here only if you began it)
  const from = lastOne ? all.indexOf(lastOne) : 0;
  const rest = [...all.slice(from), ...all.slice(0, from)];
  return rest.find((x) => !isDone(x.lesson.id) && (startedM0 || x.module.n !== 0 || lastOne?.module.n === 0)) ?? all.find((x) => !isDone(x.lesson.id));
}

function kindIcons(l: Lesson): string {
  const parts: string[] = [];
  if (l.check) parts.push(`<span class="li-kind app" title="The app checks you">${checkLabel(l.check)}</span>`);
  else parts.push(`<span class="li-kind self" title="You tick it honestly">Self-check</span>`);
  if (l.trainer) parts.push(`<span class="li-kind">Speed helper</span>`);
  if (l.read.some((b) => typeof b === "object" && "memorize" in b)) parts.push(`<span class="li-kind mem">Memorize</span>`);
  if (l.watch) parts.push(`<span class="li-kind">Video</span>`);
  return parts.join("");
}

function checkLabel(g: GameSpec): string {
  switch (g.type) {
    case "quiz":
      return "Quiz";
    case "name-fret":
    case "find-all":
      return "Fretboard game";
    case "play-note":
      return "Play it";
    case "ear":
      return "Ear game";
  }
}

// --- Home -----------------------------------------------------------------------------------

function ring(done: number, total: number, size = 56): string {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  const f = total ? done / total : 0;
  return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-bg"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-fg" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
}

function renderHome(): void {
  const all = allLessons();
  const doneN = all.filter((x) => isDone(x.lesson.id)).length;
  const next = nextLesson();
  const due = dueReviews()
    .map((id) => findLesson(id))
    .filter((x): x is Located => !!x);
  const streak = learnStreak();
  const anyGame = all.some((x) => x.lesson.check && isDone(x.lesson.id));
  $("learn-root").innerHTML = `<div class="lh">
  <header class="lh-head">
    <div>
      <h1>Learn</h1>
      <p class="muted">Music theory, one small step at a time.</p>
    </div>
    <div class="lh-ring">${ring(doneN, all.length, 64)}<span><b>${doneN}</b>/${all.length}</span></div>
  </header>
  <div class="lh-stats">
    <span><b>${streak}</b> day${streak === 1 ? "" : "s"} in a row</span>
    <span><b>${due.length}</b> review${due.length === 1 ? "" : "s"} due</span>
  </div>
  <p class="lh-legend"><span class="ln-tag-inline mem">Memorize</span> learn it by heart: you'll use it all the time · <span class="ln-tag-inline take">Take note</span> write it in your notes and come back to it</p>
  ${
    next
      ? `<button type="button" class="lh-next" data-lesson="${next.lesson.id}" style="--hue:${next.module.hue}">
    <span class="lh-next-label">${isDone(next.lesson.id) ? "Next" : storage.get<string>(LAST, "") === next.lesson.id ? "Continue" : "Up next"}</span>
    <span class="lh-next-title">${escapeHtml(next.lesson.title)}</span>
    <span class="lh-next-sub">${next.code} · ${escapeHtml(next.module.title)} · ${escapeHtml(next.chapter.title)} · ${next.lesson.minutes} min</span>
  </button>`
      : ""
  }
  <button type="button" class="btn-secondary lh-warm" ${anyGame ? "" : "disabled"}>Warm-up: 3 quick games from what you've ticked${anyGame ? "" : " (tick a lesson with a game first)"}</button>
  ${due.length ? `<section class="lh-due"><h2>Quick re-checks</h2><p class="muted">Ticked a week ago: one quick check to make sure it stuck.</p>${due.map((x) => `<button type="button" class="lh-due-row" data-lesson="${x.lesson.id}"><span>${x.code}</span>${escapeHtml(x.lesson.title)}</button>`).join("")}</section>` : ""}
  <button type="button" class="tool-card" data-tool="notegen">
    <span class="tool-icon" aria-hidden="true">♪</span>
    <span class="tool-text"><b>Note generator</b><span class="muted">Random notes to find on the neck, getting faster</span></span>
  </button>
  <div class="lh-modules">${COURSE.map(moduleCard).join("")}</div>
</div>`;
}

function moduleCard(m: Module): string {
  const total = moduleLessons(m).length;
  const done = moduleDone(m);
  const chip = m.doors ? "Map" : m.soon ? "Coming in an update" : m.optional ? "Optional" : done === total && total ? "Done" : "";
  return `<button type="button" class="mod-card${m.soon ? " soon" : ""}${m.doors ? " doors" : ""}" data-module="${m.id}" style="--hue:${m.hue}">
  <span class="mod-n">${m.n}</span>
  <span class="mod-text"><span class="mod-title">${escapeHtml(m.title)}</span><span class="mod-tag">${escapeHtml(m.tagline)}</span>
  ${total ? `<span class="mod-bar"><i style="width:${Math.round((100 * done) / total)}%"></i></span><span class="mod-count">${done} of ${total} lessons · ${m.chapters.length} chapters</span>` : m.soon ? `<span class="mod-count">${m.soon.chapters.length} chapters planned</span>` : `<span class="mod-count">${m.doors?.length ?? 0} doors</span>`}</span>
  ${chip ? `<span class="mod-chip">${chip}</span>` : ""}
</button>`;
}

// --- Module ----------------------------------------------------------------------------------

function renderModule(id: string): void {
  const m = findModule(id);
  if (!m) return renderHome();
  const done = learnState().done;
  let html = `<div class="lm" style="--hue:${m.hue}">
  <button type="button" class="lm-back" aria-label="Back">‹ Learn</button>
  <header class="lm-head"><span class="mod-n big">${m.n}</span><div><h1>${escapeHtml(m.title)}</h1><p class="muted">${escapeHtml(m.tagline)}</p></div></header>`;
  if (m.optional) html += `<p class="lm-note">Optional: skip anything you already know. The metronome chapter is the one worth doing.</p>`;
  if (m.soon)
    html += `<p class="lm-note">Being written: it comes in an update, checked like the others. Here's what it will cover:</p>${m.soon.chapters.map((c, i) => `<div class="lm-soon"><span>${m.n}.${i + 1}</span>${escapeHtml(c)}</div>`).join("")}`;
  if (m.doors)
    html += `<p class="lm-note">Nothing to learn here yet: these are the doors that open after this course. Each says what it is, why people learn it, and when you're ready.</p>${m.doors
      .map(
        (d) => `<article class="door"><h3>${escapeHtml(d.title)}</h3><p>${escapeHtml(d.what)}</p><p class="muted"><b>Why:</b> ${escapeHtml(d.why)}</p><p class="muted"><b>Ready:</b> ${escapeHtml(d.ready)}</p><a class="door-link" href="https://www.youtube.com/results?search_query=${encodeURIComponent(d.q)}" target="_blank" rel="noopener">Look it up on YouTube ↗</a></article>`,
      )
      .join("")}`;
  m.chapters.forEach((c, ci) => {
    const n = c.lessons.filter((l) => l.id in done).length;
    html += `<section class="lm-ch"><h2><span>${m.n}.${ci + 1}</span>${escapeHtml(c.title)}<small>${n}/${c.lessons.length}</small></h2>
<div class="lm-lessons">${c.lessons
      .map(
        (l, li) => `<button type="button" class="li-card${l.id in done ? " done" : ""}${reviewDue(l.id) ? " due" : ""}" data-lesson="${l.id}">
  <span class="li-tick" aria-label="${l.id in done ? "Ticked" : "Not ticked"}">${l.id in done ? "✓" : ""}</span>
  <span class="li-text"><span class="li-code">${m.n}.${ci + 1}.${li + 1} · ${l.minutes} min${reviewDue(l.id) ? " · re-check due" : ""}</span><span class="li-title">${escapeHtml(l.title)}</span><span class="li-goal">${escapeHtml(l.goal)}</span><span class="li-kinds">${kindIcons(l)}</span></span>
</button>`,
      )
      .join("")}</div></section>`;
  });
  html += `</div>`;
  $("learn-root").innerHTML = html;
}

// --- Lesson -----------------------------------------------------------------------------------

function renderLesson(id: string): void {
  const x = findLesson(id);
  if (!x) return renderHome();
  const { lesson: l, module: m } = x;
  storage.set(LAST, id);
  listens = [];
  const done = isDone(id);
  const due = reviewDue(id);
  const steps = stepsDone(id);
  const all = allLessons();
  const nextOne = all[all.findIndex((y) => y.lesson.id === id) + 1];
  const card = (cls: string, title: string, inner: string) => `<section class="lc ${cls}"><h2>${title}</h2>${inner}</section>`;
  $("learn-root").innerHTML = `<div class="ll" style="--hue:${m.hue}">
  <button type="button" class="lm-back" data-module="${m.id}">‹ ${escapeHtml(m.title)}</button>
  <header class="ll-head">
    <span class="li-code">${x.code} · ${escapeHtml(x.chapter.title)} · ${l.minutes} min</span>
    <h1>${escapeHtml(l.title)}</h1>
    ${done ? `<span class="ll-done">✓ Ticked${due ? " · re-check due" : ""}</span>` : ""}
  </header>
  ${due ? `<section class="lc review"><h2>Quick re-check</h2><p>You ticked this a week ago. ${l.check ? "Take the check once more." : "Is this still true?"}</p><p class="ll-tickif">${inline(l.tick)}</p>${l.check ? `<button type="button" class="btn-primary" data-act="review-game">Take the re-check</button>` : `<div class="lc-row"><button type="button" class="btn-primary" data-act="review-yes">Still true</button><button type="button" class="btn-secondary" data-act="review-no">Not any more</button></div>`}</section>` : ""}
  ${card("goal", "You'll be able to", `<p class="ll-goal">${inline(l.goal)}</p><p class="muted">${inline(l.why)}</p>`)}
  ${card("read", "Read", blocksHtml(l.read))}
  ${l.watch ? card("watch", "Watch (optional)", `<p class="muted">${l.watch.note ? inline(l.watch.note) : "Opens a YouTube search for a free lesson on this. Pick one from a well-known teacher, then come back."}</p><a class="btn-secondary ll-watch" href="https://www.youtube.com/results?search_query=${encodeURIComponent(l.watch.q)}" target="_blank" rel="noopener">Search: “${escapeHtml(l.watch.q)}” ↗</a>`) : ""}
  ${card("do", "Do it", `<p class="muted">Tap each step as you finish it.</p><ol class="ll-steps">${l.steps.map((s, i) => `<li><button type="button" class="ll-step${steps.includes(i) ? " on" : ""}" data-step="${i}"><span class="ll-step-n">${steps.includes(i) ? "✓" : i + 1}</span><span>${inline(s)}</span></button></li>`).join("")}</ol>`)}
  ${l.trainer ? card("speed", "Speed helper", trainerHtml(id, l.trainer)) : ""}
  ${l.mistakes?.length ? card("mistakes", "Common mistakes", `<ul>${l.mistakes.map((s) => `<li>${inline(s)}</li>`).join("")}</ul>`) : ""}
  ${card(
    "tick",
    "Tick only if",
    `<p class="ll-tickif">${inline(l.tick)}</p>
    ${
      l.check
        ? `<p class="muted">${checkLabel(l.check)}: the app checks it and ticks it when you pass.</p><button type="button" class="btn-primary" data-act="check">${done ? "Take the check again" : "Take the check"}</button>`
        : `<p class="muted">The app can't check this one reliably, so you decide, honestly.</p>`
    }
    ${done ? `<button type="button" class="btn-ghost" data-act="untick">Un-tick</button>` : l.check ? "" : `<button type="button" class="btn-primary" data-act="tick">I can do this: tick it</button>`}`,
  )}
  ${l.stuck ? card("stuck", "Stuck?", `<p>${inline(l.stuck)}</p>`) : ""}
  <div class="ll-end">
    <a class="ll-yt" href="https://www.youtube.com/results?search_query=${encodeURIComponent(YT[id] ?? l.watch?.q ?? l.title + " guitar")}" target="_blank" rel="noopener" aria-label="Find videos on YouTube: ${escapeHtml(YT[id] ?? l.title)}"><span class="ll-yt-icon" aria-hidden="true">▶</span>YouTube</a>
    ${nextOne ? `<button type="button" class="ll-nextlesson" data-lesson="${nextOne.lesson.id}">Next: ${escapeHtml(nextOne.lesson.title)} ›</button>` : ""}
  </div>
</div>`;
  const tr = $("learn-root").querySelector<HTMLElement>(".tr");
  if (tr && l.trainer) attachTrainer(tr, id, l.trainer);
  markActive();
}

function renderNoteGen(from?: string): void {
  $("learn-root").innerHTML = `<div class="ll" style="--hue:32">
  <button type="button" class="lm-back"${from ? ` data-lesson-back="${from}"` : ""}>‹ ${from ? "Back to the lesson" : "Learn"}</button>
  <header class="ll-head"><span class="li-code">Tool</span><h1>Note generator</h1></header>
  ${noteGenHtml()}
</div>`;
  attachNoteGen($("learn-root").querySelector<HTMLElement>(".ng")!);
}

// --- Navigation -------------------------------------------------------------------------------

function show(p: typeof page): void {
  stopTrainer();
  stopNoteGen();
  page = p;
  if (p.kind === "home") renderHome();
  else if (p.kind === "module") renderModule(p.id);
  else if (p.kind === "notegen") renderNoteGen(p.from);
  else renderLesson(p.id);
  window.scrollTo({ top: 0 });
  // the back button goes to the parent page: lesson → its module → Learn
  if (p.kind === "home") removeStep("learn-page");
  else if (p.kind === "module") pushStep("learn-page", () => show({ kind: "home" }));
  else if (p.kind === "notegen") pushStep("learn-page", () => show(p.from ? { kind: "lesson", id: p.from } : { kind: "home" }));
  else {
    const m = findLesson(p.id)?.module.id;
    pushStep("learn-page", () => show(m ? { kind: "module", id: m } : { kind: "home" }));
  }
}

function refresh(): void {
  if (page.kind === "home") renderHome();
  else if (page.kind === "module") renderModule(page.id);
  else if (page.kind === "lesson") renderLesson(page.id);
}

function runCheck(l: Lesson, review: boolean): void {
  if (!l.check) return;
  openGame(l.check, l.title, (passed) => {
    if (review) {
      reviewResult(l.id, passed);
      bus.emit("toast", passed ? "Re-check passed: this one's yours." : "Un-ticked for now: go through it again.");
    } else if (passed && !isDone(l.id)) {
      setDone(l.id, true);
      bus.emit("toast", "Passed: ticked");
    }
    refresh();
  });
}

function warmUp(): void {
  const games = allLessons()
    .filter((x) => x.lesson.check && isDone(x.lesson.id))
    .map((x) => x.lesson.check!);
  if (!games.length) return;
  const shuffled = [...games].sort(() => Math.random() - 0.5).slice(0, 3);
  // short and no pass mark: it's practice
  const small = (g: GameSpec): GameSpec => (g.type === "find-all" ? { ...g, rounds: 2 } : { ...g, count: 5, pass: 0 });
  let i = 0;
  const go = () => {
    if (i >= shuffled.length) {
      closeGame();
      bus.emit("toast", "Warm-up done");
      markActive();
      refresh();
      return;
    }
    const g = small(shuffled[i++]);
    openGame(g, `Warm-up ${i} of ${shuffled.length}`, () => {
      setTimeout(go, 1200);
    });
  };
  go();
}

export function initLearn(): void {
  initGames();
  const root = $("learn-root");
  root.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    const play = t.closest<HTMLElement>(".ln-play");
    if (play) {
      const b = listens[Number(play.dataset.k)];
      if (b && typeof b === "object" && "listen" in b) {
        const x = b.listen[Number(play.dataset.i)];
        void playMidis(x.midis, x.gap ?? 0.5, !!x.together);
      }
      return;
    }
    const back = t.closest<HTMLElement>(".lm-back");
    if (back) return show(back.dataset.lessonBack ? { kind: "lesson", id: back.dataset.lessonBack } : back.dataset.module ? { kind: "module", id: back.dataset.module } : { kind: "home" });
    const tool = t.closest<HTMLElement>("[data-tool]");
    if (tool) return show({ kind: "notegen", from: page.kind === "lesson" ? page.id : undefined });
    const mod = t.closest<HTMLElement>("[data-module]");
    if (mod && mod.classList.contains("mod-card")) return show({ kind: "module", id: mod.dataset.module! });
    const les = t.closest<HTMLElement>("[data-lesson]");
    if (les && !t.closest(".tr")) return show({ kind: "lesson", id: les.dataset.lesson! });
    if (t.closest(".lh-warm")) return warmUp();
    const step = t.closest<HTMLElement>(".ll-step");
    if (step && page.kind === "lesson") {
      const i = Number(step.dataset.step);
      const list = toggleStep(page.id, i);
      step.classList.toggle("on", list.includes(i));
      step.querySelector(".ll-step-n")!.textContent = list.includes(i) ? "✓" : String(i + 1);
      return;
    }
    const act = t.closest<HTMLElement>("[data-act]")?.dataset.act;
    if (!act || page.kind !== "lesson") return;
    const l = findLesson(page.id)?.lesson;
    if (!l) return;
    if (act === "check") runCheck(l, false);
    else if (act === "review-game") runCheck(l, true);
    else if (act === "tick") {
      setDone(l.id, true);
      bus.emit("toast", "Ticked");
      refresh();
    } else if (act === "untick") {
      setDone(l.id, false);
      refresh();
    } else if (act === "review-yes" || act === "review-no") {
      reviewResult(l.id, act === "review-yes");
      bus.emit("toast", act === "review-yes" ? "Kept: this one's yours." : "Un-ticked for now");
      refresh();
    }
  });
  bus.on("viewchange", (v) => {
    if (v === "learn") show(page);
    else {
      stopTrainer();
      stopNoteGen();
      removeStep("learn-page");
    }
  });
  bus.on("remotechange", ({ kind }) => {
    if (kind === "settings" && !$("view-learn").hidden) refresh();
  });
  renderHome();
}
