import { describe, expect, it } from "vitest";
import { ago, allTags, cleanTag, displayName, filterRows, guessSong, pct, sortRows, type LibRow } from "../../src/lessons/library";

const row = (o: Partial<LibRow>): LibRow => ({
  id: "x", title: "Some video", song: "", artist: "", teacher: "", thumbnail: null, durationSec: 0, positionSec: 0,
  tags: [], kind: "none", total: 0, done: 0, lastAt: 0, addedAt: 0, openedAt: 0, ...o,
});

describe("library", () => {
  it("guesses song and artist from common titles (to pre-fill; you correct it)", () => {
    expect(guessSong("Believer - Imagine Dragons (Fingerstyle Guitar | TAB)")).toEqual({ song: "Believer", artist: "Imagine Dragons" });
    expect(guessSong("Love Story - Taylor Swift | Fingerstyle Guitar Tutorial")).toEqual({ song: "Love Story", artist: "Taylor Swift" });
    expect(guessSong("Perfect by Ed Sheeran [Easy Guitar Lesson]")).toEqual({ song: "Perfect", artist: "Ed Sheeran" });
    expect(guessSong("Just a title")).toEqual({ song: "Just a title", artist: "" });
  });

  it("shows your song name, else the video title", () => {
    expect(displayName(row({ song: "Believer" }))).toBe("Believer");
    expect(displayName(row({ song: "  " }))).toBe("Some video");
  });

  it("searches song, artist, teacher, title and tags; filters by tag", () => {
    const rows = [
      row({ id: "a", song: "Believer", artist: "Imagine Dragons", teacher: "Teacher A", tags: ["Learning"] }),
      row({ id: "b", song: "Love Story", artist: "Taylor Swift", teacher: "Teacher B", tags: ["Done", "fingerstyle"] }),
    ];
    expect(filterRows(rows, "imagine", null).map((r) => r.id)).toEqual(["a"]);
    expect(filterRows(rows, "taylor", null).map((r) => r.id)).toEqual(["b"]);
    expect(filterRows(rows, "fingerstyle", null).map((r) => r.id)).toEqual(["b"]);
    expect(filterRows(rows, "", "Learning").map((r) => r.id)).toEqual(["a"]);
    expect(filterRows(rows, "swift", "Learning")).toEqual([]);
  });

  it("sorts", () => {
    const rows = [
      row({ id: "a", song: "Zebra", addedAt: 1, lastAt: 50, total: 10, done: 2 }),
      row({ id: "b", song: "apple", addedAt: 3, openedAt: 10, total: 10, done: 9 }),
      row({ id: "c", song: "Mango", addedAt: 2, lastAt: 100 }),
    ];
    expect(sortRows(rows, "az").map((r) => r.id)).toEqual(["b", "c", "a"]);
    expect(sortRows(rows, "added").map((r) => r.id)).toEqual(["b", "c", "a"]);
    expect(sortRows(rows, "recent").map((r) => r.id)).toEqual(["c", "a", "b"]);
    expect(sortRows(rows, "progress").map((r) => r.id)).toEqual(["b", "a", "c"]);
    expect(pct(rows[1])).toBe(90);
  });

  it("tags: the usual three first, then yours", () => {
    expect(allTags([row({ tags: ["zz", "Done", "aa"] })])).toEqual(["Learning", "Want to learn", "Done", "aa", "zz"]);
    expect(cleanTag("  finger   style  ")).toBe("finger style");
  });

  it("says when you last practised", () => {
    const now = new Date(2026, 11, 12, 20, 0).getTime();
    expect(ago(0, now)).toBe("");
    expect(ago(new Date(2026, 11, 12, 9, 0).getTime(), now)).toBe("today");
    expect(ago(new Date(2026, 11, 11, 22, 0).getTime(), now)).toBe("yesterday");
    expect(ago(new Date(2026, 11, 9, 12, 0).getTime(), now)).toBe("3 days ago");
    expect(ago(new Date(2026, 10, 20, 12, 0).getTime(), now)).toBe("3 weeks ago");
  });
});
