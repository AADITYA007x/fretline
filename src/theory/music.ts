// The music facts behind the Learn section: note names, intervals, scales,
// chords, keys and the fretboard. Lessons and quizzes take their answers
// from here (never typed by hand), and tests check them against known
// answers, so a slip in one lesson can't teach a wrong fact.

export const LETTERS = ["C", "D", "E", "F", "G", "A", "B"] as const;
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];

/** A spelled note: letter (0 = C … 6 = B) and sharps (+) or flats (−). */
export interface Note {
  letter: number;
  acc: number;
}

export function pcOf(n: Note): number {
  return (((LETTER_PC[n.letter] + n.acc) % 12) + 12) % 12;
}

/** "C", "F#", "Bb", "C##", "Ebb" (ASCII: # and b). */
export function parseNote(s: string): Note {
  const m = /^([A-Ga-g])(#{1,2}|b{1,2}|♯|♭)?$/.exec(s.trim());
  if (!m) throw new Error(`Not a note: ${s}`);
  const letter = LETTERS.indexOf(m[1].toUpperCase() as (typeof LETTERS)[number]);
  const a = m[2] ?? "";
  const acc = a === "♯" ? 1 : a === "♭" ? -1 : a.startsWith("#") ? a.length : -a.length;
  return { letter, acc };
}

/** ASCII name ("F#", "Bb"). */
export function noteName(n: Note): string {
  return LETTERS[n.letter] + (n.acc > 0 ? "#".repeat(n.acc) : "b".repeat(-n.acc));
}

/** For reading: ♯ and ♭. */
export function pretty(name: string): string {
  return name.replace(/##/g, "𝄪").replace(/#/g, "♯").replace(/(?<=[A-G])bb/g, "𝄫").replace(/(?<=[A-G])b/g, "♭");
}

export function sameNote(a: Note, b: Note): boolean {
  return a.letter === b.letter && a.acc === b.acc;
}

// --- Intervals ---------------------------------------------------------------------

/** An interval: how many letters up (0 = same letter) and how many half steps. */
export interface Interval {
  steps: number;
  semis: number;
}

export const INTERVALS = {
  P1: { steps: 0, semis: 0 },
  m2: { steps: 1, semis: 1 },
  M2: { steps: 1, semis: 2 },
  m3: { steps: 2, semis: 3 },
  M3: { steps: 2, semis: 4 },
  P4: { steps: 3, semis: 5 },
  A4: { steps: 3, semis: 6 },
  d5: { steps: 4, semis: 6 },
  P5: { steps: 4, semis: 7 },
  A5: { steps: 4, semis: 8 },
  m6: { steps: 5, semis: 8 },
  M6: { steps: 5, semis: 9 },
  d7: { steps: 6, semis: 9 },
  m7: { steps: 6, semis: 10 },
  M7: { steps: 6, semis: 11 },
  P8: { steps: 7, semis: 12 },
  M9: { steps: 8, semis: 14 },
} as const satisfies Record<string, Interval>;

export type IntervalName = keyof typeof INTERVALS;

/** Plain names, for reading. */
export const INTERVAL_LONG: Record<IntervalName, string> = {
  P1: "unison",
  m2: "minor 2nd",
  M2: "major 2nd",
  m3: "minor 3rd",
  M3: "major 3rd",
  P4: "perfect 4th",
  A4: "augmented 4th",
  d5: "diminished 5th",
  P5: "perfect 5th",
  A5: "augmented 5th",
  m6: "minor 6th",
  M6: "major 6th",
  d7: "diminished 7th",
  m7: "minor 7th",
  M7: "major 7th",
  P8: "octave",
  M9: "major 9th",
};

/** The note an interval above, spelled with the right letter (C + M3 = E, not F♭). */
export function up(n: Note, i: Interval): Note {
  const letter = (n.letter + i.steps) % 7;
  const want = (pcOf(n) + i.semis) % 12;
  let acc = want - LETTER_PC[letter];
  while (acc > 6) acc -= 12;
  while (acc < -6) acc += 12;
  return { letter, acc };
}

export function upName(name: string, i: IntervalName): string {
  return noteName(up(parseNote(name), INTERVALS[i]));
}

/** Which simple interval (up to an octave) is from a to b, by letters and half steps. */
export function intervalBetween(a: Note, b: Note): IntervalName | null {
  const steps = (b.letter - a.letter + 7) % 7;
  const semis = (pcOf(b) - pcOf(a) + 12) % 12;
  for (const [k, v] of Object.entries(INTERVALS) as [IntervalName, Interval][]) {
    if (k === "P8" || k === "M9") continue;
    if (v.steps === steps && v.semis === semis) return k;
  }
  return null;
}

// --- Scales ------------------------------------------------------------------------

export const SCALES = {
  major: ["P1", "M2", "M3", "P4", "P5", "M6", "M7"],
  minor: ["P1", "M2", "m3", "P4", "P5", "m6", "m7"],
  "major pentatonic": ["P1", "M2", "M3", "P5", "M6"],
  "minor pentatonic": ["P1", "m3", "P4", "P5", "m7"],
} as const satisfies Record<string, readonly IntervalName[]>;

export type ScaleName = keyof typeof SCALES;

export function scale(root: string, kind: ScaleName): string[] {
  const r = parseNote(root);
  return SCALES[kind].map((i) => noteName(up(r, INTERVALS[i])));
}

/** Whole (W) and half (H) steps between scale notes, back to the root. */
export function stepPattern(kind: ScaleName): string[] {
  const s = SCALES[kind].map((i) => INTERVALS[i].semis);
  return s.map((v, k) => (k + 1 < s.length ? s[k + 1] : 12) - v).map((d) => (d === 1 ? "H" : d === 2 ? "W" : d === 3 ? "W+H" : String(d)));
}

// --- Chords ------------------------------------------------------------------------

export const CHORDS = {
  "": { name: "major", tones: ["P1", "M3", "P5"] },
  m: { name: "minor", tones: ["P1", "m3", "P5"] },
  dim: { name: "diminished", tones: ["P1", "m3", "d5"] },
  aug: { name: "augmented", tones: ["P1", "M3", "A5"] },
  "5": { name: "power chord", tones: ["P1", "P5"] },
  "7": { name: "dominant 7th", tones: ["P1", "M3", "P5", "m7"] },
  maj7: { name: "major 7th", tones: ["P1", "M3", "P5", "M7"] },
  m7: { name: "minor 7th", tones: ["P1", "m3", "P5", "m7"] },
  m7b5: { name: "half-diminished", tones: ["P1", "m3", "d5", "m7"] },
  dim7: { name: "diminished 7th", tones: ["P1", "m3", "d5", "d7"] },
  sus2: { name: "suspended 2nd", tones: ["P1", "M2", "P5"] },
  sus4: { name: "suspended 4th", tones: ["P1", "P4", "P5"] },
  add9: { name: "add 9", tones: ["P1", "M3", "P5", "M9"] },
} as const satisfies Record<string, { name: string; tones: readonly IntervalName[] }>;

export type ChordKind = keyof typeof CHORDS;

/** What each chord tone is called (1, 3, ♭3, 5, ♭5, ♯5, ♭7, 7, 2, 4, 9). */
export const DEGREE: Record<IntervalName, string> = {
  P1: "1",
  m2: "♭2",
  M2: "2",
  m3: "♭3",
  M3: "3",
  P4: "4",
  A4: "♯4",
  d5: "♭5",
  P5: "5",
  A5: "♯5",
  m6: "♭6",
  M6: "6",
  d7: "𝄫7",
  m7: "♭7",
  M7: "7",
  P8: "8",
  M9: "9",
};

/** "Am7" → root "A", kind "m7". */
export function parseChord(symbol: string): { root: string; kind: ChordKind } {
  const m = /^([A-G](?:#|b)?)(.*)$/.exec(symbol.trim());
  if (!m || !(m[2] in CHORDS)) throw new Error(`Not a chord: ${symbol}`);
  return { root: m[1], kind: m[2] as ChordKind };
}

export function chordNotes(symbol: string): string[] {
  const { root, kind } = parseChord(symbol);
  const r = parseNote(root);
  return CHORDS[kind].tones.map((i) => noteName(up(r, INTERVALS[i])));
}

export function chordPcs(symbol: string): number[] {
  return chordNotes(symbol).map((n) => pcOf(parseNote(n)));
}

// --- Keys --------------------------------------------------------------------------

/** Major keys a guitarist meets, spelled the usual way. */
export const MAJOR_KEYS = ["C", "G", "D", "A", "E", "B", "F#", "F", "Bb", "Eb", "Ab", "Db"] as const;

const TRIAD_QUALITY: ChordKind[] = ["", "m", "m", "", "", "m", "dim"];
const SEVENTH_QUALITY: ChordKind[] = ["maj7", "m7", "m7", "maj7", "7", "m7", "m7b5"];
export const ROMANS = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];

export interface Diatonic {
  degree: number;
  roman: string;
  root: string;
  chord: string;
}

/** The 7 chords made from a major key's own notes. */
export function diatonic(key: string, sevenths = false): Diatonic[] {
  return scale(key, "major").map((root, i) => ({
    degree: i + 1,
    roman: sevenths ? ROMANS[i].replace("°", "") + ["maj7", "7", "7", "maj7", "7", "7", "ø7"][i] : ROMANS[i],
    root,
    chord: root + (sevenths ? SEVENTH_QUALITY[i] : TRIAD_QUALITY[i]),
  }));
}

/** The minor key with the same notes (a minor 3rd below). */
export function relativeMinor(key: string): string {
  return noteName(up(parseNote(key), INTERVALS.M6));
}

/** How many sharps (+) or flats (−) a major key has. */
export function keySignature(key: string): number {
  const notes = scale(key, "major").map(parseNote);
  return notes.reduce((a, n) => a + n.acc, 0);
}

/** Chords for a list of numbers (1–7) in a major key: [1,5,6,4] in G → G D Em C. */
export function progression(key: string, numbers: number[]): string[] {
  const d = diatonic(key);
  return numbers.map((n) => d[n - 1].chord);
}

// --- Plain names for a pitch -------------------------------------------------------

/** Both names of each of the 12 notes, for naming without a key. */
export const PC_NAMES = ["C", "C#/Db", "D", "D#/Eb", "E", "F", "F#/Gb", "G", "G#/Ab", "A", "A#/Bb", "B"];
/** The name guitarists usually use for a chord root with no key around it. */
export const PC_COMMON = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

export function pcName(pc: number): string {
  return PC_NAMES[((pc % 12) + 12) % 12];
}

// --- The fretboard -----------------------------------------------------------------

/** MIDI of each open string in standard tuning: index 1 = high e … 6 = low E. */
export const OPEN = [0, 64, 59, 55, 50, 45, 40];
/** Names of the strings, index 1 = high e … 6 = low E. */
export const STRING_NAMES = ["", "e", "B", "G", "D", "A", "E"];

export function midiAt(string: number, fret: number): number {
  return OPEN[string] + fret;
}

export function pcAt(string: number, fret: number): number {
  return midiAt(string, fret) % 12;
}

/** Every place a note (pitch class) is on the neck, up to `maxFret`. */
export function positionsOf(pc: number, maxFret = 12, strings = [1, 2, 3, 4, 5, 6]): { string: number; fret: number }[] {
  const out: { string: number; fret: number }[] = [];
  for (const s of strings) for (let f = 0; f <= maxFret; f++) if (pcAt(s, f) === pc) out.push({ string: s, fret: f });
  return out;
}

/**
 * The same note an octave up, by the usual shape: from the E or A string
 * 2 strings up and 2 frets up; from the D or G string 2 strings up and
 * 3 frets up (the B string is tuned a half step lower than the pattern).
 */
export function octaveShape(string: number, fret: number): { string: number; fret: number } | null {
  if (string <= 2) return null;
  const to = string - 2;
  const f = fret + (midiAt(string, 0) + 12 - midiAt(to, 0));
  return { string: to, fret: f };
}

// --- Capo --------------------------------------------------------------------------

/** A chord shape played with a capo: what it really sounds as. */
export function withCapo(shapeChord: string, capo: number): string {
  const { root, kind } = parseChord(shapeChord);
  const pc = (pcOf(parseNote(root)) + capo) % 12;
  return PC_COMMON[pc] + kind;
}

// --- Chord shapes on the neck --------------------------------------------------------

/** Frets for strings 1..6 (index 0 = high e): -1 = not played. */
export type Shape = number[];

/** Chord book string ("x32010", low E first) → our order (high e first). */
export function fromBook(s: string): Shape {
  return [...s].reverse().map((c) => (c === "x" ? -1 : Number(c)));
}

/**
 * The five CAGED shapes as movable patterns: frets relative to the root
 * fret on the shape's root string (low E first, null = not played).
 */
const CAGED: Record<"C" | "A" | "G" | "E" | "D", { rootString: number; rel: (number | null)[] }> = {
  C: { rootString: 5, rel: [null, 0, -1, -3, -2, -3] },
  A: { rootString: 5, rel: [null, 0, 2, 2, 2, 0] },
  G: { rootString: 6, rel: [0, -1, -3, -3, -3, 0] },
  E: { rootString: 6, rel: [0, 2, 2, 1, 0, 0] },
  D: { rootString: 4, rel: [null, null, 0, 2, 3, 2] },
};
const CAGED_MINOR: Partial<Record<"A" | "E" | "D", { rootString: number; rel: (number | null)[] }>> = {
  A: { rootString: 5, rel: [null, 0, 2, 2, 1, 0] },
  E: { rootString: 6, rel: [0, 2, 2, 0, 0, 0] },
  D: { rootString: 4, rel: [null, null, 0, 2, 3, 1] },
};

export type CagedName = keyof typeof CAGED;
export const CAGED_ORDER: CagedName[] = ["C", "A", "G", "E", "D"];

/** One CAGED shape of a major (or minor) chord, at the lowest place it fits (no fret below 0). */
export function cagedShape(root: string, shape: CagedName, minor = false): { frets: Shape; rootFret: number } | null {
  const t = minor ? CAGED_MINOR[shape as "A" | "E" | "D"] : CAGED[shape];
  if (!t) return null;
  const want = pcOf(parseNote(root));
  const low = Math.min(...t.rel.filter((r): r is number => r !== null));
  let rootFret = ((want - OPEN[t.rootString]) % 12 + 12) % 12;
  while (rootFret + low < 0) rootFret += 12;
  const lowFirst = t.rel.map((r) => (r === null ? -1 : rootFret + r));
  return { frets: lowFirst.reverse(), rootFret };
}

/** All five shapes of a major chord, in the order they climb the neck from the open position. */
export function cagedClimb(root: string): { shape: CagedName; frets: Shape; lowest: number }[] {
  const all = CAGED_ORDER.map((s) => {
    const c = cagedShape(root, s)!;
    const used = c.frets.filter((f) => f >= 0);
    return { shape: s, frets: c.frets, lowest: Math.min(...used) };
  });
  // CAGED order, starting from whichever shape sits lowest
  const start = all.reduce((b, x, i) => (x.lowest < all[b].lowest ? i : b), 0);
  return [...all.slice(start), ...all.slice(0, start)];
}

/** Every fret of a shape sounds one of the chord's notes. */
export function shapeFits(frets: Shape, symbol: string): boolean {
  const pcs = chordPcs(symbol);
  return frets.every((f, i) => f < 0 || pcs.includes(pcAt(i + 1, f)));
}

/** The lowest sounding note of a shape (its bass). */
export function bassOf(frets: Shape): number | null {
  for (let s = 6; s >= 1; s--) if (frets[s - 1] >= 0) return pcAt(s, frets[s - 1]);
  return null;
}

/**
 * Three-note shapes of a chord on three neighbouring strings (one note per
 * string, all three chord notes, within `span` frets), up to `maxFret`.
 */
export function triadShapes(symbol: string, strings: [number, number, number] = [3, 2, 1], maxFret = 15, span = 3): { frets: [number, number, number]; bass: string }[] {
  const notes = chordNotes(symbol);
  const pcs = notes.map((n) => pcOf(parseNote(n)));
  if (pcs.length !== 3) throw new Error("triads only");
  const out: { frets: [number, number, number]; bass: string }[] = [];
  const options = strings.map((s) => {
    const o: number[] = [];
    for (let f = 0; f <= maxFret; f++) if (pcs.includes(pcAt(s, f))) o.push(f);
    return o;
  });
  for (const a of options[0])
    for (const b of options[1])
      for (const c of options[2]) {
        const fr: [number, number, number] = [a, b, c];
        const got = new Set(fr.map((f, i) => pcAt(strings[i], f)));
        if (got.size !== 3) continue;
        if (Math.max(...fr) - Math.min(...fr) > span) continue;
        out.push({ frets: fr, bass: notes[pcs.indexOf(pcAt(strings[0], a))] });
      }
  return out.sort((x, y) => Math.min(...x.frets) - Math.min(...y.frets));
}

/** Root position, 1st or 2nd inversion: which chord note is at the bottom. */
export function inversionName(symbol: string, bass: string): string {
  const n = chordNotes(symbol);
  return bass === n[0] ? "root position" : bass === n[1] ? "1st inversion" : bass === n[2] ? "2nd inversion" : "?";
}

// --- Note lengths ------------------------------------------------------------------

/** How many beats each note lasts in 4/4 (quarter note = 1 beat). */
export const NOTE_BEATS = { whole: 4, half: 2, quarter: 1, eighth: 0.5, sixteenth: 0.25, "eighth triplet": 1 / 3 } as const;

/** Seconds per beat at a tempo. */
export function beatSeconds(bpm: number): number {
  return 60 / bpm;
}

// --- Intervals as shapes ------------------------------------------------------------

/** Half steps from string s up to the next thinner string (4 from G to B, else 5). */
export function stringGap(s: number): number {
  return OPEN[s - 1] - OPEN[s];
}

/** Where an interval lands on the next thinner string: frets to move (+ up the neck, − down). */
export function acrossOne(s: number, i: IntervalName): number {
  return INTERVALS[i].semis - stringGap(s);
}

/** Scale notes from a root note up one octave, as fret positions near the root. */
export function scaleBox(root: string, kind: ScaleName, rootString: number, below = 1, above = 3): { s: number; f: number; deg: number }[] {
  const r = pcOf(parseNote(root));
  const rootFret = ((r - OPEN[rootString]) % 12 + 12) % 12 || 12;
  const rootMidi = midiAt(rootString, rootFret);
  const pcs = SCALES[kind].map((i) => (r + INTERVALS[i].semis) % 12);
  const out: { s: number; f: number; deg: number }[] = [];
  for (let s = rootString; s >= 1; s--)
    for (let f = Math.max(0, rootFret - below); f <= rootFret + above; f++) {
      const m = midiAt(s, f);
      if (m < rootMidi || m > rootMidi + 12) continue;
      const k = pcs.indexOf(m % 12);
      if (k < 0) continue;
      // each pitch once: the lower string's position wins
      if (out.some((o) => midiAt(o.s, o.f) === m)) continue;
      out.push({ s, f, deg: k + 1 });
    }
  return out;
}
