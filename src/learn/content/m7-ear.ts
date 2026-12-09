import { progression, pretty } from "../../theory/music";
import type { Module } from "../types";

const prog = (k: string, n: number[]) => progression(k, n).map(pretty).join(" – ");

export const M7: Module = {
  id: "m7",
  n: 7,
  title: "Chords by ear",
  tagline: "Work out the chords of a song yourself",
  hue: 110,
  chapters: [
    {
      id: "m7c1",
      title: "Finding the key",
      lessons: [
        {
          id: "m7-home",
          title: "The home note",
          goal: "Hear which note feels like \"home\" in a progression.",
          why: "The home note is the key. Once you know it, you know which chords to expect.",
          minutes: 10,
          read: [
            "Every key has a note that feels **finished**, like the end of a sentence. That's the **tonic** (note 1, chord I).",
            "Trick: hum along with the music and stop on the note that feels like you could end the song there.",
            "In the game the app plays a few chords, then three notes. Which one sounds like home?",
          ],
          steps: ["Earbuds or speaker.", "Listen to the chords, then hum the note that feels finished.", "Compare it with the three notes."],
          tick: "8 of 10 right.",
          check: { type: "ear", mode: "home", count: 10, pass: 8 },
        },
        {
          id: "m7-key-song",
          title: "Find the key of a real song",
          goal: "Find the home note of a song on your guitar.",
          why: "Same skill, real music.",
          minutes: 15,
          read: [
            "1. Play the song. Hum the home note.",
            "2. Find that note on your low E or A string (play notes until one matches your hum).",
            "3. Major or minor? If the song feels sad around that note, it's probably the minor key (and the relative major shares its chords).",
          ],
          steps: ["Do it for 3 songs you know the chords of, and check against the chords (the key is usually the first or last chord).", "Then 2 songs you don't know."],
          tick: "You found the key of 3 songs you know (checked against their chords) and 2 you don't.",
        },
      ],
    },
    {
      id: "m7c2",
      title: "Following the bass",
      lessons: [
        {
          id: "m7-bass-game",
          title: "Hear where the bass goes",
          goal: "Recognise bass movements as chord numbers.",
          why: "The bass usually plays the root of each chord, and it's easier to hear than the whole chord.",
          minutes: 10,
          read: ["The app plays a bass line of 4 roots in a key (it says which key). Pick the numbers. Start by finding where it goes back to 1."],
          steps: ["Listen 2–3 times. Sing the bass notes.", "Find them on your guitar's low E or A string if it helps, then count from the key's root."],
          tick: "8 of 10 right.",
          check: { type: "ear", mode: "progression", set: ["bass"], count: 10, pass: 8 },
        },
        {
          id: "m7-bass-song",
          title: "Play a song's bass line",
          goal: "Find the bass notes of a real song on your guitar.",
          why: "Bass first, then chords on top: the core of working songs out.",
          minutes: 20,
          read: ["Pick a song with a clear bass (most pop songs). Slow it down if you can (YouTube can play at 0.75× or 0.5×). Find each bass note on the low E or A string. Write them down as note names."],
          steps: ["Find the key first (last chapter).", "Loop the first 4 bars and find each bass note.", "Write them as numbers in the key."],
          tick: "You've played the bass notes of a 4-chord loop from a real song, 3 loops in a row.",
        },
      ],
    },
    {
      id: "m7c3",
      title: "Bass + major/minor = the chord",
      lessons: [
        {
          id: "m7-prog-game",
          title: "Name the progression",
          goal: "Hear a 4-chord progression and name its numbers.",
          why: "This is chords by ear: bass note → chord number → check major/minor.",
          minutes: 10,
          read: [
            "Method: (1) find home, (2) follow the bass, (3) check each chord's major/minor against the key's family. In a major key, 1, 4 and 5 are major; 2, 3 and 6 are minor.",
            `The usual suspects: 1–5–6–4, 6–4–1–5, 1–6–4–5, 1–4–5–1 (in C: ${prog("C", [1, 5, 6, 4])}).`,
          ],
          steps: ["Listen to the whole thing twice before answering.", "Sing the bass, then decide."],
          tick: "8 of 10 right.",
          check: { type: "ear", mode: "progression", set: ["chords"], count: 10, pass: 8 },
        },
        {
          id: "m7-with-sevens",
          title: "When a chord doesn't fit",
          goal: "Spot 7 chords, sus chords and borrowed chords.",
          why: "Real songs add colour. Knowing where it usually happens makes it easy to find.",
          minutes: 15,
          read: [
            "- A **V chord** is often a **7** (G7 in C): it pulls back to I.",
            "- **sus4 → major** on the same root is a common little \"sigh\" at the end of a phrase.",
            "- A **major chord on ♭7** (B♭ in C) or a **minor iv** (Fm in C) are common borrowed chords: they sound like a surprise twist.",
            "If the bass note fits but the chord sounds wrong, try: the other quality (major ↔ minor), adding a 7, or a sus.",
          ],
          steps: ["Play C – G7 – C. Then C – F – Fm – C. Hear the twist.", "In the next song you work out, look for one of these."],
          tick: "You found a 7, sus or borrowed chord in a real song.",
        },
      ],
    },
    {
      id: "m7c4",
      title: "Real songs",
      lessons: [
        {
          id: "m7-easy",
          title: "Easy pop songs",
          goal: "Work out the chords of a whole simple song.",
          why: "The goal of this course.",
          minutes: 30,
          read: [
            "Choose songs known for 4 chords (search \"4 chord songs\"). For each:",
            "1. Key (home note).",
            "2. Bass notes of each section.",
            "3. Major/minor of each chord.",
            "4. Play along. Then check with a chord sheet online, and see what you got wrong (that's how your ear learns).",
          ],
          steps: ["Song 1, verse and chorus.", "Song 2.", "Song 3."],
          tick: "3 songs worked out by ear, checked against a chord sheet, mostly right.",
        },
        {
          id: "m7-yours",
          title: "Songs you play from tabs",
          goal: "Work out the chords of songs you already play note by note.",
          why: "You can check against the tab, and you'll understand what your fingers were doing.",
          minutes: 30,
          read: ["Fingerstyle arrangements hide the chords inside the melody. Look at the notes held together at the start of each bar: they usually spell the chord. Tap a chord name in My notes to see its shape."],
          steps: ["Pick a song from your Fretline lessons.", "Write the chord for each bar.", "Play just the chords along with the video."],
          tick: "2 of your songs: chords written for every bar and played along.",
        },
        {
          id: "m7-new",
          title: "New songs, on your own",
          goal: "Make working out songs a habit.",
          why: "Like the note game, this gets faster with every song.",
          minutes: 30,
          read: ["One new song a week. Keep a list: song, key, numbers. After a few, you'll start hearing \"oh, that's 6–4–1–5 again\" before you even pick up the guitar."],
          steps: ["Keep a list of songs, keys and numbers.", "One song a week."],
          tick: "5 songs worked out on your own.",
        },
      ],
    },
  ],
};
