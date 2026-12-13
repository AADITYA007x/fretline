// Lessons: the list, adding by link or Share, and the lesson screen
// (video, his words as he says them, chapters, transcript).
import { bus } from "../state";
import { $, escapeHtml, storage } from "../utils";
import { pushStep, removeStep } from "../ui/back";
import { currentView, showView } from "../ui/nav";
import { lineAt, pickTrack, toLines, wordAt, wordsFromJson3, type CaptionTrack, type Line } from "./captions";
import { parseVideoRef } from "./links";
import { lessonInfo } from "./native";
import {
  cacheLines,
  cachedLines,
  getLesson,
  lessons,
  newLesson,
  removeLesson,
  saveLesson,
  updateLesson,
  type Lesson,
} from "./store";
import { LessonPlayer, STATE } from "./yt-player";
import { notesFromSpeech } from "../tabs/speech";
import { applyFixes, fromSpoken } from "../tabs/tab";
import { getFixes, saveSongInfo } from "../tabs/fixes";
import { ago, allTags, cleanTag, DEFAULT_TAGS, displayName, filterRows, guessSong, pct, sortRows, type LibRow, type Sort } from "./library";
import { closeSheet, openSheet } from "../ui/sheets";
import { notebookLines } from "../tabs/notebook";
import { allDays, getProgress, speedLabel, streak, today as todayKey } from "../practice/progress";
import { clearTab, currentTab, followAgain, initStrip, reloadFixes, render as renderStrip, renderPicture, setStepMode, setTab, stepCancelHold, stepMode, stepTick, type StripControls } from "../tabs/strip";
import { initScanUi, renderScanButton } from "../scan/ui";
import { highlightNotebook, initNotebook, renderNotebook } from "../tabs/notebook-ui";
import { closePractice, initPractice, openPractice } from "../practice/ui";
import { tabScan } from "../scan/native";


let current: Lesson | null = null;
let player: LessonPlayer | null = null;
let lines: Line[] = [];
let shownLine = -2;
let shownWord = -2;
let speed = 1;
/** In 1 by 1, notes play at most this fast (at full speed they are too close together to stop between). */
const STEP_MAX_RATE = 0.5;

/** The speed the video actually plays at (1 by 1 slows it). */
function playRate(): number {
  return stepMode() ? Math.min(speed, STEP_MAX_RATE) : speed;
}
let playing = false;
let seeking = false;
let lastSaved = 0;
let userScrolledAt = 0;
let raf = 0;
let wakeLock: { release(): Promise<void> } | null = null;

const stripControls: StripControls = {
  time: () => player?.time() ?? 0,
  isPlaying: () => playing,
  play: () => player?.play(),
  pause: () => player?.pause(),
  seek: (sec) => player?.seek(sec),
  saidAt: (sec) => {
    const i = lineAt(lines, sec);
    return i >= 0 ? lines[i].text : "";
  },
  rate: () => playRate(),
  mute: (on) => player?.setMuted(on),
  hold: (text, ms, resume = true) => {
    const card = $("video-hold");
    if (text !== null) {
      holdHideAt = 0;
      player?.pause();
      $("video-hold-note").textContent = text;
      card.style.setProperty("--hold-ms", `${ms}ms`);
      card.classList.remove("running");
      card.hidden = false;
      void card.offsetWidth; // restart the countdown bar
      card.classList.add("running");
    } else if (resume) {
      // Keep the card up until the video is really playing again (YouTube
      // shows its title and a spinner while it starts), then let it go.
      player?.setRate(playRate());
      player?.play();
      holdHideAt = Date.now() + 2500;
    } else hideHoldCard();
  },
};

