// Music facts checked against known answers (any chord book or theory
// textbook gives the same), so lessons can't teach a wrong fact.
import { describe, expect, it } from "vitest";
import {
  bassOf,
  cagedClimb,
  cagedShape,
  chordNotes,
  diatonic,
  fromBook,
  intervalBetween,
  inversionName,
  keySignature,
  MAJOR_KEYS,
  midiAt,
  octaveShape,
  parseNote,
  pcAt,
  pcName,
  positionsOf,
  pretty,
  progression,
  relativeMinor,
  scale,
  shapeFits,
  stepPattern,
  triadShapes,
  upName,
  withCapo,
} from "../../src/theory/music";

describe("notes and intervals", () => {
  it("spells intervals with the right letter", () => {
    expect(upName("C", "M3")).toBe("E");
    expect(upName("C", "m3")).toBe("Eb");
    expect(upName("A", "M3")).toBe("C#");
    expect(upName("E", "P5")).toBe("B");
    expect(upName("B", "P5")).toBe("F#");
    expect(upName("B", "d5")).toBe("F");
    expect(upName("F", "P4")).toBe("Bb");
    expect(upName("G#", "M3")).toBe("B#");
    expect(upName("C", "P8")).toBe("C");
    expect(upName("C", "M9")).toBe("D");
  });

  it("names the interval between two notes", () => {
    expect(intervalBetween(parseNote("C"), parseNote("E"))).toBe("M3");
    expect(intervalBetween(parseNote("A"), parseNote("C"))).toBe("m3");
    expect(intervalBetween(parseNote("D"), parseNote("A"))).toBe("P5");
    expect(intervalBetween(parseNote("E"), parseNote("A"))).toBe("P4");
    expect(intervalBetween(parseNote("F"), parseNote("B"))).toBe("A4");
    expect(intervalBetween(parseNote("B"), parseNote("F"))).toBe("d5");
    expect(intervalBetween(parseNote("G"), parseNote("F"))).toBe("m7");
  });

  it("prints sharps and flats", () => {
    expect(pretty("Bb")).toBe("B♭");
    expect(pretty("F#m")).toBe("F♯m");
    expect(pretty("B")).toBe("B");
    expect(pretty("Bbm7b5")).toBe("B♭m7b5");
  });
});

describe("scales", () => {
  it("major scales", () => {
    expect(scale("C", "major")).toEqual(["C", "D", "E", "F", "G", "A", "B"]);
    expect(scale("G", "major")).toEqual(["G", "A", "B", "C", "D", "E", "F#"]);
    expect(scale("D", "major")).toEqual(["D", "E", "F#", "G", "A", "B", "C#"]);
    expect(scale("A", "major")).toEqual(["A", "B", "C#", "D", "E", "F#", "G#"]);
    expect(scale("E", "major")).toEqual(["E", "F#", "G#", "A", "B", "C#", "D#"]);
    expect(scale("F", "major")).toEqual(["F", "G", "A", "Bb", "C", "D", "E"]);
    expect(scale("Bb", "major")).toEqual(["Bb", "C", "D", "Eb", "F", "G", "A"]);
    expect(scale("Eb", "major")).toEqual(["Eb", "F", "G", "Ab", "Bb", "C", "D"]);
    expect(scale("F#", "major")).toEqual(["F#", "G#", "A#", "B", "C#", "D#", "E#"]);
  });

  it("every major key uses each letter once", () => {
    for (const k of MAJOR_KEYS) expect(new Set(scale(k, "major").map((n) => n[0])).size).toBe(7);
  });

  it("key signatures", () => {
    expect(keySignature("C")).toBe(0);
    expect(keySignature("G")).toBe(1);
    expect(keySignature("D")).toBe(2);
    expect(keySignature("A")).toBe(3);
    expect(keySignature("E")).toBe(4);
    expect(keySignature("B")).toBe(5);
    expect(keySignature("F#")).toBe(6);
    expect(keySignature("F")).toBe(-1);
    expect(keySignature("Bb")).toBe(-2);
    expect(keySignature("Eb")).toBe(-3);
    expect(keySignature("Ab")).toBe(-4);
    expect(keySignature("Db")).toBe(-5);
  });

  it("minor and pentatonic", () => {
    expect(scale("A", "minor")).toEqual(["A", "B", "C", "D", "E", "F", "G"]);
    expect(scale("E", "minor")).toEqual(["E", "F#", "G", "A", "B", "C", "D"]);
    expect(scale("D", "minor")).toEqual(["D", "E", "F", "G", "A", "Bb", "C"]);
    expect(scale("A", "minor pentatonic")).toEqual(["A", "C", "D", "E", "G"]);
    expect(scale("E", "minor pentatonic")).toEqual(["E", "G", "A", "B", "D"]);
    expect(scale("C", "major pentatonic")).toEqual(["C", "D", "E", "G", "A"]);
    expect(scale("G", "major pentatonic")).toEqual(["G", "A", "B", "D", "E"]);
  });

  it("step patterns", () => {
    expect(stepPattern("major")).toEqual(["W", "W", "H", "W", "W", "W", "H"]);
    expect(stepPattern("minor")).toEqual(["W", "H", "W", "W", "H", "W", "W"]);
    expect(stepPattern("minor pentatonic")).toEqual(["W+H", "W", "W", "W+H", "W"]);
  });

  it("relative minors", () => {
    expect(relativeMinor("C")).toBe("A");
    expect(relativeMinor("G")).toBe("E");
    expect(relativeMinor("D")).toBe("B");
    expect(relativeMinor("A")).toBe("F#");
    expect(relativeMinor("E")).toBe("C#");
    expect(relativeMinor("F")).toBe("D");
    expect(relativeMinor("Bb")).toBe("G");
  });
});

