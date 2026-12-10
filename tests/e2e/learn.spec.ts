import { expect, test, type Page } from "@playwright/test";
import { fakeMic, fakeSupabase, shot, signedIn } from "./fakes";

const NAMES = ["C", "C♯/D♭", "D", "D♯/E♭", "E", "F", "F♯/G♭", "G", "G♯/A♭", "A", "A♯/B♭", "B"];
const OPEN: Record<string, number> = { "high e": 64, B: 59, G: 55, D: 50, A: 45, "low E": 40, e: 64, E: 40 };

test.beforeEach(async ({ page }) => {
  await fakeSupabase(page);
  await signedIn(page);
});

/** The browser back button (the app re-arms its history trap a moment after each step). */
async function back(page: Page): Promise<void> {
  await page.waitForTimeout(150);
  await page.goBack();
}

async function openLearn(page: Page): Promise<void> {
  await page.goto("/");
  await page.click('.tab[data-view="learn"]');
  await expect(page.locator("#view-learn")).toBeVisible();
}

test("Learn: modules, a lesson, the fretboard game ticks it, back steps out", async ({ page }, info) => {
  await openLearn(page);
  await expect(page.locator(".mod-card")).toHaveCount(9);
  await expect(page.locator(".lh-next")).toContainText("The 12 notes");
  await shot(page, "50-learn-home", info.project.name);

  await page.click('.mod-card[data-module="m1"]');
  await expect(page.locator(".lm-head h1")).toHaveText("Notes on the neck");
  await expect(page.locator(".li-card")).toHaveCount(12);
  await shot(page, "51-learn-module", info.project.name);

  await page.click('.li-card[data-lesson="m1-e-naturals"]');
  await expect(page.locator(".ll-head h1")).toHaveText("Natural notes on the low E");
  await expect(page.locator(".lc.read .neck .nk-mark")).toHaveCount(8);
  // follow-along steps
  await page.click('.ll-step[data-step="0"]');
  await expect(page.locator('.ll-step[data-step="0"]')).toHaveClass(/on/);
  await shot(page, "52-learn-lesson", info.project.name);

  // the check: name the fret (answer from the question's own string/fret)
  await page.click('[data-act="check"]');
  await expect(page.locator("#learn-game")).toBeVisible();
  await shot(page, "53-learn-game", info.project.name);
  const seen = new Map<string, number>();
  for (let i = 0; i < 16; i++) {
    const q = await page.locator(".game-q .muted").textContent();
    seen.set(q!, (seen.get(q!) ?? 0) + 1);
    expect(seen.get(q!)).toBeLessThanOrEqual(2);
    const m = /\((.+) string, fret (\d+)\)/.exec(q ?? "")!;
    const pc = (OPEN[m[1]] + Number(m[2])) % 12;
    await page.click(`.game-note[data-pc="${pc}"]`);
    await expect(page.locator(".game-why")).toHaveText("Right.");
    if (i < 15) await expect(page.locator(".game-q .muted")).not.toHaveText(q!, { timeout: 3000 });
  }
  await expect(page.locator(".game-big")).toHaveText("Passed");
  await shot(page, "54-learn-passed", info.project.name);
  await page.click("#game-close-2");
  await expect(page.locator(".ll-done")).toBeVisible();

  // back: lesson → module (ticked there) → Learn
  await back(page);
  await expect(page.locator(".lm-head h1")).toHaveText("Notes on the neck");
  await expect(page.locator('.li-card[data-lesson="m1-e-naturals"]')).toHaveClass(/done/);
  await back(page);
  await expect(page.locator(".lh-head h1")).toHaveText("Learn");
  await expect(page.locator(".lh-ring")).toContainText("1/");
  // remembered after a reload
  await page.reload();
  await page.click('.tab[data-view="learn"]');
  await expect(page.locator(".lh-ring")).toContainText("1/");
});