/** Notes from his words (or none yet) into the tab strip. */
function updateTab(): void {
  if (!current) return;
  const words = lines.flatMap((l) => l.words);
  const said = (from: number, to: number) =>
    words
      .filter((w) => w.t >= from && w.t <= to)
      .map((w) => w.w)
      .join(" ");
  setTab(current.videoId, fromSpoken(notesFromSpeech(words)), stripControls, said);
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

// --- List ---------------------------------------------------------------------------

/** Open Practice in the open lesson (at a line of My notes, or a moment). */
function practiceAt(at: { line?: number; t?: number }): void {
  if (!current) return;
  // practice runs its own note by note
  if (stepMode()) {
    setStepMode(false);
    $("lesson-step").setAttribute("aria-pressed", "false");
  }
  pausePlayer();
  openPractice(current.title, at);
}

/** Pick up where you left off: each lesson with a tab, your next line and best speed. */
function renderToday(): void {
  // lessons with a tab read off the screen, and talk-through lessons whose
  // steps have been seen (their count is kept with the progress)
  const rows = lessons()
    .map((l) => {
      const fixes = getFixes(l.videoId);
      const p = getProgress(l.videoId);
      const screen = fixes.screen?.notes.length ? fixes.screen : null;
      const total = screen ? notebookLines(applyFixes(screen.notes, fixes), screen.chords ?? []).length : (p.total ?? 0);
      let next = 0;
      for (let n = 1; n <= total && !next; n++) if (!p.done.includes(n)) next = n;
      if (total && !next) next = 1;
      return { l, p, total, next, steps: !screen, best: next ? p.best[next] : undefined, at: p.last?.at ?? 0 };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.at - a.at || b.l.openedAt - a.l.openedAt);
  $("today").hidden = !rows.length;
  if (!rows.length) return;
  const days = allDays(lessons().map((l) => l.videoId));
  const mins = Math.round((days[todayKey()] ?? 0) / 60);
  const run = streak(days);
  $("today-stats").textContent = [run ? `${run} day${run === 1 ? "" : "s"} in a row` : "", `${mins} min today`].filter(Boolean).join(" · ");
  const host = $("today-list");
  host.innerHTML = rows
    .map(({ l, p, total, next, steps, best }) => {
      const done = p.done.filter((n) => n <= total).length;
      const pct = Math.round((done / total) * 100);
      const detail = [`${steps ? "step" : "line"} ${next} of ${total}`, `${done} done`, best !== undefined ? `best here ${speedLabel(best)}` : ""].filter(Boolean).join(" · ");
      return `<div class="today-row">
  <div class="today-meta"><b>${escapeHtml(l.title)}</b><span class="muted">${escapeHtml(detail)}</span>
    <span class="today-bar" aria-label="${pct}% done"><span style="width:${pct}%"></span></span></div>
  <button type="button" class="row-action today-go" data-id="${escapeHtml(l.videoId)}" data-line="${next}">Practice</button>
</div>`;
    })
    .join("");
  host.querySelectorAll<HTMLButtonElement>(".today-go").forEach((b) =>
    b.addEventListener("click", () => {
      const id = b.dataset.id!;
      const line = Number(b.dataset.line);
      void openLesson(id);
      // a talk-through lesson's notes come with its captions: wait for them
      const since = Date.now();
      const go = () => {
        if (current?.videoId !== id) return;
        if (currentTab().notes.length || Date.now() - since > 8000) practiceAt({ line });
        else setTimeout(go, 150);
      };
      go();
    }),
  );
}

// --- The library ----------------------------------------------------------------------

const LIB = "fretline:library";
let lib = storage.get<{ query: string; tag: string | null; sort: Sort }>(LIB, { query: "", tag: null, sort: "recent" });

function libRows(): LibRow[] {
  return lessons().map((l) => {
    const fixes = getFixes(l.videoId);
    const p = getProgress(l.videoId);
    const screen = fixes.screen?.notes.length ? fixes.screen : null;
    const total = screen ? notebookLines(applyFixes(screen.notes, fixes), screen.chords ?? []).length : (p.total ?? 0);
    const bests = Object.values(p.best ?? {});
    return {
      id: l.videoId,
      title: l.title,
      song: fixes.info?.song ?? "",
      artist: fixes.info?.artist ?? "",
      teacher: l.uploader,
      thumbnail: l.thumbnail,
      durationSec: l.durationSec,
      positionSec: l.positionSec,
      tags: fixes.info?.tags ?? [],
      kind: screen ? "tab" : total ? "steps" : "none",
      total,
      done: (p.done ?? []).filter((n) => n <= total).length,
      best: bests.length ? Math.max(...bests) : undefined,
      lastAt: p.last?.at ?? 0,
      addedAt: l.addedAt,
      openedAt: l.openedAt,
    } satisfies LibRow;
  });
}

function statusText(r: LibRow): string {
  const parts: string[] = [];
  if (r.kind === "tab") parts.push(`${r.done} of ${r.total} lines done`);
  else if (r.kind === "steps") parts.push(`${r.done} of ${r.total} steps done`);
  else parts.push("No tab read yet");
  if (r.best !== undefined) parts.push(`best ${speedLabel(r.best)}`);
  if (r.lastAt) parts.push(`practised ${ago(r.lastAt)}`);
  return parts.join(" · ");
}

function renderLibraryBar(rows: LibRow[]): void {
  $("library").hidden = rows.length === 0;
  $("lib-count").textContent = rows.length ? `${rows.length} song${rows.length === 1 ? "" : "s"}` : "";
  const search = $("lib-search") as HTMLInputElement;
  if (search.value !== lib.query) search.value = lib.query;
  const SORT_NAME: Record<Sort, string> = { recent: "Recent", added: "Newest added", az: "A–Z", progress: "Most done" };
  $("lib-sort").textContent = `${SORT_NAME[lib.sort]} ▾`;
  $("lib-sort").dataset.v = lib.sort;
  document.querySelectorAll<HTMLElement>("#sort-sheet .sort-opt").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === lib.sort)));
  const tags = allTags(rows).filter((t) => DEFAULT_TAGS.includes(t) || rows.some((r) => r.tags.includes(t)));
  if (lib.tag && !tags.includes(lib.tag)) lib.tag = null;
  $("lib-tags").innerHTML = [`<button type="button" class="lib-tag" data-tag="" aria-pressed="${!lib.tag}">All</button>`, ...tags.map((t) => `<button type="button" class="lib-tag" data-tag="${escapeHtml(t)}" aria-pressed="${lib.tag === t}">${escapeHtml(t)}</button>`)].join("");
}

