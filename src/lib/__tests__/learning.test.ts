import { describe, expect, it } from "vitest";
import { courseProgress, currentStreak, EMPTY_PROGRESS, findLesson, lockedBy, nextUp } from "@/lib/learning";
import type { LmsCourse } from "@/types/lms";

/** Course a: module 1 with a1, a2, then module 2 with a3, locked by module 1. Course b: b1. Course c: empty. */
const course = (id: string, modules: string[][]) =>
  ({
    id,
    modules: modules.map((lessons, i) => ({
      id: `${id}-m${i}`,
      unlock_after_module_id: i ? `${id}-m${i - 1}` : null,
      lessons: lessons.map((lesson) => ({ id: lesson })),
    })),
  }) as unknown as LmsCourse;
const courses = [course("a", [["a1", "a2"], ["a3"]]), course("b", [["b1"]]), course("c", [])];
const next = (completedLessonIds: string[], lastLessonId: string | null = null) =>
  nextUp(courses, { ...EMPTY_PROGRESS, completedLessonIds, lastLessonId })?.lesson.id ?? null;

describe("what to learn next", () => {
  it.each([
    ["a new learner starts at the beginning", [], null, "a1"],
    ["an unfinished lesson is resumed", [], "b1", "b1"],
    ["the next lesson follows in the same course", ["a1"], "a1", "a2"],
    ["a finished module opens the next one", ["a1", "a2"], "a2", "a3"],
    ["a skipped lesson comes before a locked module", ["a2"], "a2", "a1"],
    ["a finished course leads to another", ["b1"], "b1", "a1"],
    ["a lesson that was removed is ignored", [], "gone", "a1"],
    ["nothing is left", ["a1", "a2", "a3", "b1"], "b1", null],
  ])("%s", (_name, completed, last, expected) => expect(next(completed, last)).toBe(expected));
});

it("locks a module until the one before is complete", () => {
  const [a] = courses;
  expect(lockedBy(a, a.modules[1], ["a1"])?.id).toBe("a-m0");
  expect(lockedBy(a, a.modules[1], ["a1", "a2"])).toBeNull();
  expect(lockedBy(a, a.modules[0], [])).toBeNull();
});

it("counts progress, also in an empty course", () => {
  expect(courseProgress(courses[0], ["a1", "b1"])).toEqual({ done: 1, total: 3, percent: 33 });
  expect(courseProgress(courses[2], [])).toEqual({ done: 0, total: 0, percent: 0 });
  expect(findLesson(courses, (l) => l.id === "zz")).toBeNull();
});

it("a streak lasts through today and ends after a missed day", () => {
  expect(currentStreak(4, "2026-03-01", "2026-03-01")).toBe(4);
  expect(currentStreak(4, "2026-02-28", "2026-03-01")).toBe(4);
  expect(currentStreak(4, "2026-02-27", "2026-03-01")).toBe(0);
  expect(currentStreak(0, null, "2026-03-01")).toBe(0);
});
