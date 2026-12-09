// Ear questions that need several sounds: "which note is home?" and
// "which progression is it?". Pure, so the right answers are tested.
import { chordPcs, diatonic, parseNote, pcOf, pretty, progression, scale } from "../theory/music";
import type { Rng } from "./quiz";

export interface EarQuestion {
  prompt: string;
  /** Played one after another: chords (several notes) or single notes. */
  groups: number[][];
  choices: string[];
  answer: number;
  explain: string;
}

const KEYS = ["C", "G", "D", "A", "E", "F"];
const pick = <T>(xs: readonly T[], rng: Rng): T => xs[Math.floor(rng() * xs.length)];

function shuffle<T>(xs: T[], rng: Rng): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A chord as MIDI notes: root between 48 and 59, the rest stacked above it. */
export function voice(symbol: string): number[] {
  const pcs = chordPcs(symbol);
  const root = 48 + pcs[0];
  return pcs.map((pc) => root + ((pc - pcs[0] + 12) % 12));
}

/** I–IV–V–I in a key, then three notes; one is the key's note 1. */
export function earHome(rng: Rng): EarQuestion {
  const key = pick(KEYS, rng);
  const chords = progression(key, pick([[1, 4, 5, 1], [1, 6, 4, 5, 1], [1, 5, 6, 4, 1]], rng));
  const notes = scale(key, "major");
  const tonic = 60 + pcOf(parseNote(key));
  const midiOf = (deg: number) => tonic + ((pcOf(parseNote(notes[deg - 1])) - pcOf(parseNote(key)) + 12) % 12);
  const others = shuffle([2, 3, 4, 6, 7], rng).slice(0, 2);
  const order = shuffle([1, ...others], rng);
  const answer = order.indexOf(1);
  return {
    prompt: "After the chords, three notes play. Which one feels like home (where the music could end)?",
    groups: [...chords.map(voice), ...order.map((d) => [midiOf(d)])],
    choices: ["1st note", "2nd note", "3rd note"],
    answer,
    explain: `Home was the ${["1st", "2nd", "3rd"][answer]} note: ${pretty(key)}, note 1 of ${pretty(key)} major. The chords were ${chords.map(pretty).join(" – ")}.`,
  };
}

export const PATTERNS: number[][] = [
  [1, 5, 6, 4],
  [6, 4, 1, 5],
  [1, 6, 4, 5],
  [1, 4, 5, 1],
  [1, 4, 1, 5],
  [2, 5, 1, 1],
  [1, 5, 4, 5],
  [4, 1, 5, 6],
];

/** A 4-chord progression in a named key (or just its bass notes): which numbers? */
export function earProgression(rng: Rng, bassOnly: boolean): EarQuestion {
  const key = pick(KEYS, rng);
  const right = pick(PATTERNS, rng);
  const wrong = shuffle(
    PATTERNS.filter((p) => p !== right),
    rng,
  ).slice(0, 3);
  const choicesN = shuffle([right, ...wrong], rng);
  const chords = progression(key, right);
  const groups = bassOnly ? chords.map((c) => [voice(c)[0] - 12]) : chords.map(voice);
  const fam = diatonic(key);
  return {
    prompt: bassOnly ? `A bass line in ${pretty(key)} major. Which numbers?` : `Four chords in ${pretty(key)} major. Which numbers?`,
    groups,
    choices: choicesN.map((p) => p.join("–")),
    answer: choicesN.indexOf(right),
    explain: `${right.join("–")} in ${pretty(key)}: ${chords.map(pretty).join(" – ")} (the family: ${fam.slice(0, 6).map((d) => pretty(d.chord)).join(", ")}).`,
  };
}