function renderList(): void {
  renderToday();
  const list = lessons();
  $("lessons-empty").hidden = list.length > 0;
  const all = libRows();
  renderLibraryBar(all);
  const rows = sortRows(filterRows(all, lib.query, lib.tag), lib.sort);
  $("lib-none").hidden = !all.length || rows.length > 0;
  const host = $("lesson-list");
  host.innerHTML = rows
    .map((r) => {
      const progress = r.durationSec ? Math.min(100, (r.positionSec / r.durationSec) * 100) : 0;
      const who = [r.artist, r.teacher && r.teacher !== r.artist ? `lesson by ${r.teacher}` : ""].filter(Boolean).join(" · ");
      return `<div class="lesson-row lib-card" data-id="${escapeHtml(r.id)}">
  <button type="button" class="lesson-open">
    <span class="thumb">${r.thumbnail ? `<img src="${escapeHtml(r.thumbnail)}" alt="" loading="lazy" onerror="this.remove()" />` : ""}
      ${r.durationSec ? `<span class="thumb-time">${formatTime(r.durationSec)}</span>` : ""}
      <span class="thumb-progress" style="width:${progress.toFixed(1)}%"></span></span>
    <span class="lesson-meta"><b>${escapeHtml(displayName(r))}</b><span class="lib-who">${escapeHtml(who || r.title)}</span>
      <span class="lib-status">${escapeHtml(statusText(r))}</span>
      ${r.total ? `<span class="lib-line" aria-label="${pct(r)}% done"><span style="width:${pct(r)}%"></span></span>` : ""}
      ${r.tags.length ? `<span class="lib-card-tags">${r.tags.map((t) => `<span>${escapeHtml(t)}</span>`).join("")}</span>` : ""}</span>
  </button>
  <button type="button" class="lib-more" aria-label="More for ${escapeHtml(displayName(r))}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></button>
</div>`;
    })
    .join("");
}

/** Open a lesson straight onto My notes. */
async function openNotes(id: string): Promise<void> {
  await openLesson(id);
  document.querySelector<HTMLElement>('.lesson-tabs button[data-pane="notebook"]')?.click();
}

/** Open a lesson and Practice its next line (a talk lesson's notes come with its captions: wait for them). */
function practiceSong(id: string, line: number): void {
  void openLesson(id);
  const since = Date.now();
  const go = () => {
    if (current?.videoId !== id) return;
    if (currentTab().notes.length || Date.now() - since > 8000) practiceAt({ line });
    else setTimeout(go, 150);
  };
  go();
}

function nextLine(id: string): number {
  const r = libRows().find((x) => x.id === id);
  const p = getProgress(id);
  if (!r?.total) return 1;
  for (let n = 1; n <= r.total; n++) if (!p.done.includes(n)) return n;
  return 1;
}

// "⋯" on a song: My notes, Practice, Details.
let actionsId: string | null = null;

