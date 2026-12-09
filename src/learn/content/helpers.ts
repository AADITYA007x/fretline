// Diagram marks made from the music engine, so pictures can't disagree
// with the facts.
import { cagedShape, chordPcs, DEGREE, inversionName, triadShapes, INTERVALS, midiAt, parseNote, pcAt, pcName, pcOf, positionsOf, pretty, SCALES, scaleBox, type CagedName, type ScaleName } from "../../theory/music";
import type { Mark } from "../neck";

const short = (pc: number) => pretty(pcName(pc).split("/")[0]);
const isNatural = (pc: number) => [0, 2, 4, 5, 7, 9, 11].includes(pc);

/** Every note on some strings, named (naturals only if asked). */
export function namesOn(strings: number[], to = 12, naturalsOnly = false, from = 0): Mark[] {
  const out: Mark[] = [];
  for (const s of strings)
    for (let f = from; f <= to; f++) {
      const pc = pcAt(s, f);
      if (naturalsOnly && !isNatural(pc)) continue;
      out.push({ s, f, label: short(pc), role: isNatural(pc) ? "plain" : "faint" });
    }
  return out;
}

/** Every place a note is, up to a fret. */
export function allOf(note: string, to = 12): Mark[] {
  const pc = pcOf(parseNote(note));
  return positionsOf(pc, to).map((p) => ({ s: p.string, f: p.fret, label: pretty(note), role: "root" as const }));
}

/** A one-octave scale shape from a root, labelled with degrees or names. */
export function scaleMarks(root: string, kind: ScaleName, rootString: number, label: "deg" | "name" = "deg"): Mark[] {
  const r = pcOf(parseNote(root));
  return scaleBox(root, kind, rootString).map((x) => {
    const pc = midiAt(x.s, x.f) % 12;
    return { s: x.s, f: x.f, label: label === "deg" ? String(x.deg) : short(pc), role: pc === r ? ("root" as const) : ("plain" as const) };
  });
}

/** Every note of a scale in a fret window, roots marked. */
export function scaleWindow(root: string, kind: ScaleName, from: number, to: number, label: "deg" | "name" = "name"): Mark[] {
  const r = pcOf(parseNote(root));
  const pcs = SCALES[kind].map((i) => (r + INTERVALS[i].semis) % 12);
  const out: Mark[] = [];
  for (let s = 1; s <= 6; s++)
    for (let f = from; f <= to; f++) {
      const pc = pcAt(s, f);
      const k = pcs.indexOf(pc);
      if (k < 0) continue;
      out.push({ s, f, label: label === "deg" ? DEGREE[SCALES[kind][k]] : short(pc), role: pc === r ? "root" : "plain" });
    }
  return out;
}

/** Chord shape frets ("x32010", low E first) as marks with note names, the root marked. */
export function chordMarks(frets: string, symbol: string): Mark[] {
  const pcs = chordPcs(symbol);
  return [...frets]
    .map((c, i) => ({ s: 6 - i, c }))
    .filter((x) => x.c !== "x")
    .map((x) => {
      const f = Number(x.c);
      const pc = pcAt(x.s, f);
      return { s: x.s, f, label: short(pc), role: pc === pcs[0] ? ("root" as const) : ("tone" as const) };
    });
}

/** A CAGED shape of a chord as marks. */
export function cagedMarks(root: string, shape: CagedName, minor = false): Mark[] {
  const c = cagedShape(root, shape, minor)!;
  const r = pcOf(parseNote(root));
  return c.frets
    .map((f, i) => ({ s: i + 1, f }))
    .filter((x) => x.f >= 0)
    .map((x) => ({ s: x.s, f: x.f, label: short(pcAt(x.s, x.f)), role: pcAt(x.s, x.f) === r ? ("root" as const) : ("tone" as const) }));
}

/** MIDI numbers for listening examples. */
export function midisOf(notes: string[], octave = 4): number[] {
  let last = -1;
  return notes.map((n) => {
    let m = 12 * (octave + 1) + pcOf(parseNote(n));
    while (m <= last) m += 12;
    last = m;
    return m;
  });
}

export function chordMidis(symbol: string, octave = 3): number[] {
  const pcs = chordPcs(symbol);
  return midisOf(pcs.map((pc) => pcName(pc).split("/")[0]), octave);
}

/** The small three-string shapes of a triad on G B e (up to fret 12), as marks, and their inversions. */
export function triadMarks(symbol: string, maxFret = 12): { marks: Mark[]; shapes: { frets: number[]; inversion: string }[] } {
  const shapes = triadShapes(symbol, [3, 2, 1], maxFret).filter((t) => Math.max(...t.frets) <= maxFret);
  const root = chordPcs(symbol)[0];
  const marks: Mark[] = [];
  for (const t of shapes)
    t.frets.forEach((f, i) => {
      const s = 3 - i;
      if (marks.some((m) => m.s === s && m.f === f)) return;
      marks.push({ s, f, label: short(pcAt(s, f)), role: pcAt(s, f) === root ? "root" : "tone" });
    });
  return { marks, shapes: shapes.map((t) => ({ frets: t.frets, inversion: inversionName(symbol, t.bass) })) };
}
