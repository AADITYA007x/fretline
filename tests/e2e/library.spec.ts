import { expect, test, type Page } from "@playwright/test";
import { fakeSupabase, shot, signedIn } from "./fakes";

/** Two lessons with a tab read from the screen, one with practice done. */
async function seed(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (localStorage.getItem("fretline:lessons")) return;
    const n = (t: number, string: number, fret: number) => ({ id: `v${Math.round(t * 100)}-${string}`, t, string, fret, source: "screen" });
    const lesson = (videoId: string, title: string, uploader: string, addedAt: number) => ({
      videoId, title, uploader, durationSec: 240, thumbnail: null, chapters: [], captions: [], captionLang: null, captionAuto: false,
      addedAt, openedAt: addedAt, positionSec: 0, loaded: true, updatedAt: addedAt,
    });
    localStorage.setItem("fretline:lessons", JSON.stringify([
      lesson("2Lq784V-KPw", "Believer - Imagine Dragons (Fingerstyle Guitar | TAB)", "Teacher A", 1000),
      lesson("xQeTnbcCvLQ", "Love Story - Taylor Swift | Fingerstyle Tutorial", "Teacher B", 2000),
    ]));
    const notes = [] as object[];
    for (let i = 0; i < 30; i++) notes.push(n(2 + i * 0.5, 1 + (i % 3), [2, 3, 0, 1][i % 4]));
    const screen = { at: 1, v: 99, notes, pages: [{ start: 1.5, end: 18, notes: notes.length }], capo: 0 };
    localStorage.setItem("fretline:fixes:2Lq784V-KPw", JSON.stringify({ edits: {}, added: [], updatedAt: 1, screen,
      progress: { done: [1], best: { "1": 0.75 }, days: {}, last: { line: 2, at: Date.now() - 3600_000 } } }));
    localStorage.setItem("fretline:fixes:xQeTnbcCvLQ", JSON.stringify({ edits: {}, added: [], updatedAt: 1, screen }));
    localStorage.setItem("fretline:fixes-index", JSON.stringify(["2Lq784V-KPw", "xQeTnbcCvLQ"]));
  });
}

test.beforeEach(async ({ page }) => {
  await fakeSupabase(page);
  await signedIn(page);
  await seed(page);
  await page.goto("/");
  await page.click('.tab[data-view="lessons"]');
});

