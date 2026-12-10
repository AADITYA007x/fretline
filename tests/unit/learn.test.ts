// The course checked like code: every diagram's note names are the real
// notes at those frets, every quiz answer is right, every lesson is
// complete, and the chord boxes hold their chord's notes.
import { describe, expect, it } from "vitest";
import { allLessons, COURSE } from "../../src/learn/course";
import { GENERATORS } from "../../src/learn/quiz";
import { pickTarget } from "../../src/learn/quiz";
import { bassOf, chordNotes, fromBook, intervalBetween, keySignature, parseNote, pcAt, pcName, pcOf, relativeMinor, scale, shapeFits, withCapo } from "../../src/theory/music";

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

const unpretty = (x: string) => x.replace(/♯/g, "#").replace(/♭/g, "b");

describe("the course", () => {
  const all = allLessons();

  it("has unique ids and complete lessons", () => {
    const ids = all.map((x) => x.lesson.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { lesson: l } of all) {
      expect(l.title, l.id).toBeTruthy();
      expect(l.goal, l.id).toBeTruthy();
      expect(l.why, l.id).toBeTruthy();
      expect(l.steps.length, l.id).toBeGreaterThan(0);
      expect(l.tick, l.id).toBeTruthy();
      expect(l.read.length, l.id).toBeGreaterThan(0);
    }
    expect(all.length).toBeGreaterThanOrEqual(45);
  });

  it("every diagram names the right note at each fret", () => {
    let checked = 0;
    for (const { lesson } of all)
      for (const b of lesson.read) {
        if (typeof b !== "object" || !("neck" in b)) continue;
        for (const m of b.neck) {
          if (!m.label || !/^[A-G][♯♭]?$/.test(m.label)) continue;
          expect(pcOf(parseNote(unpretty(m.label))), `${lesson.id} ${m.s}:${m.f} ${m.label}`).toBe(pcAt(m.s, m.f));
          checked++;
        }
      }
    expect(checked).toBeGreaterThan(50);
  });

  it("every chord box holds only its chord's notes", () => {
    for (const { lesson } of all)
      for (const b of lesson.read)
        if (typeof b === "object" && "chords" in b) for (const c of b.chords) {
            // a slash chord: the chord's notes, with that bass at the bottom
            const [name, bass] = c.name.split("/");
            const frets = fromBook(c.frets);
            expect(shapeFits(frets, name), `${lesson.id} ${c.name}`).toBe(true);
            if (bass) expect(pcName(bassOf(frets)!).split("/")).toContain(bass);
          }
  });

  it("checks use real generators and sensible numbers", () => {
    for (const { lesson: l } of all) {
      const c = l.check;
      if (!c) continue;
      if (c.type === "quiz") for (const g of c.gens) expect(GENERATORS[g], `${l.id} ${g}`).toBeTypeOf("function");
      if ("count" in c) expect(c.pass, l.id).toBeLessThanOrEqual(c.count);
    }
    for (const { lesson: l } of all) if (l.trainer) expect(l.trainer.goal, l.id).toBeGreaterThanOrEqual(l.trainer.start);
  });

  it("modules are numbered 0–8 in order", () => {
    expect(COURSE.map((m) => m.n)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe("quiz questions", () => {
  it("always have one right answer among distinct choices", () => {
    for (const [name, gen] of Object.entries(GENERATORS)) {
      const rng = seeded(name.length * 97 + 3);
      for (let i = 0; i < 200; i++) {
        const q = gen(rng);
        expect(q.choices.length, name).toBeGreaterThanOrEqual(2);
        expect(new Set(q.choices).size, `${name}: ${q.choices}`).toBe(q.choices.length);
        expect(q.answer, name).toBeGreaterThanOrEqual(0);
        expect(q.answer, name).toBeLessThan(q.choices.length);
      }
    }
  });

  it("fret questions: the answer is the note at that fret", () => {
    const rng = seeded(7);
    for (let i = 0; i < 300; i++) {
      const q = GENERATORS["fret-any"](rng);
      const m = /String (\w+).*fret (\d+)/.exec(q.prompt)!;
      const s = ["", "e", "B", "G", "D", "A", "E"].indexOf(m[1]);
      expect(q.choices[q.answer]).toBe(pcName(pcAt(s, Number(m[2]))).replace(/#/g, "♯").replace(/(?<=[A-G])b/g, "♭"));
    }
  });

  it("scale, chord, key and capo answers agree with the engine", () => {
    const rng = seeded(11);
    for (let i = 0; i < 200; i++) {
      const s = GENERATORS["scale-spell"](rng);
      const k = /the (\S+) major/.exec(s.prompt)![1];
      expect(unpretty(s.choices[s.answer]).split(" ")).toEqual(scale(unpretty(k), "major"));

      const c = GENERATORS["chord-spell"](rng);
      const sym = /make (\S+)\?/.exec(c.prompt)![1];
      expect(unpretty(c.choices[c.answer]).split(" ")).toEqual(chordNotes(unpretty(sym)));

      const r = GENERATORS["relative-minor"](rng);
      const key = /of (\S+) major/.exec(r.prompt)![1];
      expect(unpretty(r.choices[r.answer])).toBe(`${relativeMinor(unpretty(key))} minor`);

      const cap = GENERATORS["capo"](rng);
      const [, fret, shape] = /fret (\d+), you play the (\S+) shape/.exec(cap.prompt)!;
      expect(unpretty(cap.choices[cap.answer])).toBe(withCapo(unpretty(shape), Number(fret)));

      const ks = GENERATORS["key-sig"](rng);
      const kk = unpretty(/in (\S+) major/.exec(ks.prompt)![1]);
      const n = keySignature(kk);
      expect(ks.choices[ks.answer]).toMatch(n === 0 ? /No sharps/ : n > 0 ? new RegExp(`^${n} sharp`) : new RegExp(`^${-n} flat`));

      const iv = GENERATORS["interval-name"](rng);
      const [, a, b] = /^(\S+) up to (\S+) is/.exec(iv.prompt)!;
      const name = intervalBetween(parseNote(unpretty(a)), parseNote(unpretty(b)));
      expect(name).not.toBeNull();
    }
  });
});

describe("note games", () => {
  it("naturals only when asked, inside the range", () => {
    const rng = seeded(5);
    for (let i = 0; i < 500; i++) {
      const t = pickTarget([6, 5], 12, true, rng);
      expect([0, 2, 4, 5, 7, 9, 11]).toContain(t.pc);
      expect(t.f).toBeLessThanOrEqual(12);
      expect(t.pc).toBe(pcAt(t.s, t.f));
    }
  });
});

describe("ear questions", async () => {
  const ear = await import("../../src/learn/ear");
  const m = await import("../../src/theory/music");
  it("the home note is the key's note 1, after chords from that key", () => {
    const rng = seeded(3);
    for (let i = 0; i < 300; i++) {
      const q = ear.earHome(rng);
      const key = /note 1 of (\S+) major/.exec(q.explain)![1].replace("♭", "b").replace("♯", "#");
      const notes = q.groups.slice(-3).map((g) => g[0]);
      expect(notes[q.answer] % 12).toBe(m.pcOf(m.parseNote(key)));
      // the others aren't home
      notes.forEach((n, k) => k !== q.answer && expect(n % 12).not.toBe(m.pcOf(m.parseNote(key))));
      const chords = q.groups.slice(0, -3);
      expect(chords.length).toBeGreaterThanOrEqual(4);
      const scalePcs = m.scale(key, "major").map((n) => m.pcOf(m.parseNote(n)));
      for (const c of chords) for (const n of c) expect(scalePcs).toContain(n % 12);
    }
  });

  it("progressions: the right numbers make the chords played", () => {
    const rng = seeded(9);
    for (let i = 0; i < 300; i++) {
      for (const bass of [false, true]) {
        const q = ear.earProgression(rng, bass);
        expect(new Set(q.choices).size).toBe(4);
        const key = /in (\S+) major/.exec(q.prompt)![1].replace("♭", "b").replace("♯", "#");
        const nums = q.choices[q.answer].split("–").map(Number);
        const chords = m.progression(key, nums);
        q.groups.forEach((g, k) => {
          const pcs = m.chordPcs(chords[k]);
          expect(g[0] % 12).toBe(pcs[0]); // the bass is the root
          if (!bass) expect(g.map((n) => n % 12).sort()).toEqual([...pcs].sort());
        });
      }
    }
  });
});

describe("no question more than twice", async () => {
  const { pickFresh, GENERATORS: G, pickTarget: pt } = await import("../../src/learn/quiz");
  it("pickFresh prefers new ones, caps at 2, never repeats back to back", () => {
    const seen = new Map<string, number>();
    let last: string | null = null;
    const rng = seeded(1);
    const got: string[] = [];
    for (let i = 0; i < 8; i++) {
      const x = pickFresh(() => String(Math.floor(rng() * 4)), (v) => v, seen, last);
      got.push(x);
      last = x;
    }
    for (const v of ["0", "1", "2", "3"]) expect(got.filter((g) => g === v).length).toBe(2);
    for (let i = 1; i < got.length; i++) expect(got[i]).not.toBe(got[i - 1]);
  });

  it("every check has enough different questions for its length", () => {
    for (const { lesson: l } of allLessons()) {
      const c = l.check;
      if (!c) continue;
      const keys = new Set<string>();
      const rng = seeded(l.id.length);
      for (let i = 0; i < 3000; i++) {
        if (c.type === "quiz") keys.add(G[c.gens[i % c.gens.length]](rng).prompt);
        else if (c.type === "name-fret") {
          const t = pt(c.strings, c.to, !!c.naturals, rng);
          keys.add(`${t.s}:${t.f}`);
        } else if (c.type === "play-note" || c.type === "find-all") keys.add(String(pt(c.type === "find-all" ? [6, 5] : c.strings, c.type === "find-all" ? 11 : c.to, !!c.naturals, rng).pc));
        else keys.add(String(i)); // ear games: random sounds, not a fixed list
      }
      const asked = c.type === "find-all" ? c.rounds : c.count;
      expect(keys.size * 2, `${l.id}: ${keys.size} different for ${asked}`).toBeGreaterThanOrEqual(asked);
    }
  });
});

describe("note generator", async () => {
  const g = await import("../../src/learn/notegen");
  it("never the same note twice in a row; naturals when asked; string as set", () => {
    const rng = seeded(4);
    let last;
    for (let i = 0; i < 500; i++) {
      const s = { ...g.GEN_DEFAULTS, extra: (["none", "sharps", "flats", "both"] as const)[i % 4], string: [-1, 0, 5][i % 3] };
      const n = g.nextNote(s, rng, last);
      if (last) expect(n.pc).not.toBe(last.pc);
      if (s.extra === "none") expect([0, 2, 4, 5, 7, 9, 11]).toContain(n.pc);
      if (s.extra === "sharps") expect(n.name).not.toContain("♭");
      if (s.extra === "flats") expect(n.name).not.toContain("♯");
      if (s.string === 0) expect(n.string).toBe(0);
      if (s.string === 5) expect(n.string).toBe(5);
      if (s.string === -1) expect(n.string).toBeGreaterThanOrEqual(1);
      // the name is that note (♯ or ♭ spelling)
      const pc = m2.pcOf(m2.parseNote(n.name.replace("♯", "#").replace("♭", "b")));
      expect(pc).toBe(n.pc);
      last = n;
    }
  });

  it("speeds up in steps, never below the fastest", () => {
    const s = { ...g.GEN_DEFAULTS, start: 4, fastest: 1.5, step: 0.25, every: 8, speedUp: true };
    expect(g.secondsFor(s, 0)).toBe(4);
    expect(g.secondsFor(s, 7)).toBe(4);
    expect(g.secondsFor(s, 8)).toBe(3.75);
    expect(g.secondsFor(s, 1000)).toBe(1.5);
    expect(g.secondsFor({ ...s, speedUp: false }, 1000)).toBe(4);
  });
});
const m2 = await import("../../src/theory/music");

describe("YouTube searches", async () => {
  const { YT } = await import("../../src/learn/content/youtube");
  it("every lesson has its own search, and none is left over", () => {
    const ids = allLessons().map((x) => x.lesson.id);
    for (const id of ids) expect(YT[id], id).toBeTruthy();
    for (const k of Object.keys(YT)) expect(ids, k).toContain(k);
  });
});
