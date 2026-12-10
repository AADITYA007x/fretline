// Quiz questions made from the music engine: the right answer is computed,
// never typed, and the wrong choices are near misses (the mistakes people
// really make), so passing means you know it.
import {
  chordNotes,
  diatonic,
  INTERVAL_LONG,
  INTERVALS,
  intervalBetween,
  keySignature,
  parseNote,
  pcAt,
  pcName,
  pcOf,
  pretty,
  progression,
  relativeMinor,
  ROMANS,
  scale,
  STRING_NAMES,
  upName,
  withCapo,
  type IntervalName,
} from "../theory/music";

export interface Question {
  prompt: string;
  choices: string[];
  answer: number;
  /** Shown after answering: why that's right. */
  explain: string;
}

export type Rng = () => number;

const pick = <T>(xs: readonly T[], rng: Rng): T => xs[Math.floor(rng() * xs.length)];

function shuffle<T>(xs: T[], rng: Rng): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Right answer plus distinct wrong ones, shuffled. */
function ask(prompt: string, right: string, wrong: string[], explain: string, rng: Rng, n = 4): Question {
  const others = shuffle([...new Set(wrong.filter((w) => w !== right))], rng).slice(0, n - 1);
  const choices = shuffle([right, ...others], rng);
  return { prompt, choices, answer: choices.indexOf(right), explain };
}

const P = pretty;
const list = (xs: string[]) => xs.map(P).join(" ");
const NATURALS = ["C", "D", "E", "F", "G", "A", "B"];
const EASY_KEYS = ["C", "G", "D", "A", "E", "F"];
const ALL_KEYS = ["C", "G", "D", "A", "E", "B", "F", "Bb", "Eb", "Ab"];

/** Move one note of a list a half step, to make a near-miss answer. */
function nudge(notes: string[], i: number, dir: 1 | -1): string[] {
  const out = [...notes];
  const n = parseNote(out[i]);
  const acc = n.acc + dir;
  if (Math.abs(acc) > 1) return out;
  out[i] = "CDEFGAB"[n.letter] + (acc > 0 ? "#" : acc < 0 ? "b" : "");
  return out;
}