test("Library: songs with status; details, tags, search, sort", async ({ page }, info) => {
  await expect(page.locator("#library")).toBeVisible();
  await expect(page.locator("#lib-count")).toHaveText("2 songs");
  const believer = page.locator('.lib-card[data-id="2Lq784V-KPw"]');
  await expect(believer.locator(".lib-status")).toContainText("1 of");
  await expect(believer.locator(".lib-status")).toContainText("best 0.75×");
  await expect(believer.locator(".lib-status")).toContainText("practised today");

  // details: guessed from the title straight away, with "Learning" ticked; a tag of your own
  await believer.locator(".lib-more").click();
  await expect(page.locator("#song-actions")).toBeVisible();
  await page.click("#sa-details");
  await expect(page.locator("#song-sheet")).toBeVisible();
  await expect(page.locator("#song-fresh")).toBeVisible();
  await expect(page.locator("#song-name")).toHaveValue("Believer");
  await expect(page.locator("#song-artist")).toHaveValue("Imagine Dragons");
  await expect(page.locator('#song-tags .lib-tag[data-tag="Learning"]')).toHaveAttribute("aria-pressed", "true");
  // swap and swap back
  await page.click("#song-swap");
  await expect(page.locator("#song-name")).toHaveValue("Imagine Dragons");
  await page.click("#song-swap");
  await page.fill("#song-newtag", "fingerstyle");
  await page.click("#song-addtag");
  await expect(page.locator('#song-tags .lib-tag[data-tag="fingerstyle"]')).toHaveAttribute("aria-pressed", "true");
  await shot(page, "65-song-details", info.project.name);
  await page.click("#song-save");
  await expect(believer.locator(".lesson-meta b")).toHaveText("Believer");
  await expect(believer).toContainText("Imagine Dragons");
  await expect(believer.locator(".lib-card-tags span")).toHaveText(["Learning", "fingerstyle"]);

  // filter by tag, search
  await page.click('#lib-tags .lib-tag[data-tag="Learning"]');
  await expect(page.locator(".lib-card")).toHaveCount(1);
  await page.click('#lib-tags .lib-tag[data-tag=""]');
  await expect(page.locator(".lib-card")).toHaveCount(2);
  await page.fill("#lib-search", "taylor");
  await expect(page.locator(".lib-card")).toHaveCount(1);
  await expect(page.locator(".lib-card")).toHaveAttribute("data-id", "xQeTnbcCvLQ");
  await page.fill("#lib-search", "nothing like this");
  await expect(page.locator("#lib-none")).toBeVisible();
  await page.fill("#lib-search", "");
  // sort A–Z: Believer (your name) before Love Story
  await page.click("#lib-sort");
  await page.click('#sort-sheet .sort-opt[data-v="az"]');
  await expect(page.locator(".lib-card").first()).toHaveAttribute("data-id", "2Lq784V-KPw");
  await page.click("#lib-sort");
  await expect(page.locator('#sort-sheet .sort-opt[data-v="az"]')).toHaveAttribute("aria-pressed", "true");
  await page.click('#sort-sheet .sort-opt[data-v="added"]');
  await expect(page.locator(".lib-card").first()).toHaveAttribute("data-id", "xQeTnbcCvLQ");
  await shot(page, "66-library", info.project.name);

  // remembered, and saved with the tab (so it syncs)
  await page.reload();
  // (it comes back on the Lessons page)
  await expect(page.locator("#view-lessons")).toBeVisible();
  await expect(page.locator("#lib-sort")).toHaveText("Newest added ▾");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("fretline:fixes:2Lq784V-KPw")!).info);
  expect(saved).toEqual({ song: "Believer", artist: "Imagine Dragons", tags: ["Learning", "fingerstyle"] });
});

test("Library: My notes and Practice straight from a song; fix a note from My notes", async ({ page }, info) => {
  const believer = page.locator('.lib-card[data-id="2Lq784V-KPw"]');
  await believer.locator(".lib-more").click();
  await page.click("#sa-notes");
  await expect(page.locator("#pane-notebook")).toBeVisible();
  await expect(page.locator("#nb-lines .nb-line").first()).toBeVisible();

  // fix a note: tap Fix notes, tap the note, change it
  await page.click("#nb-fix");
  await expect(page.locator("#nb-fixing")).toBeVisible();
  await page.locator("#nb-lines .nb-cell[data-ids]").first().click();
  await expect(page.locator("#note-sheet")).toBeVisible();
  await page.click("#note-fret-up");
  await page.click("#note-save");
  await expect(page.locator("#toast")).toHaveText("Note fixed");
  await expect(page.locator("#nb-lines .nb-cell[data-ids] .nb-top").first()).toHaveText("3");
  await page.locator("#nb-fixing").scrollIntoViewIfNeeded();
  await shot(page, "67-fix-notes", info.project.name);
  // a tap while fixing doesn't jump the video; Done goes back to normal
  await page.click("#nb-fix");
  await expect(page.locator("#nb-fixing")).toBeHidden();
  await expect(page.locator("#nb-fix")).toHaveText("Fix notes");

  // Practice from the library opens on the next line (line 1 is done → 2)
  await page.click("#lesson-back");
  await believer.locator(".lib-more").click();
  await page.click("#sa-practice");
  await expect(page.locator("#practice")).toBeVisible();
  await expect(page.locator("#pr-from")).toHaveValue("2");
});

test("Library: remove from the details sheet", async ({ page }) => {
  page.on("dialog", (d) => void d.accept());
  await page.locator('.lib-card[data-id="xQeTnbcCvLQ"] .lib-more').click();
  await page.click("#sa-details");
  await page.click("#song-remove");
  await expect(page.locator(".lib-card")).toHaveCount(1);
  await expect(page.locator("#lib-count")).toHaveText("1 song");
});
