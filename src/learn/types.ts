// The shape of the course: modules → chapters → lessons.

import type { Mark } from "./neck";

/** Something in a lesson's "Read" part. Plain strings are paragraphs:
 *  **bold**, "- " lines are bullets, "1. " lines are numbered. */
export type Block =
  | string
  | { neck: Mark[]; from?: number; to?: number; focus?: number[]; caption?: string }
  | { chords: { name: string; frets: string; caption?: string }[] }
  | { notes: string[]; caption?: string; mark?: number[] }
  | { table: string[][] }
  | { tip: string }
  /** Must know by heart (you'll use it constantly). */
  | { memorize: string; items?: string[] }
  /** Worth writing in your own notes and coming back to; no need to learn by heart yet. */
  | { note: string; items?: string[] }
  /** A worked example, step by step. */
  | { example: string; lines: string[] }
  | { tool: "notegen"; hint: string }
  | { listen: { label: string; midis: number[]; together?: boolean; gap?: number }[] };

/** The speed helper's preset for a lesson. */
export interface TrainerPreset {
  start: number;
  goal: number;
  /** BPM added on each step up (default 4). */
  step?: number;
  /** Beats in a bar (default 4). */
  beats?: number;
  /** Clicks per beat: 1 = beats only, 2 = eighths, 3 = triplets, 4 = sixteenths. */
  sub?: 1 | 2 | 3 | 4;
  /** Bars at each speed before going up in auto mode (default 4). */
  bars?: number;
}

/** An app check: only where the app can check it reliably. */
export type GameSpec =
  | { type: "quiz"; gens: string[]; count: number; pass: number }
  | { type: "name-fret"; strings: number[]; to: number; naturals?: boolean; count: number; pass: number; seconds: number }
  | { type: "find-all"; strings: number[]; to: number; naturals?: boolean; rounds: number; seconds: number }
  | { type: "play-note"; strings: number[]; to: number; naturals?: boolean; count: number; pass: number; seconds: number }
  | { type: "ear"; mode: "high-low" | "interval" | "quality" | "home" | "progression"; set?: string[]; count: number; pass: number };

export interface Lesson {
  id: string;
  title: string;
  /** "You'll be able to…" */
  goal: string;
  why: string;
  minutes: number;
  read: Block[];
  /** A YouTube search (always works, unlike a fixed link that can vanish). */
  watch?: { q: string; note?: string };
  steps: string[];
  trainer?: TrainerPreset;
  mistakes?: string[];
  /** "Tick only if…" */
  tick: string;
  check?: GameSpec;
  stuck?: string;
}

export interface Chapter {
  id: string;
  title: string;
  lessons: Lesson[];
}

export interface DoorCard {
  title: string;
  what: string;
  why: string;
  ready: string;
  q: string;
}

export interface Module {
  id: string;
  n: number;
  title: string;
  tagline: string;
  /** Hue for the module's card. */
  hue: number;
  optional?: boolean;
  chapters: Chapter[];
  /** The last module: a map of what's next, nothing taught. */
  doors?: DoorCard[];
  /** Not written yet: shown as coming in an update. */
  soon?: { chapters: string[] };
}
