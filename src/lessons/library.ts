// The library: your lessons as songs, searchable, sortable and tagged.
// Pure helpers here; the page is drawn in lessons/ui.ts.

export const DEFAULT_TAGS = ["Learning", "Want to learn", "Done"];

export type Sort = "recent" | "added" | "az" | "progress";

export interface LibRow {
  id: string;
  /** The video's own title. */
  title: string;
  song: string;
  artist: string;
  teacher: string;
  thumbnail: string | null;
  durationSec: number;
  positionSec: number;
  tags: string[];
  /** tab = read from the screen, steps = a talk-through lesson, none = no notes yet. */
  kind: "tab" | "steps" | "none";
  total: number;
  done: number;
  /** Best speed on any line (0 = 1 by 1), if practised. */
  best?: number;
  /** Last practised (ms), 0 if never. */
  lastAt: number;
  addedAt: number;
  openedAt: number;
}

/** What the card shows as the song's name. */
export function displayName(r: Pick<LibRow, "song" | "title">): string {
  return r.song.trim() || r.title;
}

const NOISE = /\b(fingerstyle|finger ?style|guitar|tutorial|lesson|lessons|tabs?|chords?|cover|easy|beginners?|how to play|acoustic|with tabs?|full|part \d+|hd|4k)\b/gi;

/**
 * A first guess at song and artist from a video title, to pre-fill the
 * edit form (you correct it): "Believer - Imagine Dragons (Fingerstyle
 * Guitar | TAB)" → Believer / Imagine Dragons. YouTube titles put them in
 * either order, so the guess can be the wrong way round.
 */
export function guessSong(title: string): { song: string; artist: string } {
  let t = title.replace(/[([{【][^)\]}】]*[)\]}】]/g, " ");
  const parts = t
    .split(/\s[-–—|:]\s|\sby\s/i)
    .map((p) => p.replace(NOISE, " ").replace(/[|#]+/g, " ").replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 0);
  t = parts[0] ?? title;
  return { song: parts[0] ?? title.trim(), artist: parts[1] ?? "" };
}

export function matches(r: LibRow, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = [r.song, r.artist, r.teacher, r.title, ...r.tags].join(" ").toLowerCase();
  return q.split(/\s+/).every((w) => hay.includes(w));
}

export function filterRows(rows: LibRow[], query: string, tag: string | null): LibRow[] {
  return rows.filter((r) => matches(r, query) && (!tag || r.tags.includes(tag)));
}

export function sortRows(rows: LibRow[], sort: Sort): LibRow[] {
  const by = [...rows];
  const name = (r: LibRow) => displayName(r).toLowerCase();
  if (sort === "az") by.sort((a, b) => name(a).localeCompare(name(b)));
  else if (sort === "added") by.sort((a, b) => b.addedAt - a.addedAt);
  else if (sort === "progress") by.sort((a, b) => pct(b) - pct(a) || b.lastAt - a.lastAt);
  else by.sort((a, b) => Math.max(b.lastAt, b.openedAt) - Math.max(a.lastAt, a.openedAt));
  return by;
}

export function pct(r: Pick<LibRow, "done" | "total">): number {
  return r.total ? Math.round((100 * Math.min(r.done, r.total)) / r.total) : 0;
}

/** Every tag in use, the usual three first. */
export function allTags(rows: LibRow[]): string[] {
  const used = new Set(rows.flatMap((r) => r.tags));
  return [...DEFAULT_TAGS, ...[...used].filter((t) => !DEFAULT_TAGS.includes(t)).sort((a, b) => a.localeCompare(b))];
}

/** "today", "yesterday", "3 days ago", "2 weeks ago". */
export function ago(ms: number, now = Date.now()): string {
  if (!ms) return "";
  const day = 24 * 3600 * 1000;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (ms >= start.getTime()) return "today";
  const days = Math.ceil((start.getTime() - ms) / day);
  if (days <= 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30)} months ago`;
}

/** Tag text tidied: trimmed, single spaces, at most 24 characters. */
export function cleanTag(t: string): string {
  return t.replace(/\s+/g, " ").trim().slice(0, 24);
}