test("Learn: speed helper counts in, goes up on Clean, down after two misses; self-tick", async ({ page }, info) => {
  await openLearn(page);
  await page.click('.mod-card[data-module="m0"]');
  await page.click('.li-card[data-lesson="m0-riff"]');
  const tr = page.locator(".tr");
  await expect(tr.locator(".tr-bpm-v")).toHaveText("60");
  await tr.locator(".tr-go").click();
  await expect(tr.locator(".tr-go")).toHaveText("Stop");
  await expect(tr.locator(".tr-dots i.on")).toHaveCount(1, { timeout: 3000 });
  await expect(tr.locator(".tr-say")).toContainText(/Count-in|Play/);
  await tr.locator(".tr-clean").click();
  await expect(tr.locator(".tr-bpm-v")).toHaveText("64");
  await expect(tr.locator(".tr-best")).toContainText("60");
  await tr.locator(".tr-miss").click();
  await tr.locator(".tr-miss").click();
  await expect(tr.locator(".tr-bpm-v")).toHaveText("56");
  await page.locator(".lc.speed").scrollIntoViewIfNeeded();
  await shot(page, "55-learn-speed", info.project.name);
  await tr.locator(".tr-go").click();
  await expect(tr.locator(".tr-go")).toHaveText("Start");

  await page.click('[data-act="tick"]');
  await expect(page.locator(".ll-done")).toBeVisible();
  await page.click('[data-act="untick"]');
  await expect(page.locator(".ll-done")).toHaveCount(0);
});

test("Learn: auto mode climbs to the goal", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("fretline:learn-last", JSON.stringify("m2-eighths")));
  await openLearn(page);
  await page.click(".lh-next");
  await expect(page.locator(".ll-head h1")).toHaveText("Eighth notes");
  const tr = page.locator(".tr");
  // speed it up for the test: 4 bars at 60–90 takes a while, so start near the goal
  for (let i = 0; i < 26; i++) await tr.locator(".tr-up").click();
  await expect(tr.locator(".tr-bpm-v")).toHaveText("86");
  await tr.locator('.tr-mode button[data-v="auto"]').click();
  await tr.locator(".tr-go").click();
  await expect(tr.locator(".tr-bpm-v")).toHaveText("90", { timeout: 20000 });
  await tr.locator(".tr-go").click();
});

test("Learn: play the note through the mic", async ({ page }) => {
  await fakeMic(page);
  await openLearn(page);
  await page.click('.mod-card[data-module="m1"]');
  await page.click('.li-card[data-lesson="m1-landmarks"]');
  await page.click('[data-act="check"]');
  for (let i = 0; i < 12; i++) {
    const target = (await page.locator(".game-target").textContent())!;
    const string = (await page.locator(".game-q b").nth(1).textContent())!;
    const pc = NAMES.findIndex((n) => n === target);
    expect(pc).toBeGreaterThanOrEqual(0);
    // play it on that string (some fret up to 12)
    let midi = OPEN[string];
    while (midi % 12 !== pc) midi++;
    await page.evaluate((m) => (window as unknown as { __mic: { set(f: number): void } }).__mic.set(0), midi);
    await page.waitForTimeout(150);
    await page.evaluate((m) => (window as unknown as { __mic: { set(f: number): void } }).__mic.set(440 * Math.pow(2, (m - 69) / 12)), midi);
    await expect(page.locator(".game-why")).toContainText("Right", { timeout: 8000 });
    if (i < 11) await expect(page.locator(".game-why")).not.toContainText("Right", { timeout: 3000 });
  }
  await expect(page.locator(".game-big")).toHaveText("Passed");
});

test("Learn: tap instead of the mic, a quiz, an ear game", async ({ page }, info) => {
  await openLearn(page);
  await page.click('.mod-card[data-module="m1"]');
  await page.click('.li-card[data-lesson="m1-landmarks"]');
  await page.click('[data-act="check"]');
  await page.click('.game-how button[data-v="tap"]');
  const target = (await page.locator(".game-target").textContent())!;
  const string = (await page.locator(".game-q b").nth(1).textContent())!;
  const pc = NAMES.indexOf(target);
  let f = 0;
  while ((OPEN[string] + f) % 12 !== pc) f++;
  const s = { "high e": 1, B: 2, G: 3, D: 4, A: 5, "low E": 6 }[string]!;
  await page.locator(`.game-neck .nk-hit[data-s="${s}"][data-f="${f}"]`).click({ force: true });
  await expect(page.locator(".game-why")).toHaveText("Right.");
  await shot(page, "56-learn-tap", info.project.name);
  await page.click("#game-close");
  await expect(page.locator("#learn-game")).toBeHidden();

  // a quiz: wrong answers show why and wait for Next
  await back(page);
  await expect(page.locator(".lm-head h1")).toHaveText("Notes on the neck");
  await page.click('.li-card[data-lesson="m1-twelve"]');
  await page.click('[data-act="check"]');
  await expect(page.locator(".game-choice")).toHaveCount(4);
  await page.locator(".game-choice").first().click();
  await expect(page.locator(".game-why")).toBeVisible();
  await expect(page.locator(".game-choice.good")).toHaveCount(1);
  await page.click("#game-close");

  // an ear game: plays, replays, answers
  await back(page);
  await expect(page.locator(".lm-head h1")).toHaveText("Notes on the neck");
  await back(page);
  await expect(page.locator(".lh-head h1")).toHaveText("Learn");
  await page.click('.mod-card[data-module="m3"]');
  await page.click('.li-card[data-lesson="m3-ear-thirds"]');
  await page.click('[data-act="check"]');
  await expect(page.locator(".game-choice")).toHaveCount(2);
  await page.click(".game-replay");
  await page.locator(".game-choice").first().click();
  await expect(page.locator(".game-why")).toBeVisible();
  await shot(page, "57-learn-ear", info.project.name);
});