function openActions(id: string): void {
  const r = libRows().find((x) => x.id === id);
  if (!r) return;
  actionsId = id;
  $("sa-title").textContent = displayName(r);
  $("sa-sub").textContent = statusText(r);
  ($("sa-notes") as HTMLButtonElement).hidden = !r.total;
  ($("sa-practice") as HTMLButtonElement).hidden = !r.total;
  openSheet("song-actions", () => (actionsId = null));
}

function initActions(): void {
  const act = (fn: (id: string) => void) => () => {
    const id = actionsId;
    if (!id) return;
    closeSheet();
    setTimeout(() => fn(id), 220);
  };
  $("sa-open").addEventListener("click", act((id) => void openLesson(id)));
  $("sa-notes").addEventListener("click", act((id) => void openNotes(id)));
  $("sa-practice").addEventListener("click", act((id) => practiceSong(id, nextLine(id))));
  $("sa-details").addEventListener("click", act((id) => openDetails(id)));
}

// The details sheet: song name, artist, tags; remove.
let editingId: string | null = null;
let editingTags: string[] = [];

function renderSongTags(): void {
  const rows = libRows();
  const tags = [...new Set([...allTags(rows), ...editingTags])];
  $("song-tags").innerHTML = tags.map((t) => `<button type="button" class="lib-tag" data-tag="${escapeHtml(t)}" aria-pressed="${editingTags.includes(t)}">${escapeHtml(t)}</button>`).join("");
}

function openDetails(id: string): void {
  const l = getLesson(id);
  if (!l) return;
  const info = getFixes(id).info ?? {};
  editingId = id;
  // never set yet: start from a guess (you correct it) and the "Learning" tag
  const fresh = !info.song && !info.artist && !info.tags;
  const guess = guessSong(l.title);
  editingTags = fresh ? ["Learning"] : [...(info.tags ?? [])];
  ($("song-name") as HTMLInputElement).value = info.song ?? (fresh ? guess.song : "");
  ($("song-artist") as HTMLInputElement).value = info.artist ?? (fresh ? guess.artist : "");
  $("song-fresh").hidden = !fresh;
  ($("song-name") as HTMLInputElement).placeholder = guessSong(l.title).song;
  $("song-video").textContent = `Video: ${l.title}${l.uploader ? ` · ${l.uploader}` : ""}`;
  ($("song-newtag") as HTMLInputElement).value = "";
  renderSongTags();
  openSheet("song-sheet", () => (editingId = null));
}

function saveDetails(): void {
  if (!editingId) return;
  const song = ($("song-name") as HTMLInputElement).value.trim().slice(0, 120);
  const artist = ($("song-artist") as HTMLInputElement).value.trim().slice(0, 120);
  saveSongInfo(editingId, { song: song || undefined, artist: artist || undefined, tags: editingTags.length ? editingTags : undefined });
  closeSheet();
  renderList();
  bus.emit("toast", "Saved");
}

function initLibrary(): void {
  initActions();
  const save = () => storage.set(LIB, lib);
  $("lib-search").addEventListener("input", () => {
    lib.query = ($("lib-search") as HTMLInputElement).value;
    save();
    renderList();
  });
  $("lib-sort").addEventListener("click", () => openSheet("sort-sheet"));
  $("sort-sheet").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>(".sort-opt");
    if (!b) return;
    lib.sort = b.dataset.v as Sort;
    save();
    closeSheet();
    renderList();
  });
  $("lib-tags").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>(".lib-tag");
    if (!b) return;
    lib.tag = b.dataset.tag || null;
    save();
    renderList();
  });
  $("lesson-list").addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    const card = t.closest<HTMLElement>(".lib-card");
    if (!card) return;
    const id = card.dataset.id!;
    if (t.closest(".lib-more")) openActions(id);
    else if (t.closest(".lesson-open")) void openLesson(id);
  });
  $("song-tags").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>(".lib-tag");
    if (!b) return;
    const tag = b.dataset.tag!;
    editingTags = editingTags.includes(tag) ? editingTags.filter((x) => x !== tag) : [...editingTags, tag];
    renderSongTags();
  });
  const addTag = () => {
    const tag = cleanTag(($("song-newtag") as HTMLInputElement).value);
    if (tag && !editingTags.includes(tag)) editingTags.push(tag);
    ($("song-newtag") as HTMLInputElement).value = "";
    renderSongTags();
  };
  $("song-addtag").addEventListener("click", addTag);
  $("song-newtag").addEventListener("keydown", (e) => {
    if ((e as KeyboardEvent).key === "Enter") {
      e.preventDefault();
      addTag();
    }
  });
  $("song-swap").addEventListener("click", () => {
    const a = $("song-name") as HTMLInputElement;
    const b = $("song-artist") as HTMLInputElement;
    [a.value, b.value] = [b.value, a.value];
  });
  $("song-guess").addEventListener("click", () => {
    const l = editingId ? getLesson(editingId) : undefined;
    if (!l) return;
    const g = guessSong(l.title);
    ($("song-name") as HTMLInputElement).value = g.song;
    ($("song-artist") as HTMLInputElement).value = g.artist;
  });
  $("song-save").addEventListener("click", saveDetails);
  $("song-remove").addEventListener("click", () => {
    const id = editingId;
    const l = id ? getLesson(id) : undefined;
    if (!id || !l) return;
    if (!confirm(`Remove "${l.title}" from your library? Its tab and progress stay in your account if you add it again.`)) return;
    closeSheet();
    removeLesson(id);
    void tabScan.deleteImages({ videoId: id }).catch(() => {});
    renderList();
  });
}

