import { describe, expect, it } from "vitest";
import { cardsToReview, courseProgress, courseStatus, currentStreak, EMPTY_PROGRESS, findLesson, lockedBy, nextUp, savedProgress } from "@/lib/learning";
import type { LmsCourse } from "@/types/lms";

/** Course a: module 1 with a1, a2, then module 2 with a3, locked by module 1. Course b: b1. Course c: empty. */
const course = (id: string, modules: string[][]) =>
  ({
    id,
    modules: modules.map((lessons, i) => ({
      id: `${id}-m${i}`,
      unlock_after_module_id: i ? `${id}-m${i - 1}` : null,
      lessons: lessons.map((lesson) => ({ id: lesson, is_coming_soon: lesson.endsWith("soon"), quiz_questions: [{}], cards: [{ id: `card-${lesson}` }] })),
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
    ["a lesson that got locked is not resumed", [], "a3", "a1"],
    ["a finished course leads to another", ["b1"], "b1", "a1"],
    ["a lesson that was removed is ignored", [], "gone", "a1"],
    ["nothing is left", ["a1", "a2", "a3", "b1"], "b1", null],
  ])("%s", (_name, completed, last, expected) => expect(next(completed, last)).toBe(expected));
});

it("locks a lesson until those before it are done, but never a finished one", () => {
  const [a] = courses;
  const lock = (id: string, completed: string[]) =>
    lockedBy(a, a.modules.flatMap((m) => m.lessons).find((l) => l.id === id)!, completed)?.id ?? null;
  expect(lock("a1", [])).toBeNull();
  expect(lock("a2", [])).toBe("a1");
  expect(lock("a3", ["a1"])).toBe("a2");
  expect(lock("a3", ["a1", "a2"])).toBeNull();
  expect(lock("a3", ["a3"])).toBeNull();
  const soon = course("d", [["d1soon", "d2"]]);
  expect(lockedBy(soon, soon.modules[0].lessons[1], [])).toBeNull();
  expect(courseProgress(soon, []).total).toBe(1);
});

it("completes a course with an assessment only with a certificate", () => {
  const a = { ...courses[0], assessment: {} } as LmsCourse;
  const done = { ...EMPTY_PROGRESS, completedLessonIds: ["a1", "a2", "a3"], passedQuizIds: ["a1", "a2"] };
  expect(courseStatus(a, done)).toMatchObject({ lessonsDone: true, assessmentOpen: false, unpassed: [{ id: "a3" }] });
  const passed = { ...done, passedQuizIds: ["a1", "a2", "a3", "a"] };
  expect(courseStatus(a, passed)).toMatchObject({ assessmentOpen: true, completed: false });
  expect(courseStatus(a, { ...passed, certificateCourseIds: ["a"] }).completed).toBe(true);
  expect(courseStatus(courses[2], { ...EMPTY_PROGRESS, passedQuizIds: ["c"] }).assessmentOpen).toBe(false);
});

it("completes a course without an assessment by its lessons, exercises and final quiz", () => {
  const b = { ...courses[1], assessment: null };
  const done = { ...EMPTY_PROGRESS, completedLessonIds: ["b1"], passedQuizIds: ["b"] };
  expect(courseStatus(b, done).completed).toBe(false);
  expect(courseStatus(b, { ...done, passedQuizIds: ["b1"] }).completed).toBe(false);
  expect(courseStatus(b, { ...done, passedQuizIds: ["b1", "b"] }).completed).toBe(true);
  expect(courseStatus({ ...courses[2], assessment: null }, { ...EMPTY_PROGRESS, passedQuizIds: ["c"] }).completed).toBe(false);
});

it("reviews cards of finished lessons, unknown ones first", () => {
  const progress = { ...EMPTY_PROGRESS, completedLessonIds: ["a1", "a2"], understoodCardIds: ["card-a1"] };
  expect(cardsToReview(courses, progress).map((c) => c.id)).toEqual(["card-a2", "card-a1"]);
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

it("reads saved demo progress, and drops only what cannot be used", () => {
  const good = { completedLessonIds: ["a1"], lastLessonId: "a2", quizScores: { a1: { correct: 2, total: 3 } }, passedQuizIds: ["a1"] };
  expect(savedProgress(good)).toEqual({ ...EMPTY_PROGRESS, ...good });
  expect(savedProgress({ ...good, passedQuizIds: "a1", lastLessonId: 5, quizScores: { ...good.quizScores, a2: null } })).toEqual({
    ...EMPTY_PROGRESS,
    ...good,
    passedQuizIds: [],
    lastLessonId: null,
  });
  const nothing = { completedLessonIds: null, quizScores: null, passedQuizIds: null, understoodCardIds: [null] };
  for (const saved of [null, 5, "x", [], {}, nothing]) expect(savedProgress(saved)).toEqual(EMPTY_PROGRESS);
});
