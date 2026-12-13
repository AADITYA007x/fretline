# Fretline

A private guitar helper for Android: a lesson player with a live tab strip (coming next) and a tuner.
Built with Capacitor + Vite + TypeScript, free tools only.

## Install on a phone

1. Open the repo's **Releases** page on the phone and download the latest `fretline-…apk`.
   (Builds from `dev` are under **Actions → Build Android APK → latest run → Artifacts**.)
2. Open it and allow "Install unknown apps" when asked. Updates install over the old version.
3. Sign in with the account Aaditya made (same accounts as Groov).

After that, the app shows a banner when a new version is out.

## What's in it

**v1.1 – Talk-through lessons as steps**

- v2.1.0: **A calmer, more open look.** Fewer boxes and borders, more space, clearer headings; the tuner screen switches between **Tuner | Metronome** instead of stacking both; songs are simple rows with one "⋯" (Open, My notes, Practice, Details); Practice's settings (speeds, pace, listening, sound, click) fold away behind a **Settings** button; dropdowns (speed, practice lines) open a Fretline-styled list instead of Android's white one. **Themes:** seven, each a full palette: Rosewood, Midnight, Graphite, Forest, Plum (dark) and Paper, Sage (light). **Details** fills in a guess from the video title straight away (with a "swap song and artist" button) and ticks "Learning" for a song you haven't set up yet. **Big text and display size:** every screen is tested to fit down to 280 px wide (about 130% display size), and Android's font size can enlarge text in Fretline up to 115%
- v2.0.3: The library's sort choice opens a Fretline-styled sheet instead of Android's white dropdown
- v2.0.2: Practice's highlight at the start of a round: the video now gets a 1.2 s silent run-up (was 0.6 s) so the player has settled after the jump before the first note, and the smooth clock only guesses ahead once YouTube's clock is really moving (right after a jump it says "playing" while it still buffers) and never steps back a little while playing. The test player can now buffer and stutter after a jump like the real one
- v2.0.1: My notes scrolls with the page instead of inside its own box, so the last lines are never stuck behind the bottom bar
- v2.0.0: **Tab library.** The Lessons page lists your lessons as songs: your own song name and artist (with a "guess from the video title" button), the teacher, tags (Learning, Want to learn, Done, and your own), and status (lines or steps done, best speed, when you last practised). Search (song, artist, teacher, tags), filter by tag, sort (recent, newest added, A–Z, most done); the choice is remembered. Each song has My notes, Practice (opens on your next line) and Details (where Remove now lives). Song details are kept with the lesson's tab data, so they sync with no SQL. **Fix notes** in My notes: tap Fix notes, tap any wrong note in your notebook (choose which one when several are played together) and correct or delete it. The page behind an open sheet no longer scrolls
- v1.5.3: Practice stops the video halfway between the line's last note and the next note (minus the phone's sound delay), so the next note's start no longer slips in at 0.5×, 0.75× or 1×; the line's last note always starts. NewPipe (reads lesson details and captions from YouTube) updated to v0.27.1, which includes everything in the previous pinned version plus later fixes
- v1.5.2: A small YouTube button beside "Next" at the end of every Learn lesson, opening a search written for that lesson's topic (`src/learn/content/youtube.ts`; a test checks every lesson has one)
- v1.5.1: The rest of Learn's reading rewritten in depth: Module 4 (building every triad and 7th chord step by step, why A7 isn't "A major 7", decoding your open chords note by note), Module 5 (how a barre turns a shape into any chord, naming barres from the root string, the CAGED map with roots and overlaps, inversions, voice leading, power and slash chords), Module 6 (how a key's chords are built, numbers, capo maths, transposing two ways, finding a song's key), Module 7 (a step-by-step method: home → bass → major/minor → check, and where colour chords usually appear), plus Memorize boxes for the core rhythm facts
- v1.5.0: Learn's reading goes deeper: **Memorize** boxes (learn by heart), **Take note** boxes (write it down, come back to it) and **Worked example** boxes, explained on the Learn page; lesson cards show a Memorize tag when a lesson has one. Modules 1 (Notes on the neck) and 3 (Intervals and scales) rewritten with full explanations: why the names work, how to count interval numbers and sizes, building G and F major step by step (and why B♭ not A♯), relative vs parallel minor, why the pentatonic sounds good, the G→B string gap behind every shape. Modules 2, 4–7 follow
- v1.4.1: Note generator: separate note choices: Naturals only, + Sharps, + Flats, + Both (sharps-only never shows a flat name and the other way round). An older "all 12" setting becomes "+ Both"
- v1.4.0: **Note generator** in Learn (a card on the Learn page, and in the notes lessons): a random note every few seconds, big, with a timer bar; naturals or all 12 (sharp and flat names both turn up); a random named string, any string, or one chosen string; optional speed-up (−0.25 s every N notes down to a fastest speed); shows where the note is halfway through so you can check yourself; a click on each new note. Never the same note twice in a row. Settings are remembered
- v1.3.1: Learn games never ask the same question more than twice (and never twice in a row), preferring ones not asked yet; the low E and A string games are 16 questions (14 to pass), since those strings have only 8 natural-note spots. A test checks every lesson's check has enough different questions for its length. Tuning lesson wording fixed
- v1.3.0: Learn's Modules 4–7 are written, so the whole course is there: 4 How chords are built (triads, hearing major/minor/7, your open chords decoded, 7ths, sus and add9), 5 Chords anywhere (E- and A-shape barres, CAGED for C and G, small triads on G-B-e with inversions, power and slash chords), 6 Keys and chord families (building a key's chords, the guitar keys, numbers and the common progressions, capo and moving key, your own songs), 7 Chords by ear (the home note, following the bass, naming a progression, chords that don't fit, real songs). New ear games: "which note is home?" after a progression, and "which numbers?" for a 4-chord progression or just its bass line (`src/learn/ear.ts`, tested: the answer is always the key's note 1 / the chords played). Pictures (CAGED shapes, triads, decoded chords) are generated from the engine; slash-chord boxes are checked for their bass note too
- v1.2.0: **Learn**, a music theory course in its own tab: modules → chapters → small lessons, each a stack of cards (goal, read with fretboard pictures, chord boxes and sounds to play, an optional YouTube search, numbered steps you tick as you follow along, the speed helper, common mistakes, and **Tick only if**: the exact thing you must be able to do). Written so far: 0 Start here (optional; includes using a metronome), 1 Notes on the neck, 2 Rhythm, 3 Intervals and scales; 4–7 are listed with their chapters as coming; 8 is a map of what comes after (nothing taught). Facts come from one music engine (`src/theory/music.ts`: spelled intervals, scales, chords, keys, capo, CAGED, triads, the fretboard), and tests check the engine against known answers and every diagram label in the course against the real note at that fret. App checks only where they're reliable: quizzes made from the engine, fretboard games (name the fret, find every place), ear games (the app plays, you tap), and single notes through the mic (a fresh pluck only; tap fallback). Everything else is an honest self-tick. A week after a tick it comes back once as a re-check (failing un-ticks it). **Speed helper**: count-in, beat 1 higher, ½ ⅓ ¼ clicks, Manual (Clean +4, Missed twice −8) or Auto (+4 every few bars to the goal), best clean speed kept. Warm-up: 3 short games from what you've ticked. Progress goes to your account with the settings (no SQL needed)
- v1.1.0: a lesson with no tab on screen (he names the notes) becomes **steps**: each stretch of note-naming is a telling, and tellings with (nearly) the same notes are one step, so a phrase he goes over again and again is listed once (`src/tabs/steps.ts`; the telling shown is the way he says it most often, so one misheard note is the odd one out). **My notes** lists the steps in order with his words, the notes in notebook style (with the fingers he names), "taught 3×" and "Again at 12:40" to jump to his other tellings; tick them off; print and text include his words. **Practice** works on a step: his words give no rhythm, so it's played evenly, one note a beat at the tempo under Click (1× = that tempo), with Fretline's pluck only; 1 by 1 and play-then-you listening work as on tab lessons; **Watch him teach this step** goes back to the video there. The practice list on the Lessons page includes these lessons. Notes said "together" are one moment everywhere (`together()` in `tab.ts`)

