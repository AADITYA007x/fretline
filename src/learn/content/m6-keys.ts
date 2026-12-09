import { diatonic, pretty, progression } from "../../theory/music";
import type { Module } from "../types";
import { chordMidis } from "./helpers";

const P = pretty;
const familyRow = (k: string) => [P(k), ...diatonic(k).map((d) => P(d.chord))];
const prog = (k: string, n: number[]) => progression(k, n).map(P).join(" – ");

export const M6: Module = {
  id: "m6",
  n: 6,
  title: "Keys and chord families",
  tagline: "Which chords belong together, and their numbers",
  hue: 190,
  chapters: [
    {
      id: "m6c1",
      title: "The seven chords of a key",
      lessons: [
        {
          id: "m6-family",
          title: "Building a key's chords",
          goal: "Build the seven chords of any major key.",
          why: "Most songs use only chords from one key. Knowing the family narrows 24+ possible chords down to about 6.",
          minutes: 15,
          read: [
            "Take the major scale and build a triad on each note, using **only notes from the scale** (every other note: 1-3-5, 2-4-6, 3-5-7…).",
            "In C: C-E-G = **C**, D-F-A = **Dm**, E-G-B = **Em**, F-A-C = **F**, G-B-D = **G**, A-C-E = **Am**, B-D-F = **Bdim**.",
            "The pattern is the same in **every** major key:",
            { table: [["I", "ii", "iii", "IV", "V", "vi", "vii°"], ["major", "minor", "minor", "major", "major", "minor", "dim"]] },
            "Capital Roman numerals = major, small = minor, ° = diminished.",
          ],
          steps: ["Build C's chords from C major on paper, as above.", "Build G's chords (G major has F♯).", "Quiz."],
          tick: "You can build the 7 chords of C and G from scratch, and pass the quiz.",
          check: { type: "quiz", gens: ["diatonic"], count: 10, pass: 9 },
        },
        {
          id: "m6-guitar-keys",
          title: "The guitar-friendly keys",
          goal: "Know the families of C, G, D, A and E by heart.",
          why: "These keys use open chords, so most guitar songs are in them (or use a capo to get there).",
          minutes: 15,
          read: [
            { table: [["Key", "I", "ii", "iii", "IV", "V", "vi", "vii°"], ...["C", "G", "D", "A", "E"].map(familyRow)] },
            "The **vii°** chord is rare in pop: most songs use I, IV, V and vi, sometimes ii and iii.",
          ],
          steps: ["For each key, play I, IV, V and vi (open chords).", "Cover the table and say G's family, then D's.", "Quiz: chord numbers."],
          tick: "You can say the I, IV, V and vi of C, G, D, A and E without looking, and pass the quiz.",
          check: { type: "quiz", gens: ["roman", "diatonic"], count: 10, pass: 9 },
        },
      ],
    },
    {
      id: "m6c2",
      title: "Numbers and common progressions",
      lessons: [
        {
          id: "m6-numbers",
          title: "Thinking in numbers",
          goal: "Describe a chord progression with numbers instead of names.",
          why: "Numbers work in every key. \"1–5–6–4\" is the same song in G or in C. Musicians call this the Nashville number system.",
          minutes: 10,
          read: [
            `**1–5–6–4** in G = ${prog("G", [1, 5, 6, 4])}. In C = ${prog("C", [1, 5, 6, 4])}. In D = ${prog("D", [1, 5, 6, 4])}.`,
            "Same pattern, same feeling, different height.",
            { listen: [{ label: "I in C (C)", midis: chordMidis("C"), together: true }, { label: "V (G)", midis: chordMidis("G"), together: true }, { label: "vi (Am)", midis: chordMidis("Am"), together: true }, { label: "IV (F)", midis: chordMidis("F"), together: true }] },
          ],
          steps: ["Play 1–5–6–4 in G, then in C, then in D.", "Quiz: turn numbers into chords."],
          tick: "You can turn any 4-number progression into chords in C, G or D, and pass the quiz.",
          check: { type: "quiz", gens: ["progression"], count: 8, pass: 7 },
        },
        {
          id: "m6-common",
          title: "The progressions you'll hear everywhere",
          goal: "Play the four most common pop progressions in three keys.",
          why: "When you work out songs by ear, these are your first guesses.",
          minutes: 20,
          read: [
            { table: [["Numbers", "In G", "Feel"], ["1–5–6–4", prog("G", [1, 5, 6, 4]), "the \"pop\" progression"], ["6–4–1–5", prog("G", [6, 4, 1, 5]), "same chords, starting sad"], ["1–6–4–5", prog("G", [1, 6, 4, 5]), "the 50s / doo-wop one"], ["1–4–5–1", prog("G", [1, 4, 5, 1]), "folk, blues, rock and roll"], ["2–5–1", prog("G", [2, 5, 1]), "jazz's favourite ending"]] },
          ],
          steps: ["Play each in G, 4 beats per chord.", "Then in C and D.", "Use the D–DU–UDU pattern (Module 2) or your fingerstyle pattern."],
          trainer: { start: 70, goal: 90, step: 4, beats: 4, sub: 2, bars: 4 },
          tick: "All four progressions in G, C and D, 4 beats per chord at 80 BPM without stopping.",
        },
      ],
    },
    {
      id: "m6c3",
      title: "Capo and changing key",
      lessons: [
        {
          id: "m6-capo",
          title: "What the capo really does",
          goal: "Say what a chord really sounds as with a capo.",
          why: "Many songs (and many YouTube lessons) use a capo. To talk about keys you need the real names.",
          minutes: 10,
          read: [
            "A capo raises **every string by one half step per fret**. The shapes stay the same; the sound moves up.",
            "Capo on 2 + G shape = **A** (G + 2 half steps). Capo on 3 + Em shape = **Gm**.",
            "So a song played with G-shape chords and capo 2 is really in **A**. The numbers (1–5–6–4) don't change.",
          ],
          steps: ["Capo on 2, play the G shape. Take the capo off and play an open A chord: same chord, a different voicing.", "Capo on 3, play Em, then without capo find Gm (E-shape barre at fret 3): same chord again.", "Quiz."],
          tick: "You can work out the real chord for any shape + capo in your head, and pass the quiz.",
          check: { type: "quiz", gens: ["capo"], count: 10, pass: 9 },
        },
        {
          id: "m6-transpose",
          title: "Moving a song to another key",
          goal: "Rewrite a song's chords in a different key.",
          why: "To fit your voice, to use easier shapes, or to play along with a recording in another key.",
          minutes: 15,
          read: [
            "1. Find the song's key and write its chords as **numbers**.",
            "2. Write the same numbers in the new key.",
            `Example: G – Em – C – D in G = 1–6–4–5. In D that's ${prog("D", [1, 6, 4, 5])}.`,
            "Or: use a capo and keep the shapes (Capo 2 + G shapes = key of A).",
          ],
          steps: ["Take a 4-chord song you know.", "Write it as numbers.", "Rewrite and play it in another key."],
          tick: "You moved one song you know into another key and played it.",
        },
      ],
    },
    {
      id: "m6c4",
      title: "Your own songs, in numbers",
      lessons: [
        {
          id: "m6-your-songs",
          title: "Keys and numbers of songs you play",
          goal: "Name the key and the chord numbers of songs you already play.",
          why: "This turns your own songs into theory you can use.",
          minutes: 20,
          read: [
            "**Finding the key from the chords:**",
            "1. Which chord does the song feel \"finished\" on? (Usually the last chord, and often the first.) That's probably **I** (or **vi** if it sounds sad).",
            "2. Check: do the other chords fit that key's family?",
            "3. Account for the capo: the real key is the shape key + the capo frets.",
            "Some songs borrow one chord from outside the key. That's normal: note it as \"outside\".",
          ],
          steps: ["Pick 3 songs you play (from Fretline lessons or not).", "For each: list the chords, find the key, write the numbers.", "Notice which progressions from the last chapter appear."],
          tick: "You've written the key and numbers for 3 of your songs.",
        },
      ],
    },
  ],
};
