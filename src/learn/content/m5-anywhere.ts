import type { Module } from "../types";
import { cagedMarks, triadMarks } from "./helpers";

const triC = triadMarks("C");
const triG = triadMarks("G");
const triAm = triadMarks("Am");
const triEm = triadMarks("Em");
const shapesText = (t: ReturnType<typeof triadMarks>) => t.shapes.map((s) => `${s.frets.join("-")} (${s.inversion})`).join(" · ");


export const M5: Module = {
  id: "m5",
  n: 5,
  title: "Chords anywhere",
  tagline: "Any chord, in several places on the neck",
  hue: 60,
  chapters: [
    {
      id: "m5c1",
      title: "Barre chords",
      lessons: [
        {
          id: "m5-e-shape",
          title: "The E-shape barre",
          goal: "Play any major or minor chord with its root on the low E.",
          why: "One shape, moved, gives you 12 major and 12 minor chords.",
          minutes: 15,
          read: [
            "Play an open E chord with fingers 2, 3, 4 (leaving finger 1 free). Slide it up one fret and lay finger 1 across all strings at fret 1 (a **barre**): that's **F**.",
            "The chord is named after the **root on the low E**: at fret 3 it's G, fret 5 A, fret 7 B, fret 8 C.",
            { chords: [{ name: "F", frets: "133211", caption: "fret 1" }, { name: "G", frets: "355433", caption: "fret 3" }, { name: "Fm", frets: "133111", caption: "minor: lift finger 2" }, { name: "Gm", frets: "355333" }] },
            "Minor: remove the finger on the G string (it was the major 3rd); the barre plays the minor 3rd.",
            "Tips: press with the **bony side** of finger 1, close to the fret. Thumb behind the neck, around the middle. Pull back slightly with the arm rather than squeezing harder.",
          ],
          watch: { q: "E shape barre chord F beginner tips" },
          steps: ["Play F, then each string one at a time. Fix any string that buzzes or is dead.", "Play it at fret 3 (G), 5 (A), 7 (B).", "Do the same with the minor shape.", "Name the chord at any fret using Module 1."],
          trainer: { start: 50, goal: 70, step: 4, beats: 4, sub: 1, bars: 2 },
          mistakes: ["Squeezing with the thumb until it hurts: use arm weight instead.", "Finger 1 lying flat on its soft middle: roll it slightly onto its side."],
          tick: "F, G and A (major and minor) with every string ringing, 3 times in a row each.",
        },
        {
          id: "m5-a-shape",
          title: "The A-shape barre",
          goal: "Play any major or minor chord with its root on the A string.",
          why: "With the E-shape, you can play any chord within a few frets.",
          minutes: 15,
          read: [
            "Same idea from the open A and Am shapes, with finger 1 barring at the root on the A string. Don't play the low E.",
            { chords: [{ name: "Bb", frets: "x13331", caption: "fret 1" }, { name: "C", frets: "x35553", caption: "fret 3" }, { name: "Bm", frets: "x24432", caption: "fret 2" }, { name: "Cm", frets: "x35543" }] },
            "The major A-shape is often played with one finger (3) flattened across the D, G and B strings.",
          ],
          steps: ["Bm at fret 2: each string one at a time.", "Move it: Cm at 3, Dm at 5.", "The major shape: B♭ at 1, C at 3, D at 5."],
          trainer: { start: 50, goal: 70, step: 4, beats: 4, sub: 1, bars: 2 },
          tick: "Bm, Cm, C and D (A-shape) with all 5 strings ringing, 3 times each.",
        },
        {
          id: "m5-switch",
          title: "Switching between barres",
          goal: "Change between E-shape and A-shape chords in time.",
          why: "Songs need the changes, not just the shapes.",
          minutes: 15,
          read: ["G (E-shape, fret 3) → C (A-shape, fret 3): same fret, just change the shape. Then Am (E-shape minor, fret 5) → D (A-shape, fret 5). These pairs sit at the same fret: easy changes."],
          steps: ["Strum each chord once on beat 1 and let it ring for 4 beats.", "Change during beat 4: lift slightly early rather than arriving late.", "Then 2 beats each."],
          trainer: { start: 60, goal: 80, step: 4, beats: 4, sub: 1, bars: 4 },
          tick: "G ↔ C (barres, 4 beats each) at 70 BPM for 1 minute without missing a change.",
        },
      ],
    },
    {
      id: "m5c2",
      title: "CAGED: five shapes",
      lessons: [
        {
          id: "m5-caged-idea",
          title: "The idea",
          goal: "Understand why any chord can be played in five places.",
          why: "It joins your open chords into one map of the whole neck.",
          minutes: 10,
          read: [
            "Your open **C, A, G, E and D** chords are five shapes. Each one can be moved up the neck (with a barre or by just using part of it), and each fits next to the next one, in the order **C-A-G-E-D**, then it repeats.",
            "So every chord can be played with all five shapes, climbing the neck. You've already used two: the E-shape and A-shape barres.",
            "You don't need to play the full shapes (some are hard stretches). Their value is as a **map**: where the root, 3rd and 5th are in each area of the neck.",
          ],
          steps: ["Play open C, A, G, E, D and look at where each root is (shown gold in the next lesson)."],
          tick: "You can say the order C-A-G-E-D and which string each shape's root is on (C and A: A string; G and E: low E; D: D string).",
          watch: { q: "CAGED system explained simply guitar" },
        },
        {
          id: "m5-caged-c",
          title: "The five shapes of C",
          goal: "Play C in all five places up the neck.",
          why: "Seeing one chord across the neck makes the system click.",
          minutes: 15,
          read: [
            { neck: cagedMarks("C", "C"), to: 5, caption: "1. C shape (open)" },
            { neck: cagedMarks("C", "A"), from: 2, to: 7, caption: "2. A shape, root at A string fret 3" },
            { neck: cagedMarks("C", "G"), from: 4, to: 9, caption: "3. G shape (a stretch: you can play just the top 4 strings)" },
            { neck: cagedMarks("C", "E"), from: 7, to: 12, caption: "4. E shape, root at low E fret 8" },
            { neck: cagedMarks("C", "D"), from: 9, to: 14, caption: "5. D shape, root at D string fret 10" },
            "Gold = the root C. Notice each shape overlaps the next.",
          ],
          steps: ["Play each shape, saying where the root is.", "Play all five in a row, up and back.", "For the hard ones (G and D shapes), play just 3–4 strings."],
          tick: "You can play C in all five places, in order up the neck, without the pictures.",
        },
        {
          id: "m5-caged-g",
          title: "The five shapes of G",
          goal: "Do the same for G, which starts with a different shape.",
          why: "Each chord starts the cycle wherever its lowest shape is: G goes G-E-D-C-A.",
          minutes: 15,
          read: [
            { neck: cagedMarks("G", "G"), to: 5, caption: "1. G shape (open)" },
            { neck: cagedMarks("G", "E"), from: 2, to: 7, caption: "2. E shape, root at low E fret 3" },
            { neck: cagedMarks("G", "D"), from: 4, to: 9, caption: "3. D shape, root at D string fret 5" },
            { neck: cagedMarks("G", "C"), from: 6, to: 11, caption: "4. C shape, root at A string fret 10" },
            { neck: cagedMarks("G", "A"), from: 9, to: 14, caption: "5. A shape, root at A string fret 10" },
          ],
          steps: ["Play each, naming the root.", "Then pick any chord (A, D, F) and find its five shapes yourself: start from the root on the right string for each shape."],
          tick: "You can play G in five places, and find at least three shapes of any major chord you're given.",
        },
      ],
    },
    {
      id: "m5c3",
      title: "Small triads on the top strings",
      lessons: [
        {
          id: "m5-tri-major",
          title: "Major triads on G, B and e",
          goal: "Play C, G and D as three-note shapes in three places each.",
          why: "Fingerstyle players use these all the time: light, clear chords that leave room for the melody.",
          minutes: 15,
          read: [
            "A three-string triad has just the 3 notes once each. Which one is at the bottom changes the shape: **root position** (root lowest), **1st inversion** (3rd lowest), **2nd inversion** (5th lowest).",
            { neck: triC.marks, to: 12, focus: [1, 2, 3], caption: `C on G-B-e: ${shapesText(triC)}` },
            { neck: triG.marks, to: 12, focus: [1, 2, 3], caption: `G: ${shapesText(triG)}` },
            "Frets are listed G-B-e string.",
          ],
          steps: ["Play the three C shapes up the neck, saying the inversion.", "Same for G.", "Then D: find its three shapes yourself (D F♯ A), checking each note."],
          tick: "C, G and D each in three places on the top strings, without the pictures.",
        },
        {
          id: "m5-tri-minor",
          title: "Minor triads on G, B and e",
          goal: "Play Am, Em and Dm as three-string shapes.",
          why: "Same reason: light minor chords anywhere.",
          minutes: 15,
          read: [
            { neck: triAm.marks, to: 12, focus: [1, 2, 3], caption: `Am: ${shapesText(triAm)}` },
            { neck: triEm.marks, to: 12, focus: [1, 2, 3], caption: `Em: ${shapesText(triEm)}` },
            "Compare with major: in each shape, the 3rd is one fret lower.",
          ],
          steps: ["Play each shape and name the inversion.", "Find Dm's three shapes yourself (D F A)."],
          tick: "Am, Em and Dm in three places each.",
        },
        {
          id: "m5-tri-prog",
          title: "A progression with triads only",
          goal: "Play G–D–Em–C with small triads, moving as little as possible.",
          why: "Choosing nearby shapes (voice leading) makes changes smooth and pretty.",
          minutes: 15,
          read: [
            "Pick for each chord the shape **closest** to the previous one. Around frets 3–8 on the top strings:",
            "- G: 7-8-7 · D: 7-7-5 · Em: 9-8-7 · C: 5-5-3 (G-B-e frets).",
            { listen: [{ label: "G (7-8-7)", midis: [62, 67, 71], together: true }, { label: "D (7-7-5)", midis: [62, 66, 69], together: true }, { label: "Em (9-8-7)", midis: [64, 67, 71], together: true }, { label: "C (5-5-3)", midis: [60, 64, 67], together: true }] },
          ],
          steps: ["Play each shape once, slowly, then 4 beats each.", "Try other groups of nearby shapes for the same chords."],
          trainer: { start: 60, goal: 80, step: 4, beats: 4, sub: 1, bars: 4 },
          tick: "G–D–Em–C with triads only, 4 beats each at 70 BPM, 4 times round without a missed change.",
        },
      ],
    },
    {
      id: "m5c4",
      title: "Power chords and slash chords",
      lessons: [
        {
          id: "m5-power",
          title: "Power chords",
          goal: "Play a power chord on any root on the E or A string.",
          why: "Root + 5th: no 3rd, so it's neither major nor minor. The sound of rock riffs.",
          minutes: 10,
          read: [
            "A **5 chord** (power chord) = root + 5th (+ the root an octave up). E5 = E B (E).",
            "Shape: root on the low E or A, then **2 frets up on the next two strings**.",
            { neck: [{ s: 6, f: 3, label: "G", role: "root" }, { s: 5, f: 5, label: "D", role: "tone" }, { s: 4, f: 5, label: "G", role: "root" }], from: 1, to: 7, caption: "G5: root on the low E, fret 3" },
            { neck: [{ s: 5, f: 3, label: "C", role: "root" }, { s: 4, f: 5, label: "G", role: "tone" }, { s: 3, f: 5, label: "C", role: "root" }], from: 1, to: 7, caption: "C5: root on the A string, fret 3" },
          ],
          steps: ["Play G5, A5, C5, D5 on the low E, naming the root.", "Same on the A string.", "Mute the other strings with the underside of finger 1."],
          trainer: { start: 70, goal: 100, step: 4, beats: 4, sub: 2, bars: 2 },
          tick: "Any power chord the app could name, on E or A, found in under 3 seconds.",
        },
        {
          id: "m5-slash",
          title: "Slash chords",
          goal: "Read and play chords like C/G and D/F♯.",
          why: "They make smooth bass lines, and you'll see them in tabs and chord sheets.",
          minutes: 10,
          read: [
            "**C/G** means a C chord with **G as the lowest note**. The letter after the slash is the bass.",
            { chords: [{ name: "C/G", frets: "332010", caption: "low E fret 3 = G" }, { name: "G/B", frets: "x20003", caption: "A string fret 2 = B" }, { name: "D/F#", frets: "2x0232", caption: "thumb on low E fret 2" }] },
            "A common walk-down: **G – G/B – C**: the bass goes G, B, C.",
          ],
          steps: ["Play C, then C/G: hear the deeper bass.", "Play G – G/B – C slowly and listen to the bass walk up.", "Play D/F♯ (thumb over the top for the F♯, or finger 1)."],
          tick: "You can play C/G, G/B and D/F♯ and explain what the slash means.",
        },
      ],
    },
  ],
};
