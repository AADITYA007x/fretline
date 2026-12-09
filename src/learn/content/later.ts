// Modules still being written (shown with their chapters, marked as coming
// in an update) and the last module: a map of what comes after, with
// nothing taught.
import type { Module } from "../types";

export const M4: Module = {
  id: "m4",
  n: 4,
  title: "How chords are built",
  tagline: "Why a chord is that chord",
  hue: 350,
  chapters: [],
  soon: { chapters: ["Triads: 1 3 5", "Hearing major, minor and 7", "Your open chords, decoded", "7ths and colour chords (sus, add9)"] },
};

export const M5: Module = {
  id: "m5",
  n: 5,
  title: "Chords anywhere",
  tagline: "Any chord, in five places on the neck",
  hue: 60,
  chapters: [],
  soon: { chapters: ["Barre chords (E and A shapes)", "CAGED: the five shapes", "Small triads on the top strings", "Power chords and slash chords"] },
};

export const M6: Module = {
  id: "m6",
  n: 6,
  title: "Keys and chord families",
  tagline: "Which chords belong together, and their numbers",
  hue: 190,
  chapters: [],
  soon: { chapters: ["The seven chords of a key", "Numbers and common progressions", "Capo and changing key", "Your own songs, in numbers"] },
};

export const M7: Module = {
  id: "m7",
  n: 7,
  title: "Chords by ear",
  tagline: "Work out the chords of a song yourself",
  hue: 110,
  chapters: [],
  soon: { chapters: ["Finding the key", "Following the bass", "Bass + major/minor = the chord", "Real songs"] },
};

export const M8: Module = {
  id: "m8",
  n: 8,
  title: "What's next",
  tagline: "Doors to what comes after: a map, nothing taught",
  hue: 15,
  chapters: [],
  doors: [
    { title: "Modes", what: "Seven scales made from the major scale's notes, each starting on a different note (Dorian, Mixolydian…). Each has its own mood.", why: "They explain the sound of a lot of rock, funk, folk and film music, and give solos more colours.", ready: "After Modules 3 and 6.", q: "guitar modes explained" },
    { title: "Extended and jazz chords", what: "Chords with 9ths, 11ths and 13ths, and altered notes (like 7♯9, the \"Hendrix chord\").", why: "Richer, smoother sounds: jazz, neo-soul, R&B and lots of fingerstyle arrangements.", ready: "After Modules 4 and 5.", q: "extended chords guitar 9th 11th 13th explained" },
    { title: "Voice leading", what: "Moving between chords so each note moves as little as possible.", why: "Chord changes sound smooth and connected, and your hand moves less.", ready: "After Module 5 (triads).", q: "voice leading guitar triads" },
    { title: "Arranging for fingerstyle", what: "Turning a song (melody + chords + bass) into your own solo guitar version.", why: "Play any song your way, without waiting for someone else's tab.", ready: "After Modules 5–7.", q: "how to arrange a song for fingerstyle guitar" },
    { title: "Reading standard notation", what: "Notes on the 5-line staff: exact pitch and rhythm.", why: "Opens classical guitar music, piano and song books, and makes rhythm in tabs exact.", ready: "Any time after Module 2.", q: "reading standard notation for guitarists" },
    { title: "Open and alternate tunings", what: "Tunings like DADGAD, open D and open G.", why: "New chord sounds with easy shapes; used a lot in fingerstyle and folk.", ready: "After Module 4.", q: "DADGAD tuning explained" },
    { title: "Percussive fingerstyle", what: "Body hits, slaps, harmonics, tapping and thumb slaps used together.", why: "The modern acoustic style (one guitar sounding like a band). You already use slaps.", ready: "Any time.", q: "percussive fingerstyle guitar techniques lesson" },
    { title: "Harmonic and melodic minor", what: "Minor scales with a raised 7th (and 6th): a more dramatic, \"exotic\" sound.", why: "Classical, flamenco, metal and Middle Eastern sounds; the V chord in minor keys.", ready: "After Modules 3 and 6.", q: "harmonic minor scale guitar explained" },
    { title: "Songwriting", what: "Writing your own chord progressions, melodies and song structures.", why: "Using everything here to make your own music.", ready: "After Modules 6 and 7.", q: "songwriting basics for guitarists chord progressions" },
    { title: "Transcribing melodies", what: "Working out a melody or solo note by note by ear.", why: "The next step after chords by ear: learn any part of any song yourself.", ready: "After Module 7.", q: "how to transcribe music by ear guitar" },
  ],
};