export const GENERATORS: Record<string, (rng: Rng) => Question> = {
  /** A half or whole step up/down from a note. */
  "step-up": (rng) => {
    const pc = Math.floor(rng() * 12);
    const whole = rng() < 0.5;
    const dirUp = rng() < 0.6;
    const ans = (pc + (dirUp ? 1 : -1) * (whole ? 2 : 1) + 12) % 12;
    return ask(
      `What is ${whole ? "a whole step (2 frets)" : "a half step (1 fret)"} ${dirUp ? "above" : "below"} ${P(pcName(pc))}?`,
      P(pcName(ans)),
      [1, 2, 3, 11, 10, 9].map((d) => P(pcName(pc + (dirUp ? d : -d) + 12))),
      `${P(pcName(pc))} ${dirUp ? "+" : "−"} ${whole ? 2 : 1} fret${whole ? "s" : ""} = ${P(pcName(ans))}. Remember: no sharp/flat between B–C and E–F.`,
      rng,
    );
  },

  /** Which natural notes have no note between them. */
  "half-pairs": (rng) =>
    ask(
      "Which two pairs of natural notes are only a half step (1 fret) apart?",
      "B–C and E–F",
      ["A–B and D–E", "C–D and F–G", "E–F and A–B", "B–C and G–A", "D–E and B–C"],
      "Every other neighbouring pair of letters has a sharp/flat between them. B–C and E–F don't.",
      rng,
    ),

  "string-name": (rng) => {
    const s = 1 + Math.floor(rng() * 6);
    const name = s === 1 ? "e (high E)" : s === 6 ? "E (low E)" : STRING_NAMES[s];
    const all = ["e (high E)", "B", "G", "D", "A", "E (low E)"];
    return ask(`String ${s} is…`, name, all, "Strings are numbered from the thinnest: 1 e, 2 B, 3 G, 4 D, 5 A, 6 E.", rng);
  },

  /** Note at a fret (E and A strings, frets 0–12). */
  "fret-ea": (rng) => fretQuestion(rng, [6, 5], 12),
  "fret-any": (rng) => fretQuestion(rng, [1, 2, 3, 4, 5, 6], 12),

  /** How many frets is an interval. */
  "interval-frets": (rng) => {
    const set: IntervalName[] = ["m2", "M2", "m3", "M3", "P4", "P5", "m6", "M6", "m7", "M7", "P8"];
    const i = pick(set, rng);
    const ans = INTERVALS[i].semis;
    return ask(
      `On one string, a ${INTERVAL_LONG[i]} is how many frets up?`,
      String(ans),
      [ans - 1, ans + 1, ans - 2, ans + 2].filter((x) => x > 0 && x <= 13).map(String),
      `A ${INTERVAL_LONG[i]} is ${ans} half steps = ${ans} frets.`,
      rng,
    );
  },

  /** Name the interval between two spelled notes. */
  "interval-name": (rng) => {
    const set: IntervalName[] = ["M2", "m3", "M3", "P4", "P5", "M6", "m7", "M7"];
    const i = pick(set, rng);
    const root = pick(["C", "D", "E", "F", "G", "A", "Bb"], rng);
    const top = upName(root, i);
    const back = intervalBetween(parseNote(root), parseNote(top));
    return ask(
      `${P(root)} up to ${P(top)} is a…`,
      INTERVAL_LONG[back!],
      set.map((x) => INTERVAL_LONG[x]),
      `${P(root)} → ${P(top)}: ${INTERVALS[i].semis} half steps, ${INTERVALS[i].steps + 1} letter names counted from ${P(root)}.`,
      rng,
    );
  },

  "scale-spell": (rng) => {
    const k = pick(EASY_KEYS, rng);
    const s = scale(k, "major");
    const wrong = [nudge(s, 3, 1), nudge(s, 6, -1), nudge(s, 2, -1), nudge(s, 5, 1), nudge(s, 1, 1)].map(list);
    return ask(`Which notes make the ${P(k)} major scale?`, list(s), wrong, `Whole, whole, half, whole, whole, whole, half from ${P(k)}: ${list(s)}.`, rng);
  },

  "scale-degree": (rng) => {
    const k = pick(EASY_KEYS, rng);
    const s = scale(k, "major");
    const d = 1 + Math.floor(rng() * 6) + 1; // 2nd–7th
    const ans = s[d - 1];
    return ask(`What is note ${d} of the ${P(k)} major scale?`, P(ans), s.filter((_, i) => i !== d - 1).map(P), `${P(k)} major: ${list(s)}. Note ${d} is ${P(ans)}.`, rng);
  },

  "key-sig": (rng) => {
    const k = pick(ALL_KEYS, rng);
    const n = keySignature(k);
    const say = (v: number) => (v === 0 ? "No sharps or flats" : v > 0 ? `${v} sharp${v > 1 ? "s" : ""}` : `${-v} flat${v < -1 ? "s" : ""}`);
    return ask(
      `How many sharps or flats are in ${P(k)} major?`,
      say(n),
      [n + 1, n - 1, -n, n + 2, n - 2].filter((v) => Math.abs(v) <= 7).map(say),
      `${P(k)} major: ${list(scale(k, "major"))}.`,
      rng,
    );
  },

  "relative-minor": (rng) => {
    const k = pick(ALL_KEYS, rng);
    const ans = relativeMinor(k);
    const s = scale(k, "major");
    return ask(
      `What is the relative minor of ${P(k)} major?`,
      `${P(ans)} minor`,
      [s[1], s[2], s[4], s[3]].map((n) => `${P(n)} minor`),
      `Count to the 6th note of ${P(k)} major (or 3 frets down from ${P(k)}): ${P(ans)}. ${P(ans)} minor uses the same notes as ${P(k)} major.`,
      rng,
    );
  },

  "chord-spell": (rng) => {
    const root = pick(["C", "D", "E", "F", "G", "A", "B", "Bb"], rng);
    const kind = pick(["", "m"], rng);
    const sym = root + kind;
    const n = chordNotes(sym);
    const flip = chordNotes(root + (kind === "m" ? "" : "m"));
    const wrong = [flip, nudge(n, 2, 1), nudge(n, 2, -1), [n[0], upName(n[0], "P4"), n[2]]].map(list);
    return ask(
      `Which notes make ${P(sym)}?`,
      list(n),
      wrong,
      `${P(sym)} = 1 ${kind === "m" ? "♭3" : "3"} 5 of ${P(root)}: ${list(n)}. A ${kind === "m" ? "minor" : "major"} 3rd is ${kind === "m" ? 3 : 4} frets above the root, the 5th is 7 frets above.`,
      rng,
    );
  },

  "chord-name": (rng) => {
    const root = pick(["C", "D", "E", "F", "G", "A", "B"], rng);
    const kind = pick(["", "m", "dim", "7", "maj7", "m7"], rng);
    const sym = root + kind;
    const n = chordNotes(sym);
    const kinds = ["", "m", "dim", "aug", "7", "maj7", "m7", "sus4"];
    return ask(`${list(n)} is which chord?`, P(sym), kinds.map((k) => P(root + k)), `${P(sym)}: ${list(n)}.`, rng);
  },

  "chord-formula": (rng) => {
    const set: [string, string][] = [
      ["major", "1 3 5"],
      ["minor", "1 ♭3 5"],
      ["diminished", "1 ♭3 ♭5"],
      ["augmented", "1 3 ♯5"],
      ["dominant 7th (like G7)", "1 3 5 ♭7"],
      ["major 7th (like Cmaj7)", "1 3 5 7"],
      ["minor 7th (like Am7)", "1 ♭3 5 ♭7"],
      ["sus2", "1 2 5"],
      ["sus4", "1 4 5"],
    ];
    const [name, f] = pick(set, rng);
    return ask(`A ${name} chord is built from…`, f, set.map((x) => x[1]), `${name}: ${f} (counted from the major scale of the root).`, rng);
  },

  "diatonic": (rng) => {
    const k = pick(EASY_KEYS, rng);
    const d = diatonic(k);
    const i = Math.floor(rng() * 6); // leave out the diminished one mostly
    return ask(
      `In the key of ${P(k)} major, chord ${ROMANS[i]} is…`,
      P(d[i].chord),
      [...d.filter((_, j) => j !== i).map((x) => P(x.chord)), P(d[i].root + (d[i].chord.endsWith("m") ? "" : "m"))],
      `${P(k)} major's chords: ${d.map((x) => `${x.roman} ${P(x.chord)}`).join(", ")}.`,
      rng,
    );
  },

  "roman": (rng) => {
    const k = pick(EASY_KEYS, rng);
    const d = diatonic(k);
    const i = Math.floor(rng() * 6);
    return ask(`In ${P(k)} major, ${P(d[i].chord)} is chord number…`, d[i].roman, ROMANS.filter((r) => r !== "vii°"), `${P(k)} major: ${d.map((x) => `${x.roman} ${P(x.chord)}`).join(", ")}.`, rng);
  },

  "progression": (rng) => {
    const k = pick(EASY_KEYS, rng);
    const pats = [[1, 5, 6, 4], [1, 4, 5, 1], [6, 4, 1, 5], [1, 6, 4, 5], [2, 5, 1, 1]];
    const nums = pick(pats, rng);
    const right = progression(k, nums);
    const wrong = pats.filter((p) => p !== nums).map((p) => progression(k, p));
    const majorAll = nums.map((n) => scale(k, "major")[n - 1]); // forgetting ii iii vi are minor
    return ask(
      `${nums.join("–")} in the key of ${P(k)} is…`,
      list(right),
      [list(majorAll), ...wrong.map(list)],
      `${P(k)} major: ${diatonic(k).map((x) => `${x.degree} ${P(x.chord)}`).join(", ")}.`,
      rng,
    );
  },

  "capo": (rng) => {
    const shape = pick(["G", "C", "D", "Em", "Am", "E", "A"], rng);
    const capo = 1 + Math.floor(rng() * 5);
    const ans = withCapo(shape, capo);
    return ask(
      `Capo on fret ${capo}, you play the ${P(shape)} shape. What chord really sounds?`,
      P(ans),
      [withCapo(shape, capo - 1), withCapo(shape, capo + 1), shape, withCapo(shape, 12 - capo)].map(P),
      `Each fret raises it a half step: ${P(shape)} + ${capo} half step${capo > 1 ? "s" : ""} = ${P(ans)}.`,
      rng,
    );
  },

  "beats": (rng) => {
    const qs: [string, string, string[], string][] = [
      ["In 4/4, how many beats are in a bar?", "4", ["3", "2", "8"], "The top number says how many beats a bar has."],
      ["In 3/4, how many beats are in a bar?", "3", ["4", "6", "2"], "The top number says how many beats a bar has."],
      ["How many eighth notes fit in one beat (a quarter note)?", "2", ["1", "3", "4"], "An eighth note is half a beat: count “1 and”."],
      ["How many sixteenth notes fit in one beat?", "4", ["2", "3", "8"], "Count “1 e and a”: four per beat."],
      ["How many eighth notes are in a bar of 4/4?", "8", ["4", "6", "16"], "4 beats × 2 = 8."],
      ["At 60 BPM, how long is one beat?", "1 second", ["½ second", "2 seconds", "¼ second"], "60 beats in 60 seconds: one a second."],
      ["At 120 BPM, how long is one beat?", "½ second", ["1 second", "2 seconds", "¼ second"], "120 beats in 60 seconds: two a second."],
      ["A half note lasts…", "2 beats", ["1 beat", "4 beats", "½ beat"], "Whole = 4, half = 2, quarter = 1, eighth = ½."],
      ["A whole note in 4/4 lasts…", "4 beats", ["2 beats", "1 beat", "8 beats"], "It fills a whole bar of 4/4."],
      ["How do you count eighth notes?", "1 and 2 and 3 and 4 and", ["1 2 3 4", "1 e and a 2 e and a", "1 trip let 2 trip let"], "Numbers on the beats, “and” halfway between."],
    ];
    const [q, right, wrong, why] = pick(qs, rng);
    return ask(q, right, wrong, why, rng);
  },
};