**v1.0 – Practice list, play-back listening, metronome**

- v1.0.2: Listen to me is one game at every speed: it plays a bit (about half a bar: Fretline's pluck at the slow speeds, the video at its own), goes quiet, and you play it back (before, the 0.25× step was silent with only the highlight moving, and the video cut in at 0.5×); a note left ringing no longer counts for the same note written again (it wants a new pluck); it waits 6 s for your first note and 3.5 s between notes before moving on. Practice reads the video's time carried forward between the player's own updates (they come only a few times a second), ignores the old time shown for a moment after a jump, and ends a round only once the video has really stopped; the stop is asked early by the measured delay even ahead of the line's last note (`tests/e2e`: a fake player that's slow like the real one). Tuner auto mode: v1.0.1 could stay on the last string when you plucked the next one while it still rang (strings a fourth apart counted as "ringing along"); now a reading is only ignored when it's from a related string *and* much quieter than the pluck was, and the level is followed through silences too
- v1.0.1: the stop is learned per phone: each time the video stops, how long it kept sounding is measured (its clock standing still) and the next stop is asked that much early (no extra note at 0.75×/1×); play-back listening waits until the video has really gone quiet, never stops a part before it has sounded, and plays at least ~2 s at a time (half a bar, a bar or two bars); tuner auto mode picks the string when you pluck it, and while it dies away other open strings ringing along (the high e sets A, low E and B humming) can't take over
- v1.0.0: **Practice list** at the top of Lessons: each lesson with a tab, your next line (first not ticked), lines done with a bar, the best speed reached on that line, days in a row and minutes today; **Practice** jumps straight in at that line. Progress (ticked lines, best speed per line, minutes a day) is kept with the lesson's tab, so it's synced to the account (no SQL change needed). **Listening at the video's speeds**: it plays half a bar (a whole bar when half is too quick), stops, and you play it back while it's quiet (no earphones needed); notes turn green as it hears them; tap the note card to skip one. **Metronome** under the tuner: −/+, slider, Tap, 2/4 3/4 4/4 6/8 with the first beat louder, dots that follow the beat, remembered

**v0.9 – Listen to me**

- v0.9.2: at 0.75× and 1× Practice no longer lets ~2 notes of the next line through: the stop is asked 0.6 s (real time) before the next line's first note, as the player takes about that long to go quiet
- v0.9.1: listening shows live what it heard: each note in the line turns green with ✓ when heard, red when its moment passed unheard, and a level bar on the note card shows the mic hearing you; a note now counts up to ~0.7 s late in real time (Bluetooth buds are late); with Listen on, Fretline's pluck steps (0.25×…) go quiet (click only) so you play and it hears you, not itself; a slap with notes is found through the hit (one clear reading is enough)
- v0.9.0: Practice **Listen: Listen to me** (uses the mic, the phone's own when buds are in): in 1 by 1 it plucks the note, then waits until it hears you play it (single notes by pitch, an octave slip allowed; chords by which of the 12 notes sound, compared with the chord's notes; slaps by the hit), says "Heard A: try again" for a wrong note, and you tap the note to skip one; each round ends with "7 of 10 right first time". Faster rounds end with how many of the notes it heard near their time (needs earphones, or it hears the app's own sound) (`src/practice/listen.ts`). Practice header re-laid (◀ line to line ▶ on one row)

**v0.8 – Practice**

- v0.8.1: tap a chord name ([Am]) or a held shape ([2 1 / 3 2]) in My notes or Practice for a chord box: the shape as played here (on each string, the fret used most while that chord lasts) and the usual open shape (built-in list), with finger numbers (up the neck, and on one fret from the thicker string: Am = 1 on B, 2 on D, 3 on G; barre = 1). Practice: ◀ ▶ to move a line; "At goal: Next line" ticks the lines done and goes on; 1 by 1 holds 2, 3 or 4 s a note (3 s by default); the video's sound starts with a silent run-up and stops just before the next line's notes; the lit note is the note itself, not its chord name
- v0.8.0: **Practice** (on the tab strip, or in My notes): the app takes over from the video. Pick lines of My notes and climb a ladder: 1 by 1 → 0.25× with Fretline's own pluck (clear, one note at a time; video paused), then the video's own sound at 0.5×, 0.75×, 1× (YouTube only plays at its own speeds; with Sound: Pluck the speed can rise in small steps). Choose where to start (1 by 1 / 0.25× / 0.5×), the goal (0.5× / 0.75× / 1×), the pace (Slow: 4 rounds a step, Normal: 2, Quick: 1) and the sound (Auto / Pluck / Video); Up and Back move a step yourself. A fretboard shows where the fingers go now (with suggested finger numbers: one finger per fret from where the hand is, barre = 1st finger) and, dashed, the next note. A click on the beat: tempo found from the notes' timing (Love Story: ~110 BPM), − / + and Tap to set it, louder on the first beat of a bar; it follows the speed (`src/practice`)

**v0.7 – My notes (tab in your notebook style)**

- v0.7.4: the lesson title is no longer cut off (the cover for the status bar only shows once the video is stuck at the top); wavy roll lines by a chord are read as a roll (played low to high, like a strum down; all 8 found on Believer's pictures were real); My notes shows where a slide starts in notes played together (`1→5+1→5`). Read again
- v0.7.3: 1 by 1 with Pluck on mutes the video (only Fretline's sound, no overlap). Lesson screen re-laid: the app's header gives way to the lesson's (menu there too), seek bar and buttons sit right under the video, and on a phone the video with its buttons stays on screen while you scroll down to the tab, his words and My notes; tighter tab strip, notes fade under the string names
- v0.7.2: scrolling tabs (Believer): cursor readings that sit stuck at the edge while the tab scrolls, or jump to the far right as it turns, are dropped (the cursor moves at a steady speed); notes the cursor wasn't seen over are timed along its speed instead of piling up at one moment; a column shown at the end of one view and the start of the next is kept once (on Believer's reading: 41 repeated columns gone, columns crammed together 43 → 11). My notes never puts two notes of one string in one group. Read again
- v0.7.1: 1 by 1 plays each note itself while the video waits (**Pluck: on/off**; a plucked-string sound at the right pitch with the capo the sound check found; strums rolled, slaps as a thump) (`src/tabs/pluck.ts`). My notes: a new chord or held shape starts a new line, the chord name sits in the line (`[D] 1/1 2/2`), slaps written as ✋, slide-outs shown inside notes played together; a tapped line stays lit while the video runs up to it. Chord names read from higher above the tab (Believer's Fmaj7 and E7 were cut off) and letters joined even with a bar number under them; strum arrows no longer read as slide-outs on chords. Read again for chord names and the capo
- v0.7.0: **My notes** tab under the video: the lesson's tab written like Aaditya's notebook (fret on top, string below; `+` together; `[frets / strings]` held shape then `roll` for a strummed chord; `5→7` slides; `pull`; `‖ ‖` hammer-on; `7↘` slide out), 8–10 notes per numbered line with its time and chord names in brackets. Tap a line to play it; tick lines off as you learn them (saved per lesson). **Print / PDF** opens Android's print screen (print or Save as PDF, A4, notebook look); **Copy as text** shares it as plain text (`src/tabs/notebook.ts`)
- Chord names written above the video's tab are read too (ML Kit on a band above the staff) and shown over the strip
- Slide-outs (a slash after a note with nothing after it) drawn as a falling line
- 1 by 1 plays at most 0.5× (at 1× it skipped notes); tried a per-note pitch check that would flag doubtful notes, but it flagged ~1 in 5 good notes, so it's left out

**v0.6 – Our own digit reader**

- v0.6.2: when the sound doesn't line up clearly for the whole song (Believer: lots of muted hits), each page finds its own slide and capo and they vote
- v0.6.1: tab pictures taken from frames decoded one by one (the quick frame grabber sometimes handed back the page before: Love Story's page 4 showed page 3's notes), and every picture checked against what the look through the video saw at that moment; a short line joining a chord's stacked notes is no longer read as a 1
- v0.6.0: a small digit reader of our own (`src/scan/digits.ts`, trained by `scripts/train`: tab strips drawn in common tab fonts with stems, beams, highlights, cursors, x's and non-digit signs) reads every mark; a font matcher (this page's own sure digits) and ML Kit are second and third votes; disagreements are marked with a dashed outline and "?" in the strip. Each page read at five moments. The mark finder also cuts digits apart where they touch in a tight chord, keeps strokes that cross a line, keeps a 1 sitting on its stem, and takes light grey digits. On synthetic tab: 99% of digits read right; on real Love Story and Believer bars: every digit found and read right (tests). Sync: one steady slide for the song (a page only differs when its sound clearly says so); a note only moves onto a pluck where its own pitch starts. 1 by 1 keeps its card up until the video is really playing again.

**v0.5 – In time with the sound**

- v0.5.0: after reading the tab, the lesson's sound is downloaded once (small, deleted after) and each note is lined up with its pluck: one slide for the video found by matching the notes' pitches to what starts sounding (capo found too), refined page by page, then each note moved onto the pluck next to it (`src/scan/onsets.ts`; `scripts/sync-check.ts` checks a recording). 1 by 1 stops just before each note
- Tested on a screen recording of the Love Story lesson: the reader's cursor times were 0.2 s late; slides of +0.7, −1.2 and +2.5 s put on purpose were all found back to within 0.06 s (`tests/unit/onsets.test.ts`, sound features only, no audio in the repo)

**v0.4 – Tab read from the video**

- v0.4.11: every tab page is read (look-alike pages had been sharing one reading, so a 0 could show as a 2); 1 by 1 pauses under a card that names the note (no jumping back, no buffering); slides drawn as a rising/falling line from the note before
- v0.4.10: tabs that scroll (Believer) no longer repeat bars or pile notes at the end of a view; frames that came back black are fetched again (Believer's intro); 1 by 1 holds the picture silently instead of pausing (no YouTube buttons over the video); the tape stays where you scroll it, with **Back to now**
- v0.4.9: digits joined to stems and beams (Love Story's 0s) are found; light, thin digits copied with their soft edges; bigger strum arrows
- v0.4.8: **1 by 1** (note by note): stops 2 s on each note showing its string and fret, then plays it up to the next; speed down to 0.25×
- v0.4.7: symbols from the video's tab: x (muted hits), slides (/ \\), hammer-on/pull-off arcs (up or down the neck), harmonics <12>, strum arrows ↑↓ by their chord; a digit touching its stem is no longer dropped
- v0.4.6: the strip is one continuous tape that glides with the video across page changes (thin line where a new page starts, "page 4 of 20" in the label); no more "22"/"11" from one digit (wider gaps in the row, a single mark is a single digit)
- v0.4.5: new digit reader: the app finds each digit sitting on a staff line itself (skipping X's and slide marks), lays them out in a clean row and has ML Kit read that row, then puts the answers back; on Believer's pictures this finds ~4× more digits than reading the tab directly (`scripts/glyph-check.ts` replays a reading-details zip)
- v0.4.4: cursor found inside a yellow-highlighted bar too (notes were piling up at the start/end of a page); each page read at three moments and the readings compared; **Send reading details** (under Picture) shares what the reader saw, for checking accuracy
- v0.4.3: back to 720p (1080p made ML Kit read far fewer digits); small digits are read in enlarged overlapping pieces instead
- v0.4.2: download pieces retried (fresh link if needed) after a dropped connection; if the 1080p video shows no tab, the 720p one is tried before giving up; frames shrunk in halving steps so thin tab lines survive
- v0.4.1: the strip follows the video page by page; a line played twice (same tab shown again) gets its own timing instead of freezing; 1080p on Wi-Fi (720p on mobile data) and bigger enlargement for small digits; lessons read before can be **Read again**
- **Read video tab** downloads the lesson's picture (no sound, up to 720p) into the app's private cache, finds the tab staff, follows the playback cursor through the whole video, reads each tab page once with ML Kit (on the phone, offline), then deletes the video
- Notes are timed by when the cursor reaches them; where the video shows tab, the strip uses it instead of his words; **Picture** shows the original tab page
- On mobile data it asks first (with the size) or waits for Wi-Fi
- Tested on Aaditya's screen recordings (Love Story: clean tab with a blue cursor; Believer: busy tab with chord boxes and a pale cyan cursor); `scripts/scan-video.ts` replays a video file through the whole reader, with Tesseract standing in for ML Kit

**v0.3 – Live tab strip (from his words)**

- Reads the notes he names in the captions ("middle finger fourth string second fret", "hammer on to the fourth fret", "open D string", "…together") into tab, with the moment he said each one
- A strip under the video shows the phrase he's explaining, the note he's on lit up, and his words for it underneath
- Tap a note to fix it (string, fret, finger, hammer-on/pull-off/slide/bend/harmonic) or delete it; **+ Note** adds one at the current moment; tap the strip to pause/play
- Lessons, tab fixes and your tunings sync to your account (`supabase/001_fretline.sql`); without it everything stays on the phone
- Speed 0.5× – 1.25×; YouTube's own caption overlay hidden

**v0.2 – Lesson player**

- Share a YouTube lesson to Fretline (or paste its link); it plays in YouTube's own player inside the app
- His words written out as he says them (YouTube captions, word by word for auto captions), full transcript (tap a line to jump), chapters, −5 s / +5 s, 1× / 0.75× / 0.5×
- Remembers where you stopped; turn the phone sideways for a full-screen video
- Lesson details and captions are read natively with NewPipeExtractor (no API key); `.github/workflows/newpipe-check.yml` proposes NewPipe updates weekly

**v0.1 – Tuner**

- Auto (finds the string) or Pick a string (for strings that are way off)
- Hear it: reference tones, plucked or ringing
- Guitar, bass (4/5) and ukulele presets; your own tunings (3–8 strings)
- Save which tuning a song uses
- Reference pitch (A4 = 415–466 Hz)
- Pitch detection: YIN with an FFT, tested on generated plucks to within about 1 cent

## Develop

Needs Node.js 22+.

```bash
npm install
npm run dev        # http://localhost:4173
npm run build      # type-check + production build into dist/
npm test           # unit tests (pitch, tunings, captions, speech → tab, real recording) + SQL/RLS tests in PGlite
npm run e2e        # Playwright tests, phone and laptop sizes (build first)
```

## Accounts (Supabase)

Uses Groov's Supabase project (same accounts). The URL and publishable key are in `src/cloud/client.ts`;
row-level security in the database decides who can see what. Fretline's own tables start with
`fretline_` and ship as numbered files in `supabase/`, run once each in the SQL Editor. The app keeps
working (phone-only) until they're run.

## Releases

`.github/workflows/android.yml` builds a signed APK on every push. Pushes to `main` publish a GitHub
Release (`v<version>-build<run>`) and delete older ones. The signing key lives only in the repo secrets
`FRETLINE_KEYSTORE_BASE64` and `FRETLINE_KEYSTORE_PASSWORD`.