describe("chords", () => {
  it("spells chords", () => {
    expect(chordNotes("C")).toEqual(["C", "E", "G"]);
    expect(chordNotes("Am")).toEqual(["A", "C", "E"]);
    expect(chordNotes("D")).toEqual(["D", "F#", "A"]);
    expect(chordNotes("E")).toEqual(["E", "G#", "B"]);
    expect(chordNotes("F")).toEqual(["F", "A", "C"]);
    expect(chordNotes("Bm")).toEqual(["B", "D", "F#"]);
    expect(chordNotes("Bdim")).toEqual(["B", "D", "F"]);
    expect(chordNotes("Caug")).toEqual(["C", "E", "G#"]);
    expect(chordNotes("G7")).toEqual(["G", "B", "D", "F"]);
    expect(chordNotes("Cmaj7")).toEqual(["C", "E", "G", "B"]);
    expect(chordNotes("Am7")).toEqual(["A", "C", "E", "G"]);
    expect(chordNotes("E7")).toEqual(["E", "G#", "B", "D"]);
    expect(chordNotes("Dsus2")).toEqual(["D", "E", "A"]);
    expect(chordNotes("Dsus4")).toEqual(["D", "G", "A"]);
    expect(chordNotes("Asus4")).toEqual(["A", "D", "E"]);
    expect(chordNotes("Cadd9")).toEqual(["C", "E", "G", "D"]);
    expect(chordNotes("E5")).toEqual(["E", "B"]);
    expect(chordNotes("Bbm")).toEqual(["Bb", "Db", "F"]);
    expect(chordNotes("F#m")).toEqual(["F#", "A", "C#"]);
    expect(chordNotes("Bm7b5")).toEqual(["B", "D", "F", "A"]);
  });

  it("the usual open shapes hold only their chord's notes", () => {
    const book: Record<string, string> = {
      C: "x32010", A: "x02220", G: "320003", E: "022100", D: "xx0232",
      Am: "x02210", Em: "022000", Dm: "xx0231", F: "133211", Bm: "x24432",
      E7: "020100", A7: "x02020", D7: "xx0212", G7: "320001", C7: "x32310", B7: "x21202",
      Am7: "x02010", Em7: "022030", Dm7: "xx0211", Cmaj7: "x32000", Fmaj7: "xx3210", Amaj7: "x02120", Dmaj7: "xx0222",
      Asus2: "x02200", Asus4: "x02230", Dsus2: "xx0230", Dsus4: "xx0233", Esus4: "022200", Cadd9: "x32030",
    };
    for (const [name, s] of Object.entries(book)) expect(shapeFits(fromBook(s), name), name).toBe(true);
    // and the bass is the root for these
    expect(pcName(bassOf(fromBook(book.C))!)).toBe("C");
    expect(pcName(bassOf(fromBook(book.G))!)).toBe("G");
  });
});