function showListError(msg: string): void {
  const e = $("lesson-error");
  e.textContent = msg;
  e.hidden = !msg;
}

/** Add a lesson from a link (or shared text) and open it. */
export async function addFromText(text: string): Promise<boolean> {
  const ref = parseVideoRef(text);
  if (!ref) {
    showListError("That doesn't look like a YouTube link.");
    return false;
  }
  showListError("");
  if (!getLesson(ref.videoId)) saveLesson(newLesson(ref.videoId));
  if (ref.startSec) updateLesson(ref.videoId, { positionSec: ref.startSec });
  if (currentView() !== "lessons") showView("lessons");
  await openLesson(ref.videoId);
  return true;
}

// --- Lesson screen -------------------------------------------------------------------

function setScreen(open: boolean): void {
  $("view-lesson").hidden = !open;
  $("view-lessons").hidden = open || currentView() !== "lessons";
  document.documentElement.classList.toggle("in-lesson", open);
}

async function openLesson(videoId: string): Promise<void> {
  const l = updateLesson(videoId, { openedAt: Date.now() });
  if (!l) return;
  if (current?.videoId !== videoId) closePlayer();
  current = l;
  setScreen(true);
  pushStep("lesson", () => closeLesson(false));
  renderHead();
  renderChapters();
  lines = [];
  shownLine = shownWord = -2;
  renderTranscript();
  updateTab();
  renderScanButton();
  $("video-error").hidden = true;

  if (!player) {
    player = new LessonPlayer($("lesson-video"), {
      onState: onPlayerState,
      onError: (msg) => {
        const e = $("video-error");
        e.textContent = msg;
        e.hidden = false;
      },
    });
    player.open(videoId, l.positionSec).catch((err: Error) => {
      const e = $("video-error");
      e.textContent = err.message;
      e.hidden = false;
    });
    speed = 1;
    renderSpeed();
  }
  startLoop();
  if (!l.loaded) await loadDetails(videoId);
  await loadCaptions();
}

async function loadDetails(videoId: string): Promise<void> {
  try {
    const info = await lessonInfo.info({ videoId });
    const next = updateLesson(videoId, {
      title: info.title || "Untitled lesson",
      uploader: info.uploader || "",
      durationSec: info.durationSec || 0,
      thumbnail: info.thumbnail ?? current?.thumbnail ?? null,
      chapters: (info.chapters ?? []).filter((c) => Number.isFinite(c.startSec)),
      captions: info.captions ?? [],
      loaded: true,
    });
    if (next && current?.videoId === videoId) {
      current = next;
      renderHead();
      renderChapters();
    }
  } catch (err) {
    if (current?.videoId === videoId) {
      $("caption-name").textContent = "";
      if (current.title === "Loading lesson…") $("lesson-title").textContent = "YouTube lesson";
      $("chapter-list").innerHTML = `<p class="muted pane-empty">Chapters couldn't load.</p>`;
      setSaying(`Couldn't load the lesson's details: ${(err as Error).message}`);
    }
  }
}

function chosenTrack(): CaptionTrack | null {
  if (!current) return null;
  const tracks = current.captions;
  return tracks.find((t) => t.lang === current!.captionLang && t.auto === current!.captionAuto) ?? pickTrack(tracks);
}