test("Learn: a week later, a one-time re-check", async ({ page }, info) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("fretline:learn")) return;
    const old = Date.now() - 8 * 24 * 3600 * 1000;
    localStorage.setItem("fretline:learn", JSON.stringify({ done: { "m0-tab": old, "m0-boxes": old }, reviewed: {}, best: {}, steps: {}, days: {} }));
  });
  await openLearn(page);
  await expect(page.locator(".lh-due-row")).toHaveCount(2);
  await shot(page, "58-learn-review", info.project.name);
  await page.locator('.lh-due-row[data-lesson="m0-tab"]').click();
  await page.click('[data-act="review-yes"]');
  await expect(page.locator(".lc.review")).toHaveCount(0);
  await expect(page.locator(".ll-done")).toBeVisible();
  await back(page);
  await expect(page.locator(".lm-head h1")).toHaveText("Start here");
  await back(page);
  await expect(page.locator(".lh-due-row")).toHaveCount(1);
  await page.locator('.lh-due-row[data-lesson="m0-boxes"]').click();
  await page.click('[data-act="review-no"]');
  await expect(page.locator(".ll-done")).toHaveCount(0);
});

test("Learn: every module is written; chords, CAGED, keys and ear modules; the map", async ({ page }, info) => {
  await openLearn(page);
  for (const [id, title, n] of [["m4", "How chords are built", 9], ["m5", "Chords anywhere", 11], ["m6", "Keys and chord families", 7], ["m7", "Chords by ear", 9]] as const) {
    await page.click(`.mod-card[data-module="${id}"]`);
    await expect(page.locator(".lm-head h1")).toHaveText(title);
    await expect(page.locator(".li-card")).toHaveCount(n);
    await back(page);
    await expect(page.locator(".lh-head h1")).toHaveText("Learn");
  }
  await page.click('.mod-card[data-module="m5"]');
  await page.click('.li-card[data-lesson="m5-caged-c"]');
  await expect(page.locator(".lc.read .neck")).toHaveCount(5);
  await shot(page, "60-learn-caged", info.project.name);
  await back(page);
  await back(page);

  // the ear games that play several sounds
  await page.click('.mod-card[data-module="m7"]');
  await page.click('.li-card[data-lesson="m7-home"]');
  await page.click('[data-act="check"]');
  await expect(page.locator(".game-choice")).toHaveCount(3);
  await page.locator(".game-choice").first().click();
  await expect(page.locator(".game-why")).toContainText("Home was");
  await page.click("#game-close");
  await back(page);
  await page.click('.li-card[data-lesson="m7-prog-game"]');
  await page.click('[data-act="check"]');
  await expect(page.locator(".game-q")).toContainText("major. Which numbers?");
  await expect(page.locator(".game-choice")).toHaveCount(4);
  await page.locator(".game-choice").first().click();
  await expect(page.locator(".game-why")).toContainText(" in ");
  await shot(page, "61-learn-progression", info.project.name);
  await page.click("#game-close");
  await back(page);
  await back(page);

  await page.click('.mod-card[data-module="m8"]');
  await expect(page.locator(".door")).toHaveCount(10);
  await shot(page, "59-learn-doors", info.project.name);
});

