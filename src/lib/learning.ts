import type { LmsCourse, LmsLesson, LmsModule } from "@/types/lms";

export interface QuizScore {
  correct: number;
  total: number;
}

export interface Progress {
  completedLessonIds: string[];
  /** The lesson opened most recently, finished or not. */
  lastLessonId: string | null;
  /** The latest finished quiz per lesson id, and under "all" for the mixed quiz. */
  quizScores: Record<string, QuizScore>;
  xp: number;
  streak: number;
  longestStreak: number;
  achievementCodes: string[];
}

export const EMPTY_PROGRESS: Progress = {
  completedLessonIds: [],
  lastLessonId: null,
  quizScores: {},
  xp: 0,
  streak: 0,
  longestStreak: 0,
  achievementCodes: [],
};

export const lessonsOf = (course: LmsCourse): LmsLesson[] => course.modules.flatMap((m) => m.lessons);

export function courseProgress(course: LmsCourse, completed: string[]) {
  const lessons = lessonsOf(course);
  const done = lessons.filter((l) => completed.includes(l.id)).length;
  return { done, total: lessons.length, percent: lessons.length ? Math.round((done / lessons.length) * 100) : 0 };
}

/** The module that must be finished before this one opens, or null when it is open. */
export function lockedBy(course: LmsCourse, module: LmsModule, completed: string[]): LmsModule | null {
  const before = course.modules.find((m) => m.id === module.unlock_after_module_id);
  return before && before.lessons.some((l) => !completed.includes(l.id)) ? before : null;
}

export function findLesson(courses: LmsCourse[], match: (lesson: LmsLesson) => boolean) {
  for (const course of courses) {
    for (const mod of course.modules) {
      const lesson = mod.lessons.find(match);
      if (lesson) return { course, module: mod, lesson };
    }
  }
  return null;
}

/** What to do next: the unfinished lesson last opened, else the first open one, starting in the same course. */
export function nextUp(courses: LmsCourse[], { completedLessonIds: completed, lastLessonId }: Progress) {
  const last = lastLessonId ? findLesson(courses, (l) => l.id === lastLessonId) : null;
  if (last && !completed.includes(last.lesson.id)) return last;
  const order = last ? [last.course, ...courses.filter((c) => c !== last.course)] : courses;
  for (const course of order) {
    for (const mod of course.modules) {
      if (lockedBy(course, mod, completed)) continue;
      const lesson = mod.lessons.find((l) => !completed.includes(l.id));
      if (lesson) return { course, module: mod, lesson };
    }
  }
  return null;
}

/** A streak ends when a day passes without activity, but the database only notices at the next activity. */
export function currentStreak(streak: number, lastDay: string | null, today: string): number {
  if (!lastDay) return 0;
  return (Date.parse(today) - Date.parse(lastDay)) / 86_400_000 <= 1 ? streak : 0;
}
