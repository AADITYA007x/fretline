// What you've ticked in Learn, the one-time review a week later, best
// speeds, and which days you practised. Kept with the tuner settings, so it
// goes to your account too (no new table needed).
import { storage } from "../utils";
import { today } from "../practice/progress";

export const LEARN_KEY = "fretline:learn";
const WEEK = 7 * 24 * 3600 * 1000;

export interface LearnState {
  /** Lesson id → when it was ticked (ms). */
  done: Record<string, number>;
  /** Lesson id → when its one review was passed. */
  reviewed: Record<string, number>;
  /** Lesson id → best clean BPM on the speed helper. */
  best: Record<string, number>;
  /** Lesson id → which exercise steps you've ticked while following along. */
  steps: Record<string, number[]>;
  /** Day ("2027-01-03") → minutes-ish of activity (count of things done). */
  days: Record<string, number>;
}

let changed: () => void = () => {};

/** Called whenever progress changes (sync marks the settings dirty). */
export function onLearnChange(fn: () => void): void {
  changed = fn;
}

export function learnState(): LearnState {
  const s = storage.get<Partial<LearnState>>(LEARN_KEY, {});
  return { done: s.done ?? {}, reviewed: s.reviewed ?? {}, best: s.best ?? {}, steps: s.steps ?? {}, days: s.days ?? {} };
}

function save(s: LearnState): void {
  storage.set(LEARN_KEY, s);
  changed();
}

/** Taken from the account (whole thing, newer wins: decided by the caller). */
export function setLearnState(s: Partial<LearnState>): void {
  storage.set(LEARN_KEY, { ...learnState(), ...s });
}

function active(s: LearnState): void {
  const d = today();
  s.days[d] = (s.days[d] ?? 0) + 1;
}

export function isDone(id: string): boolean {
  return id in learnState().done;
}

export function setDone(id: string, on: boolean, now = Date.now()): void {
  const s = learnState();
  if (on) {
    s.done[id] = now;
    active(s);
  } else {
    delete s.done[id];
    delete s.reviewed[id];
  }
  save(s);
}

/** Ticked over a week ago and not yet re-checked. */
export function reviewDue(id: string, now = Date.now()): boolean {
  const s = learnState();
  return id in s.done && !(id in s.reviewed) && now - s.done[id] >= WEEK;
}

export function dueReviews(now = Date.now()): string[] {
  const s = learnState();
  return Object.keys(s.done).filter((id) => !(id in s.reviewed) && now - s.done[id] >= WEEK);
}

/** The review: passed keeps the tick for good; failed un-ticks it. */
export function reviewResult(id: string, passed: boolean, now = Date.now()): void {
  const s = learnState();
  if (passed) s.reviewed[id] = now;
  else {
    delete s.done[id];
    delete s.reviewed[id];
  }
  active(s);
  save(s);
}

export function bestBpm(id: string): number {
  return learnState().best[id] ?? 0;
}

export function recordBpm(id: string, bpm: number): void {
  const s = learnState();
  if (bpm <= (s.best[id] ?? 0)) return;
  s.best[id] = bpm;
  save(s);
}

export function stepsDone(id: string): number[] {
  return learnState().steps[id] ?? [];
}

export function toggleStep(id: string, i: number): number[] {
  const s = learnState();
  const list = new Set(s.steps[id] ?? []);
  if (list.has(i)) list.delete(i);
  else list.add(i);
  s.steps[id] = [...list].sort((a, b) => a - b);
  save(s);
  return s.steps[id];
}

export function markActive(): void {
  const s = learnState();
  active(s);
  save(s);
}

/** Days in a row with something done, ending today or yesterday. */
export function learnStreak(now = new Date()): number {
  const days = learnState().days;
  let n = 0;
  const d = new Date(now);
  if (!days[today(d)]) d.setDate(d.getDate() - 1);
  while (days[today(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