async function loadCaptions(): Promise<void> {
  const l = current;
  if (!l) return;
  const track = chosenTrack();
  $("caption-switch").hidden = l.captions.length < 2;
  if (!track) {
    $("caption-name").textContent = l.loaded ? "No captions for this video" : "";
    if (l.loaded) setSaying("This video has no captions, so his words can't be shown.");
    return;
  }
  const name = track.name || track.lang;
  $("caption-name").textContent = `Captions: ${name}${track.auto && !/auto/i.test(name) ? " (auto)" : ""}`;
  let got = cachedLines(l.videoId, track.lang, track.auto);
  if (!got) {
    try {
      const sep = track.url.includes("?") ? "&" : "?";
      const { text } = await lessonInfo.fetchText({ url: `${track.url}${sep}fmt=json3` });
      got = toLines(wordsFromJson3(text).words);
      if (got.length) cacheLines(l.videoId, track.lang, track.auto, got);
    } catch (err) {
      if (current === l) setSaying(`Couldn't load captions: ${(err as Error).message}`);
      return;
    }
  }
  if (current?.videoId !== l.videoId) return;
  lines = got;
  shownLine = shownWord = -2;
  renderTranscript();
  updateTab();
  if (!lines.length) setSaying("YouTube sent empty captions for this video.");
  else setSaying("");
}

function switchCaptions(): void {
  if (!current || current.captions.length < 2) return;
  const tracks = current.captions;
  const now = chosenTrack();
  const i = now ? tracks.indexOf(now) : -1;
  const next = tracks[(i + 1) % tracks.length];
  current = updateLesson(current.videoId, { captionLang: next.lang, captionAuto: next.auto }) ?? current;
  void loadCaptions();
}

function renderHead(): void {
  if (!current) return;
  $("lesson-title").textContent = current.title;
  $("lesson-uploader").textContent = current.uploader;
  $("lesson-duration").textContent = formatTime(current.durationSec || player?.duration() || 0);
  renderTicks();
}

function renderTicks(): void {
  const dur = current?.durationSec || player?.duration() || 0;
  const host = $("chapter-ticks");
  host.innerHTML = "";
  if (!current || !dur) return;
  for (const c of current.chapters) {
    if (c.startSec <= 0) continue;
    const i = document.createElement("i");
    i.style.left = `${((c.startSec / dur) * 100).toFixed(2)}%`;
    host.appendChild(i);
  }
}

function renderChapters(): void {
  const host = $("chapter-list");
  host.innerHTML = "";
  const chapters = current?.chapters ?? [];
  if (!chapters.length) {
    host.innerHTML = `<p class="muted pane-empty">${current?.loaded ? "This video has no chapters." : "Loading…"}</p>`;
    return;
  }
  chapters.forEach((c, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chapter";
    b.dataset.index = String(idx);
    b.innerHTML = `<span class="time">${formatTime(c.startSec)}</span><span>${escapeHtml(c.title)}</span>`;
    b.addEventListener("click", () => jump(c.startSec));
    host.appendChild(b);
  });
}

function renderTranscript(): void {
  const host = $("transcript");
  host.innerHTML = "";
  if (!lines.length) return;
  const frag = document.createDocumentFragment();
  lines.forEach((ln, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tline";
    b.dataset.index = String(idx);
    b.innerHTML = `<span class="time">${formatTime(ln.start)}</span><span>${escapeHtml(ln.text)}</span>`;
    b.addEventListener("click", () => jump(ln.start));
    frag.appendChild(b);
  });
  host.appendChild(frag);
}

function setSaying(text: string): void {
  const el = $("saying-text");
  el.className = "muted";
  el.textContent = text;
}

function renderSaying(t: number): void {
  if (!lines.length) return;
  const i = lineAt(lines, t);
  const ln = i >= 0 ? lines[i] : null;
  const live = ln && t <= ln.end;
  const w = live ? wordAt(ln, t) : -1;
  if (i === shownLine && w === shownWord) return;
  const el = $("saying-text");
  if (!ln || !live) {
    if (shownLine !== -1) {
      el.className = "muted";
      el.textContent = "…";
    }
    shownLine = -1;
    shownWord = -1;
  } else {
    el.className = "";
    el.innerHTML = ln.words.map((x, k) => `<span class="${k <= w ? "said" : ""}">${escapeHtml(x.w)}</span>`).join(" ");
    if (i !== shownLine) highlightTranscript(i);
    shownLine = i;
    shownWord = w;
  }
}