test("Learn: the note generator shows notes, speeds up, shows where, and opens from a lesson", async ({ page }, info) => {
  await openLearn(page);
  await page.click('.lh .tool-card[data-tool="notegen"]');
  await expect(page.locator(".ll-head h1")).toHaveText("Note generator");
  // fast settings for the test: 1 s per note, faster every 2 notes
  for (let i = 0; i < 6; i++) await page.click('[data-adj="start:-0.5"]');
  await expect(page.locator(".ng-start")).toHaveText("1");
  await page.click('.ng-seg[data-k="string"] button[data-v="5"]');
  await page.click(".ng-go");
  await expect(page.locator(".ng-go")).toHaveText("Stop");
  const first = await page.locator(".ng-note").textContent();
  expect(first).toMatch(/^[A-G][♯♭]?$/);
  await expect(page.locator(".ng-where")).toHaveText("on the A string");
  await expect(page.locator(".ng-neck .nk-mark").first()).toBeVisible({ timeout: 2000 });
  await expect(page.locator(".ng-count")).toContainText(/[2-9] notes/, { timeout: 4000 });
  await page.evaluate(() => window.scrollTo({ top: 0 }));
  await expect(page.locator(".ng-neck .nk-mark").first()).toBeVisible({ timeout: 2000 });
  await shot(page, "62-notegen", info.project.name);
  await page.click(".ng-go");
  await expect(page.locator(".ng-go")).toHaveText("Start");
  // settings are remembered
  await back(page);
  await page.click('.lh .tool-card[data-tool="notegen"]');
  await expect(page.locator(".ng-start")).toHaveText("1");
  await expect(page.locator('.ng-seg[data-k="string"] button[data-v="5"]')).toHaveAttribute("aria-pressed", "true");
  await back(page);

  // from a lesson, and back to it
  await page.click('.mod-card[data-module="m1"]');
  await page.click('.li-card[data-lesson="m1-e-naturals"]');
  await page.click('.lc.read .tool-card[data-tool="notegen"]');
  await expect(page.locator(".ll-head h1")).toHaveText("Note generator");
  await page.click(".lm-back");
  await expect(page.locator(".ll-head h1")).toHaveText("Natural notes on the low E");
});

test("Learn: note generator with sharps only or flats only", async ({ page }) => {
  await openLearn(page);
  await page.click('.lh .tool-card[data-tool="notegen"]');
  for (let i = 0; i < 6; i++) await page.click('[data-adj="start:-0.5"]');
  for (const [v, bad] of [["sharps", "♭"], ["flats", "♯"]] as const) {
    await page.click(`.ng-seg[data-k="extra"] button[data-v="${v}"]`);
    await expect(page.locator(`.ng-seg[data-k="extra"] button[data-v="${v}"]`)).toHaveAttribute("aria-pressed", "true");
    await page.click(".ng-go");
    const names = new Set<string>();
    for (let i = 0; i < 6; i++) {
      names.add((await page.locator(".ng-note").textContent())!);
      await page.waitForTimeout(500);
    }
    await page.click(".ng-go");
    for (const n of names) expect(n).not.toContain(bad);
  }
});

test("Learn: Memorize, Take note and worked examples show in lessons", async ({ page }, info) => {
  await openLearn(page);
  await expect(page.locator(".lh-legend")).toContainText("Memorize");
  await page.click('.mod-card[data-module="m3"]');
  await expect(page.locator('.li-card[data-lesson="m3-formula"] .li-kind.mem')).toBeVisible();
  await page.click('.li-card[data-lesson="m3-formula"]');
  await expect(page.locator(".ln-key.mem")).toHaveCount(1);
  await expect(page.locator(".ln-key.take")).toHaveCount(1);
  await expect(page.locator(".ln-ex")).toHaveCount(3);
  await page.locator(".ln-key.mem").scrollIntoViewIfNeeded();
  await shot(page, "63-learn-memorize", info.project.name);
});

test("Learn: a YouTube search button beside Next", async ({ page }, info) => {
  await openLearn(page);
  await page.click('.mod-card[data-module="m3"]');
  await page.click('.li-card[data-lesson="m3-formula"]');
  const yt = page.locator(".ll-end .ll-yt");
  await expect(yt).toHaveAttribute("href", /youtube\.com\/results\?search_query=major%20scale%20formula/);
  await expect(page.locator(".ll-end .ll-nextlesson")).toBeVisible();
  await yt.scrollIntoViewIfNeeded();
  await shot(page, "64-learn-yt", info.project.name);
});
