// Bigger "display size" on Android makes the screen narrower in CSS pixels
// (125% on a 360-wide phone is about 288). Every screen must fit: nothing
// may stick out past the edge (things inside a sideways-scrolling strip are fine).
import { expect, test, type Page } from "@playwright/test";
import { fakeSupabase, signedIn } from "./fakes";

async function seed(page: Page) {
  await page.addInitScript(() => {
    if (localStorage.getItem("fretline:lessons")) return;
    const n = (t: number, string: number, fret: number) => ({ id: `v${Math.round(t * 100)}-${string}`, t, string, fret, source: "screen" });
    const lesson = (videoId: string, title: string, uploader: string, addedAt: number) => ({ videoId, title, uploader, durationSec: 240, thumbnail: null, chapters: [], captions: [], captionLang: null, captionAuto: false, addedAt, openedAt: addedAt, positionSec: 30, loaded: true, updatedAt: addedAt });
    localStorage.setItem("fretline:lessons", JSON.stringify([lesson("2Lq784V-KPw", "Believer - Imagine Dragons (Fingerstyle Guitar | TAB) Super Long Title For Testing", "Kenneth Acoustic", 1000)]));
    const notes = [] as object[];
    for (let i = 0; i < 40; i++) notes.push(n(2 + i * 0.5, 1 + (i % 3), [12, 3, 0, 10][i % 4]));
    const screen = { at: 1, v: 99, notes, pages: [{ start: 1.5, end: 24, notes: notes.length }], capo: 0 };
    localStorage.setItem("fretline:fixes:2Lq784V-KPw", JSON.stringify({ edits: {}, added: [], updatedAt: 1, screen, info: { song: "Believer", artist: "Imagine Dragons", tags: ["Learning", "fingerstyle", "very long custom tag"] }, progress: { done: [1], best: { "1": 0.75 }, days: {}, last: { line: 2, at: Date.now() - 3600_000 } } }));
    localStorage.setItem("fretline:fixes-index", JSON.stringify(["2Lq784V-KPw"]));
  });
}

async function back(page: Page): Promise<void> {
  await page.waitForTimeout(150);
  await page.goBack();
  await page.waitForTimeout(150);
}

let screenW = 360;

async function fits(page: Page, where: string): Promise<void> {
  await page.waitForTimeout(250);
  const bad = await page.evaluate((W) => {
    // (a phone browser zooms out when something is too wide: then innerWidth grows)
    const out: string[] = [];
    const scroller = (el: Element | null): boolean => {
      for (let p = el?.parentElement ?? null; p; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX;
        if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return true;
      }
      return false;
    };
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.opacity === "0") continue;
      if (r.right <= W + 1 && r.left >= -1) continue;
      if (scroller(el)) continue;
      out.push(`${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}.${(el.getAttribute("class") ?? "").split(" ").join(".")} ${Math.round(r.left)}–${Math.round(r.right)} of ${W}`);
    }
    if (document.documentElement.scrollWidth > W + 1) out.push(`page is ${document.documentElement.scrollWidth} wide`);
    if (innerWidth > W + 1) out.push(`zoomed out to ${innerWidth}`);
    return out.slice(0, 8);
  }, screenW);
  expect(bad, where).toEqual([]);
}

for (const width of [360, 320, 280]) {
  test(`every screen fits at ${width} px wide`, async ({ browser }) => {
    test.setTimeout(90_000);
    screenW = width;
    const ctx = await browser.newContext({ viewport: { width, height: 720 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await fakeSupabase(page);
    await signedIn(page);
    await seed(page);
    await page.goto("/");
    await fits(page, "tuner");
    await page.click('#tool-switch button[data-tool="metro"]');
    await fits(page, "metronome");
    await page.click("#menu-btn");
    await fits(page, "menu");
    await back(page);
    await page.click('.tab[data-view="lessons"]');
    await fits(page, "lessons");
    await page.click(".lib-more");
    await fits(page, "song actions");
    await page.click("#sa-details");
    await expect(page.locator("#song-sheet")).toBeVisible();
    await fits(page, "details");
    await back(page);
    await page.click("#lib-sort");
    await fits(page, "sort");
    await back(page);
    await page.locator(".lesson-open").first().click();
    await expect(page.locator("#view-lesson")).toBeVisible();
    await fits(page, "lesson");
    await page.click('.lesson-tabs button[data-pane="notebook"]');
    await fits(page, "my notes");
    await page.click("#strip-practice");
    await expect(page.locator("#practice")).toBeVisible();
    await fits(page, "practice");
    await page.click("#pr-settings-btn");
    await fits(page, "practice settings");
    await page.locator(".pr-part .sel-btn").first().click();
    await fits(page, "line picker");
    await back(page);
    await page.click("#pr-close");
    await back(page);
    await page.click('.tab[data-view="learn"]');
    await fits(page, "learn");
    await page.click('.mod-card[data-module="m1"]');
    await fits(page, "module");
    await page.click('.li-card[data-lesson="m1-e-naturals"]');
    await fits(page, "lesson card");
    await page.click('[data-act="check"]');
    await fits(page, "game");
    await page.click("#game-close");
    await back(page);
    await back(page);
    await page.click('.mod-card[data-module="m0"]');
    await page.click('.li-card[data-lesson="m0-riff"]');
    await fits(page, "lesson with speed helper");
    await back(page);
    await back(page);
    await page.click('.lh .tool-card[data-tool="notegen"]');
    await fits(page, "note generator");
    await ctx.close();
  });
}