function highlightTranscript(i: number): void {
  const host = $("transcript");
  host.querySelector(".tline.now")?.classList.remove("now");
  const el = host.querySelector<HTMLElement>(`.tline[data-index="${i}"]`);
  if (!el) return;
  el.classList.add("now");
  // Follow along unless you're scrolling the transcript yourself.
  if (Date.now() - userScrolledAt > 4000 && !$("pane-transcript").hidden) {
    host.scrollTo({ top: el.offsetTop - host.offsetTop - host.clientHeight / 3, behavior: "smooth" });
  }
}

function highlightChapter(t: number): void {
  const chapters = current?.chapters ?? [];
  let idx = -1;
  chapters.forEach((c, k) => {
    if (c.startSec <= t) idx = k;
  });
  const host = $("chapter-list");
  const on = host.querySelector<HTMLElement>(".chapter.now");
  if (on?.dataset.index === String(idx)) return;
  on?.classList.remove("now");
  host.querySelector(`.chapter[data-index="${idx}"]`)?.classList.add("now");
}

function tick(): void {
  raf = requestAnimationFrame(tick);
  if (!player || !current || $("view-lesson").hidden) return;
  const t = player.time();
  const dur = current.durationSec || player.duration();
  if (!seeking && dur) {
    ($("lesson-seek") as HTMLInputElement).value = String(Math.round((t / dur) * 1000));
    $("lesson-time").textContent = formatTime(t);
  }
  if (!current.durationSec && dur) {
    $("lesson-duration").textContent = formatTime(dur);
    renderTicks();
  }
  if (holdHideAt && Date.now() >= holdHideAt) hideHoldCard();
  renderSaying(t);
  stepTick(t);
  renderStrip(t);
  renderPicture(t);
  highlightChapter(t);
  highlightNotebook(t);
  if (playing && Date.now() - lastSaved > 5000) savePosition(t);
}

function startLoop(): void {
  if (!raf) raf = requestAnimationFrame(tick);
}

function stopLoop(): void {
  cancelAnimationFrame(raf);
  raf = 0;
}

function savePosition(t = player?.time() ?? 0): void {
  if (!current) return;
  lastSaved = Date.now();
  const dur = current.durationSec || player?.duration() || 0;
  // Finished? Start from the top next time.
  const pos = dur && t > dur - 5 ? 0 : t;
  current = updateLesson(current.videoId, { positionSec: pos }) ?? current;
}

let holdHideAt = 0;

function hideHoldCard(): void {
  holdHideAt = 0;
  const card = $("video-hold");
  card.hidden = true;
  card.classList.remove("running");
}

function onPlayerState(state: number): void {
  if (state === STATE.PLAYING && holdHideAt) holdHideAt = Date.now() + 450;
  playing = state === STATE.PLAYING || state === STATE.BUFFERING;
  $("lesson-play").classList.toggle("is-playing", playing);
  $("lesson-play").setAttribute("aria-label", playing ? "Pause" : "Play");
  if (state === STATE.PLAYING) void keepAwake(true);
  if (state === STATE.PAUSED || state === STATE.ENDED) {
    savePosition();
    void keepAwake(false);
  }
  if (!current?.durationSec) renderHead();
}