describe("keys", () => {
  it("chord families", () => {
    expect(diatonic("C").map((d) => d.chord)).toEqual(["C", "Dm", "Em", "F", "G", "Am", "Bdim"]);
    expect(diatonic("G").map((d) => d.chord)).toEqual(["G", "Am", "Bm", "C", "D", "Em", "F#dim"]);
    expect(diatonic("D").map((d) => d.chord)).toEqual(["D", "Em", "F#m", "G", "A", "Bm", "C#dim"]);
    expect(diatonic("A").map((d) => d.chord)).toEqual(["A", "Bm", "C#m", "D", "E", "F#m", "G#dim"]);
    expect(diatonic("E").map((d) => d.chord)).toEqual(["E", "F#m", "G#m", "A", "B", "C#m", "D#dim"]);
    expect(diatonic("F").map((d) => d.chord)).toEqual(["F", "Gm", "Am", "Bb", "C", "Dm", "Edim"]);
    expect(diatonic("C", true).map((d) => d.chord)).toEqual(["Cmaj7", "Dm7", "Em7", "Fmaj7", "G7", "Am7", "Bm7b5"]);
    expect(diatonic("C").map((d) => d.roman)).toEqual(["I", "ii", "iii", "IV", "V", "vi", "vii°"]);
  });

  it("progressions by number", () => {
    expect(progression("G", [1, 5, 6, 4])).toEqual(["G", "D", "Em", "C"]);
    expect(progression("C", [1, 5, 6, 4])).toEqual(["C", "G", "Am", "F"]);
    expect(progression("D", [6, 4, 1, 5])).toEqual(["Bm", "G", "D", "A"]);
    expect(progression("C", [2, 5, 1])).toEqual(["Dm", "G", "C"]);
  });

  it("capo", () => {
    expect(withCapo("G", 2)).toBe("A");
    expect(withCapo("Em", 3)).toBe("Gm");
    expect(withCapo("C", 1)).toBe("C#");
    expect(withCapo("D", 1)).toBe("Eb");
    expect(withCapo("Am", 2)).toBe("Bm");
    expect(withCapo("E", 0)).toBe("E");
  });
});

describe("fretboard", () => {
  it("notes on the strings", () => {
    expect(midiAt(6, 0)).toBe(40); // E2
    expect(midiAt(1, 0)).toBe(64); // E4
    expect(pcName(pcAt(6, 3))).toBe("G");
    expect(pcName(pcAt(6, 5))).toBe("A");
    expect(pcName(pcAt(6, 8))).toBe("C");
    expect(pcName(pcAt(5, 3))).toBe("C");
    expect(pcName(pcAt(5, 5))).toBe("D");
    expect(pcName(pcAt(5, 7))).toBe("E");
    expect(pcName(pcAt(4, 5))).toBe("G");
    expect(pcName(pcAt(3, 4))).toBe("B");
    expect(pcName(pcAt(2, 1))).toBe("C");
    expect(pcName(pcAt(6, 12))).toBe("E");
    expect(pcName(pcAt(5, 1))).toBe("A#/Bb");
  });

  it("the 5th-fret rule (and the B string's 4th)", () => {
    for (const [s, f] of [[6, 5], [5, 5], [4, 5], [2, 5]]) expect(midiAt(s, f)).toBe(midiAt(s - 1, 0));
    expect(midiAt(3, 4)).toBe(midiAt(2, 0));
  });

  it("octave shapes", () => {
    for (let s = 3; s <= 6; s++)
      for (let f = 0; f <= 10; f++) {
        const o = octaveShape(s, f)!;
        expect(midiAt(o.string, o.fret)).toBe(midiAt(s, f) + 12);
      }
    expect(octaveShape(6, 3)).toEqual({ string: 4, fret: 5 });
    expect(octaveShape(4, 5)).toEqual({ string: 2, fret: 8 });
  });

  it("every C up to fret 12", () => {
    expect(positionsOf(0, 12).length).toBe(6); // E8 A3 D10 G5 B1 e8
    expect(positionsOf(0, 12, [5])).toEqual([{ string: 5, fret: 3 }]);
  });
});