function fretQuestion(rng: Rng, strings: number[], maxFret: number): Question {
  const s = pick(strings, rng);
  const f = Math.floor(rng() * (maxFret + 1));
  const pc = pcAt(s, f);
  const near = [1, 2, 11, 10, 5, 7].map((d) => pcName(pc + d));
  return ask(
    `String ${STRING_NAMES[s]}${s === 6 ? " (low E)" : s === 1 ? " (high e)" : ""}, fret ${f}: which note?`,
    P(pcName(pc)),
    near.map(P),
    `${STRING_NAMES[s]} string: open = ${P(pcName(pcAt(s, 0)))}, count up ${f} fret${f === 1 ? "" : "s"} → ${P(pcName(pc))}.`,
    rng,
  );
}

export const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11];

export interface Target {
  s: number;
  f: number;
  pc: number;
}

/** A random spot for note games (naturals only if asked), not the same as the last. */
export function pickTarget(strings: number[], to: number, naturals: boolean, rng: Rng = Math.random, last?: Target): Target {
  for (let tries = 0; ; tries++) {
    const s = strings[Math.floor(rng() * strings.length)];
    const f = Math.floor(rng() * (to + 1));
    const pc = pcAt(s, f);
    if (naturals && !NATURAL_PCS.includes(pc)) continue;
    if (last && tries < 20 && last.s === s && last.f === f) continue;
    return { s, f, pc };
  }
}

/** Pitch-class names used as the answer buttons in note games. */
export const NOTE_BUTTONS = Array.from({ length: 12 }, (_, i) => pretty(pcName(i)));

export { pcOf, parseNote, NATURALS };

/**
 * A new question/spot for a game: one not asked yet if possible, else one
 * asked fewer than `cap` times, never the same as the one just asked
 * (unless nothing else exists).
 */
export function pickFresh<T>(make: () => T, key: (t: T) => string, seen: Map<string, number>, last: string | null, cap = 2): T {
  let fallback: T | null = null;
  for (const limit of [1, cap]) {
    for (let i = 0; i < 60; i++) {
      const t = make();
      const k = key(t);
      fallback ??= t;
      if (k === last) continue;
      if ((seen.get(k) ?? 0) < limit) {
        seen.set(k, (seen.get(k) ?? 0) + 1);
        return t;
      }
    }
  }
  const k = key(fallback!);
  seen.set(k, (seen.get(k) ?? 0) + 1);
  return fallback!;
}
