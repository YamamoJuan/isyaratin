import type { DailyGoalKind, LearningCard, LmsCourse, LmsLesson } from "@/types/lms";

export interface QuizScore {
  correct: number;
  total: number;
}

/** Counted by the database, so null in demo mode. */
export interface LearningStats {
  today: Record<DailyGoalKind, number>;
  week: { day: string; xp: number }[];
  answered: number;
  correct: number;
  challenge_done: boolean;
}

/** The score that passes a quiz, as pass_score() in the database. */
export const PASS_SCORE = 70;

export interface Progress {
  completedLessonIds: string[];
  /** The lesson opened most recently, finished or not. */
  lastLessonId: string | null;
  /** The latest finished quiz per lesson id or course id, and under "mixed" and "daily". */
  quizScores: Record<string, QuizScore>;
  /** The lesson and course ids whose quiz was passed at least once. */
  passedQuizIds: string[];
  understoodCardIds: string[];
  /** The courses whose practical assessment was passed. */
  certificateCourseIds: string[];
  stats: LearningStats | null;
  xp: number;
  streak: number;
  longestStreak: number;
  achievementCodes: string[];
}

export const EMPTY_PROGRESS: Progress = {
  completedLessonIds: [],
  lastLessonId: null,
  quizScores: {},
  passedQuizIds: [],
  understoodCardIds: [],
  certificateCourseIds: [],
  stats: null,
  xp: 0,
  streak: 0,
  longestStreak: 0,
  achievementCodes: [],
};

/** Demo progress as saved in the browser, which older versions and people can write too: unusable fields start empty. */
export function savedProgress(saved: unknown): Progress {
  const from = (saved ?? {}) as Record<string, unknown>;
  const ids = (value: unknown): string[] => (Array.isArray(value) ? value.filter((id) => typeof id === "string") : []);
  const isScore = (value: unknown): value is QuizScore => {
    const score = value as Partial<QuizScore> | null;
    return typeof score?.correct === "number" && typeof score.total === "number";
  };
  return {
    ...EMPTY_PROGRESS,
    completedLessonIds: ids(from.completedLessonIds),
    lastLessonId: typeof from.lastLessonId === "string" ? from.lastLessonId : null,
    quizScores: Object.fromEntries(
      Object.entries(from.quizScores ?? {}).filter((entry): entry is [string, QuizScore] => isScore(entry[1]))
    ),
    passedQuizIds: ids(from.passedQuizIds),
    understoodCardIds: ids(from.understoodCardIds),
  };
}

/** The lessons that can be learned and that a course requires. */
export const lessonsOf = (course: LmsCourse): LmsLesson[] =>
  course.modules.flatMap((m) => m.lessons.filter((l) => !l.is_coming_soon));

export function courseProgress(course: LmsCourse, completed: string[]) {
  const lessons = lessonsOf(course);
  const done = lessons.filter((l) => completed.includes(l.id)).length;
  return { done, total: lessons.length, percent: lessons.length ? Math.round((done / lessons.length) * 100) : 0 };
}

export const minutesOf = (course: LmsCourse) => lessonsOf(course).reduce((sum, l) => sum + l.duration_minutes, 0);

/** The lesson that must be finished before this one opens, or null when it is open. As lesson_blocker_internal() in the database. */
export function lockedBy(course: LmsCourse, lesson: LmsLesson, completed: string[]): LmsLesson | null {
  if (completed.includes(lesson.id)) return null;
  const mod = course.modules.find((m) => m.lessons.includes(lesson))!;
  const before = course.modules.find((m) => m.id === mod.unlock_after_module_id)?.lessons ?? [];
  const earlier = mod.lessons.slice(0, mod.lessons.indexOf(lesson));
  return [...before, ...earlier].find((l) => !l.is_coming_soon && !completed.includes(l.id)) ?? null;
}

/** How far a learner is towards completing a course: by its practical assessment, or by its quizzes when it has none. */
export function courseStatus(course: LmsCourse, progress: Progress) {
  const lessons = lessonsOf(course);
  const lessonsDone = lessons.length > 0 && lessons.every((l) => progress.completedLessonIds.includes(l.id));
  const unpassed = lessons.filter((l) => l.quiz_questions.length > 0 && !progress.passedQuizIds.includes(l.id));
  const finalQuizPassed = progress.passedQuizIds.includes(course.id);
  const requirementsMet = lessonsDone && unpassed.length === 0 && finalQuizPassed;
  return {
    lessonsDone,
    /** Lessons whose exercise still has to be passed. */
    unpassed,
    finalQuizPassed,
    assessmentOpen: requirementsMet,
    completed: course.assessment ? progress.certificateCourseIds.includes(course.id) : requirementsMet,
  };
}

/** The cards of finished lessons, those not understood yet first. */
export function cardsToReview(courses: LmsCourse[], progress: Progress): LearningCard[] {
  const known = (card: LearningCard) => Number(progress.understoodCardIds.includes(card.id));
  return courses
    .flatMap(lessonsOf)
    .filter((lesson) => progress.completedLessonIds.includes(lesson.id))
    .flatMap((lesson) => lesson.cards)
    .sort((a, b) => known(a) - known(b));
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
  if (last && !completed.includes(last.lesson.id) && !last.lesson.is_coming_soon && !lockedBy(last.course, last.lesson, completed)) {
    return last;
  }
  const order = last ? [last.course, ...courses.filter((c) => c !== last.course)] : courses;
  for (const course of order) {
    for (const mod of course.modules) {
      const lesson = mod.lessons.find(
        (l) => !l.is_coming_soon && !completed.includes(l.id) && !lockedBy(course, l, completed)
      );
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