describe("CAGED and triads", () => {
  it("each shape is the chord, with its root at the root fret", () => {
    for (const k of ["C", "G", "D", "A", "E", "F", "Bb"])
      for (const s of ["C", "A", "G", "E", "D"] as const) {
        const c = cagedShape(k, s)!;
        expect(shapeFits(c.frets, k), `${k} ${s}`).toBe(true);
        expect(c.frets.every((f) => f <= 17)).toBe(true);
      }
    for (const k of ["Am", "Em", "Dm", "Bm", "F#m"])
      for (const s of ["A", "E", "D"] as const) expect(shapeFits(cagedShape(k.replace("m", ""), s, true)!.frets, k), `${k} ${s}`).toBe(true);
  });

  it("C climbs C A G E D, G climbs G E D C A", () => {
    expect(cagedClimb("C").map((c) => c.shape).join("")).toBe("CAGED");
    expect(cagedClimb("G").map((c) => c.shape).join("")).toBe("GEDCA");
    expect(cagedClimb("C")[1].frets).toEqual([3, 5, 5, 5, 3, -1]); // A shape at fret 3
    expect(cagedClimb("C")[3].frets).toEqual([8, 8, 9, 10, 10, 8]); // E shape at fret 8
  });

  it("triads on G B e", () => {
    const t = triadShapes("C");
    expect(t.length).toBeGreaterThanOrEqual(3);
    for (const x of t) expect(shapeFits([x.frets[2], x.frets[1], x.frets[0], -1, -1, -1], "C")).toBe(true);
    const names = new Set(t.map((x) => inversionName("C", x.bass)));
    expect(names).toEqual(new Set(["root position", "1st inversion", "2nd inversion"]));
    // the familiar one: frets 0 1 0 = G C E (2nd inversion)
    expect(t.find((x) => x.frets.join() === "0,1,0")?.bass).toBe("G");
  });
});

describe("interval shapes and scale boxes", async () => {
  const m = await import("../../src/theory/music");
  it("moving to the next string", () => {
    expect(m.acrossOne(6, "P4")).toBe(0);
    expect(m.acrossOne(6, "P5")).toBe(2);
    expect(m.acrossOne(6, "M3")).toBe(-1);
    expect(m.acrossOne(6, "m3")).toBe(-2);
    expect(m.acrossOne(3, "P4")).toBe(1); // G → B
    expect(m.acrossOne(3, "P5")).toBe(3);
    expect(m.acrossOne(3, "M3")).toBe(0);
    for (let s = 2; s <= 6; s++)
      for (const i of ["m3", "M3", "P4", "P5", "M6"] as const)
        expect(m.midiAt(s - 1, 5 + m.acrossOne(s, i)) - m.midiAt(s, 5)).toBe(m.INTERVALS[i].semis);
  });

  it("one-octave major scale from the low E (G at fret 3)", () => {
    const b = m.scaleBox("G", "major", 6);
    expect(b.map((x) => `${x.s}:${x.f}`)).toEqual(["6:3", "6:5", "5:2", "5:3", "5:5", "4:2", "4:4", "4:5"]);
    expect(b.map((x) => x.deg)).toEqual([1, 2, 3, 4, 5, 6, 7, 1]);
  });

  it("one-octave major scale from the A string (C at fret 3)", () => {
    const b = m.scaleBox("C", "major", 5);
    expect(b.map((x) => `${x.s}:${x.f}`)).toEqual(["5:3", "5:5", "4:2", "4:3", "4:5", "3:2", "3:4", "3:5"]);
  });

  it("A minor pentatonic box 1 at fret 5", () => {
    const pcs = m.scale("A", "minor pentatonic").map((n) => m.pcOf(m.parseNote(n)));
    const box: Record<number, number[]> = { 6: [5, 8], 5: [5, 7], 4: [5, 7], 3: [5, 7], 2: [5, 8], 1: [5, 8] };
    for (const [s, fs] of Object.entries(box)) for (const f of fs) expect(pcs).toContain(m.pcAt(Number(s), f));
  });
});
