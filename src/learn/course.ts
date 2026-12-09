import { M0 } from "./content/m0-start";
import { M1 } from "./content/m1-notes";
import { M2 } from "./content/m2-rhythm";
import { M3 } from "./content/m3-scales";
import { M4 } from "./content/m4-chords";
import { M5 } from "./content/m5-anywhere";
import { M6 } from "./content/m6-keys";
import { M7 } from "./content/m7-ear";
import { M8 } from "./content/later";
import type { Chapter, Lesson, Module } from "./types";

export const COURSE: Module[] = [M0, M1, M2, M3, M4, M5, M6, M7, M8];

export interface Located {
  lesson: Lesson;
  chapter: Chapter;
  module: Module;
  /** "1.2.3": module.chapter.lesson */
  code: string;
}

export function allLessons(): Located[] {
  const out: Located[] = [];
  for (const module of COURSE)
    module.chapters.forEach((chapter, ci) => chapter.lessons.forEach((lesson, li) => out.push({ lesson, chapter, module, code: `${module.n}.${ci + 1}.${li + 1}` })));
  return out;
}

export function findLesson(id: string): Located | undefined {
  return allLessons().find((x) => x.lesson.id === id);
}

export function findModule(id: string): Module | undefined {
  return COURSE.find((m) => m.id === id);
}