async function keepAwake(on: boolean): Promise<void> {
  try {
    if (on && !wakeLock) {
      const wl = (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock;
      wakeLock = (await wl?.request("screen")) ?? null;
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    wakeLock = null;
  }
}

function jump(sec: number): void {
  player?.seek(sec);
  player?.play();
}

function togglePlay(): void {
  if (!player) return;
  stepCancelHold();
  if (playing) player.pause();
  else {
    followAgain();
    player.play();
  }
}

function renderSpeed(): void {
  $<HTMLSelectElement>("lesson-speed").value = String(speed);
}

function pausePlayer(): void {
  if (playing) player?.pause();
  savePosition();
}

function closePlayer(): void {
  savePosition();
  player?.destroy();
  player = null;
  playing = false;
  void keepAwake(false);
}

function closeLesson(fromCode = true): void {
  closePlayer();
  stopLoop();
  current = null;
  lines = [];
  clearTab();
  setStepMode(false);
  $("video-hold").hidden = true;
  $("lesson-step").setAttribute("aria-pressed", "false");
  closePractice();
  setScreen(false);
  if (fromCode) removeStep("lesson");
  renderList();
}

export function initLessons(): void {
  initLibrary();
  renderList();
  initStrip();
  initNotebook(jump, () => current?.title || "Fretline tab");
  initPractice({
    time: () => player?.smoothTime() ?? 0,
    play: () => player?.play(),
    pause: () => player?.pause(),
    seek: (sec) => player?.seek(sec),
    setRate: (r) => player?.setRate(r),
    mute: (on) => player?.setMuted(on),
    done: () => {
      player?.setRate(playRate());
      // lines ticked in practice show in My notes
      renderNotebook();
    },
  });
  const practice = practiceAt;
  $("strip-practice").addEventListener("click", (e) => {
    e.stopPropagation();
    practice({ t: player?.time() ?? 0 });
  });
  $("nb-practice").addEventListener("click", () => practice({}));
  initScanUi(
    () => current?.videoId ?? null,
    (id) => {
      reloadFixes(id);
      renderScanButton();
    },
  );
  bus.on("remotechange", ({ kind, id }) => {
    if (kind === "fixes" && id) {
      reloadFixes(id);
      renderScanButton();
      if (!current) renderToday();
    }
    if (kind === "lesson") {
      if (!current) renderList();
      else if (current.videoId === id) current = getLesson(id) ?? current;
    }
  });
  $<HTMLFormElement>("add-lesson-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $<HTMLInputElement>("lesson-link");
    void addFromText(input.value).then((ok) => {
      if (ok) input.value = "";
    });
  });
  $("lesson-back").addEventListener("click", () => closeLesson());
  $("lesson-play").addEventListener("click", togglePlay);
  $("lesson-step").addEventListener("click", () => {
    const on = !stepMode();
    setStepMode(on);
    player?.setRate(playRate());
    $("lesson-step").setAttribute("aria-pressed", String(on));
    bus.emit(
      "toast",
      on
        ? `Note by note: it waits 2 seconds on each note, then plays it${speed > STEP_MAX_RATE ? ` (at ${STEP_MAX_RATE}× so each note can be heard on its own)` : ""}`
        : "Note by note off",
    );
  });
  $("lesson-back5").addEventListener("click", () => player?.seek(player.time() - 5));
  $("lesson-fwd5").addEventListener("click", () => player?.seek(player.time() + 5));
  $<HTMLSelectElement>("lesson-speed").addEventListener("change", (e) => {
    speed = Number((e.target as HTMLSelectElement).value) || 1;
    player?.setRate(playRate());
  });
  const seek = $<HTMLInputElement>("lesson-seek");
  seek.addEventListener("input", () => {
    seeking = true;
    const dur = current?.durationSec || player?.duration() || 0;
    $("lesson-time").textContent = formatTime((Number(seek.value) / 1000) * dur);
  });
  seek.addEventListener("change", () => {
    const dur = current?.durationSec || player?.duration() || 0;
    player?.seek((Number(seek.value) / 1000) * dur);
    seeking = false;
  });
  $("caption-switch").addEventListener("click", switchCaptions);
  document.querySelectorAll<HTMLElement>(".lesson-tabs button").forEach((b) =>
    b.addEventListener("click", () => {
      const pane = b.dataset.pane!;
      document.querySelectorAll<HTMLElement>(".lesson-tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      $("pane-transcript").hidden = pane !== "transcript";
      $("pane-chapters").hidden = pane !== "chapters";
      $("pane-notebook").hidden = pane !== "notebook";
      if (pane === "notebook") renderNotebook();
    }),
  );
  const tr = $("transcript");
  for (const ev of ["touchstart", "wheel"]) tr.addEventListener(ev, () => (userScrolledAt = Date.now()), { passive: true });

  // Leaving the Lessons section pauses the video; coming back shows it again.
  // The video block has reached the top (it stays there): from then on it
  // covers the strip under the status bar too.
  const block = document.querySelector<HTMLElement>(".player-block")!;
  const markStuck = () => {
    const top = parseFloat(getComputedStyle(block).top) || 0;
    block.classList.toggle("stuck", block.getBoundingClientRect().top <= top + 0.5 && window.scrollY > 0);
  };
  window.addEventListener("scroll", markStuck, { passive: true });
  window.addEventListener("resize", markStuck);
  bus.on("viewchange", (v) => {
    if (v !== "lessons") {
      pausePlayer();
      $("view-lesson").hidden = true;
      document.documentElement.classList.remove("in-lesson");
    } else if (current) {
      setScreen(true);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") savePosition();
  });

  // "Share → Fretline" from YouTube (see MainActivity).
  (window as Window & { fretlineShare?: (text: string) => void }).fretlineShare = (text: string) => {
    void addFromText(text).then((ok) => {
      if (!ok) bus.emit("toast", "That share wasn't a YouTube link");
    });
  };
}
