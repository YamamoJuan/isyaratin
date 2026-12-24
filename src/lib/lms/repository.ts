import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { currentStreak, type Progress } from "@/lib/learning";
import { getLocalDateString } from "@/lib/gamification";
import type { Achievement, LeaderboardEntry, LessonReward, LmsCourse, LmsLearningPath } from "@/types/lms";

/** Every function here needs Supabase and throws when it fails. Demo mode lives in LearningContext. */
function db(): SupabaseClient {
  const client = createClient();
  if (!client) throw new Error("Supabase is not configured");
  return client;
}

/** The data of a Supabase answer, or an exception. */
export function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (error) throw new Error(error.message);
  if (data === null || data === undefined) throw new Error("Empty answer");
  return data as NonNullable<T>;
}

export const rpc = async <T>(name: string, args?: Record<string, unknown>) =>
  unwrap(await db().rpc(name, args)) as T;

const bySortOrder = (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order;

export async function fetchLearningPaths(): Promise<LmsLearningPath[]> {
  const rows = unwrap(
    await db()
      .from("learning_paths")
      .select("*, courses(*, modules(*, lessons(*, contents:lesson_contents(*), quiz_questions(id))))")
      .order("sort_order")
  ) as LmsLearningPath[];
  for (const course of rows.flatMap((path) => path.courses.sort(bySortOrder))) {
    for (const mod of course.modules.sort(bySortOrder)) {
      for (const lesson of mod.lessons.sort(bySortOrder)) lesson.contents.sort(bySortOrder);
    }
  }
  return rows;
}

export const fetchCourses = async (): Promise<LmsCourse[]> =>
  (await fetchLearningPaths()).flatMap((path) => path.courses);

export async function fetchProgress(userId: string, timeZone?: string): Promise<Progress> {
  const mine = (table: string, columns: string) => db().from(table).select(columns).eq("user_id", userId);
  const [xp, streaks, lessons, quizzes, achievements] = await Promise.all([
    mine("xp_transactions", "amount"),
    mine("user_streaks", "current_streak, longest_streak, last_activity_date"),
    mine("lesson_progress", "lesson_id, status").order("updated_at", { ascending: false }),
    mine("quiz_attempts", "lesson_id, correct_count, total_questions")
      .eq("status", "finished")
      .order("completed_at", { ascending: false })
      .limit(100),
    mine("user_achievements", "achievements(code)"),
  ]);
  const lessonRows = unwrap(lessons) as unknown as { lesson_id: string; status: string }[];
  const [streak] = unwrap(streaks) as unknown as {
    current_streak: number;
    longest_streak: number;
    last_activity_date: string | null;
  }[];
  const quizScores: Progress["quizScores"] = {};
  for (const row of unwrap(quizzes) as unknown as {
    lesson_id: string | null;
    correct_count: number;
    total_questions: number;
  }[]) {
    quizScores[row.lesson_id ?? "all"] ??= { correct: row.correct_count, total: row.total_questions };
  }
  return {
    completedLessonIds: lessonRows.filter((r) => r.status === "completed").map((r) => r.lesson_id),
    lastLessonId: lessonRows[0]?.lesson_id ?? null,
    quizScores,
    xp: (unwrap(xp) as unknown as { amount: number }[]).reduce((sum, row) => sum + row.amount, 0),
    streak: streak
      ? currentStreak(streak.current_streak, streak.last_activity_date, getLocalDateString(new Date(), timeZone))
      : 0,
    longestStreak: streak?.longest_streak ?? 0,
    achievementCodes: (unwrap(achievements) as unknown as { achievements: { code: string } }[]).map(
      (row) => row.achievements.code
    ),
  };
}

/** Also enrolls the learner in the course. Refuses lessons in a locked module. */
export const startLesson = (lessonId: string) => rpc("start_lesson_secure", { p_lesson_id: lessonId });

export const completeLesson = (lessonId: string, seconds: number) =>
  rpc<LessonReward>("complete_lesson_secure", { p_lesson_id: lessonId, p_time_spent_seconds: seconds });

export const fetchAchievements = async () =>
  unwrap(await db().from("achievements").select("code, title, description").order("rule_threshold")) as Achievement[];

export const fetchLeaderboard = (period: "all_time" | "weekly") =>
  rpc<LeaderboardEntry[]>("get_leaderboard", { p_period: period, p_limit: 25 });
