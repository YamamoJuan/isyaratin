"use client";

import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SEED_LEARNING_PATHS } from "@/lib/data/lmsSeed";
import type {
  ActivityRecord,
  CourseEnrollment,
  LeaderboardEntry,
  LessonContentBlock,
  LmsCourse,
  LmsLearningPath,
  LmsLesson,
  LmsModule,
} from "@/types/lms";

export interface UserLearningSnapshot {
  isPersisted: boolean;
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  totalTimeSeconds: number;
  completedLessonIds: string[];
  completedLessonSlugs: string[];
  enrollments: CourseEnrollment[];
  unlockedAchievementCodes: string[];
  recentActivity: ActivityRecord[];
}

export async function fetchLearningPaths(): Promise<{
  paths: LmsLearningPath[];
  isPersisted: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { paths: SEED_LEARNING_PATHS, isPersisted: false };
  }

  const supabase = createClient();
  if (!supabase) {
    return { paths: SEED_LEARNING_PATHS, isPersisted: false };
  }

  const { data, error } = await supabase
    .from("learning_paths")
    .select(
      `
      *,
      courses (
        *,
        modules (
          *,
          lessons (
            *,
            lesson_contents (*)
          )
        )
      )
    `
    )
    .order("sort_order", { ascending: true });

  if (error || !data || data.length === 0) {
    return { paths: SEED_LEARNING_PATHS, isPersisted: false };
  }

  const normalized: LmsLearningPath[] = data.map((path) => ({
    ...path,
    courses: ((path.courses as LmsCourse[]) ?? [])
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((course) => ({
        ...course,
        objectives: Array.isArray(course.objectives) ? course.objectives : [],
        modules: ((course.modules as LmsModule[]) ?? [])
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((mod) => ({
            ...mod,
            lessons: ((mod.lessons as LmsLesson[]) ?? [])
              .sort((a, b) => a.sort_order - b.sort_order)
              .map((les) => {
                const rawLes = les as LmsLesson & {
                  lesson_contents?: LessonContentBlock[];
                };
                const blocks = rawLes.lesson_contents ?? rawLes.contents ?? [];
                return {
                  ...les,
                  contents: [...blocks].sort(
                    (a, b) => a.sort_order - b.sort_order
                  ),
                };
              }),
          })),
      })),
  }));

  return { paths: normalized, isPersisted: true };
}

export async function fetchUserLearningSnapshot(
  userId: string | null
): Promise<UserLearningSnapshot> {
  if (!userId || !isSupabaseConfigured()) {
    return {
      isPersisted: false,
      totalXp: 0,
      currentStreak: 0,
      longestStreak: 0,
      totalTimeSeconds: 0,
      completedLessonIds: [],
      completedLessonSlugs: [],
      enrollments: [],
      unlockedAchievementCodes: [],
      recentActivity: [],
    };
  }

  const supabase = createClient();
  if (!supabase) {
    return {
      isPersisted: false,
      totalXp: 0,
      currentStreak: 0,
      longestStreak: 0,
      totalTimeSeconds: 0,
      completedLessonIds: [],
      completedLessonSlugs: [],
      enrollments: [],
      unlockedAchievementCodes: [],
      recentActivity: [],
    };
  }

  const [xpRes, streakRes, progressRes, enrollRes, achRes, actRes] =
    await Promise.all([
      supabase.from("xp_transactions").select("amount").eq("user_id", userId),
      supabase
        .from("user_streaks")
        .select("current_streak, longest_streak")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("lesson_progress")
        .select("lesson_id, status, time_spent_seconds, lessons(slug)")
        .eq("user_id", userId),
      supabase
        .from("course_enrollments")
        .select("*")
        .eq("user_id", userId),
      supabase
        .from("user_achievements")
        .select("achievements(code)")
        .eq("user_id", userId),
      supabase
        .from("learning_activity")
        .select("id, activity_type, title, xp_delta, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  const totalXp = (xpRes.data ?? []).reduce(
    (sum, row) => sum + Number(row.amount ?? 0),
    0
  );

  const progressRows = progressRes.data ?? [];
  const completedRows = progressRows.filter((r) => r.status === "completed");
  const totalTimeSeconds = progressRows.reduce(
    (sum, r) => sum + Number(r.time_spent_seconds ?? 0),
    0
  );

  const completedLessonIds = completedRows.map((r) => r.lesson_id as string);
  const completedLessonSlugs = completedRows
    .map((r) => {
      const lessonRel = r.lessons as { slug?: string } | { slug?: string }[] | null;
      if (Array.isArray(lessonRel)) return lessonRel[0]?.slug ?? "";
      return lessonRel?.slug ?? "";
    })
    .filter(Boolean);

  const unlockedAchievementCodes = (achRes.data ?? [])
    .map((row) => {
      const rel = row.achievements as { code?: string } | { code?: string }[] | null;
      if (Array.isArray(rel)) return rel[0]?.code ?? "";
      return rel?.code ?? "";
    })
    .filter(Boolean);

  return {
    isPersisted: true,
    totalXp,
    currentStreak: streakRes.data?.current_streak ?? 0,
    longestStreak: streakRes.data?.longest_streak ?? 0,
    totalTimeSeconds,
    completedLessonIds,
    completedLessonSlugs,
    enrollments: (enrollRes.data as CourseEnrollment[]) ?? [],
    unlockedAchievementCodes,
    recentActivity: (actRes.data as ActivityRecord[]) ?? [],
  };
}

export async function enrollInCourse(
  userId: string,
  courseId: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  if (!supabase) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { error } = await supabase.from("course_enrollments").upsert(
    {
      user_id: userId,
      course_id: courseId,
      status: "active",
    },
    { onConflict: "user_id,course_id" }
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function completeLessonRpc(
  lessonUuid: string,
  timeSpentSeconds = 120
): Promise<{
  ok: boolean;
  xpAwarded: number;
  alreadyCompleted: boolean;
  error?: string;
}> {
  const supabase = createClient();
  if (!supabase) {
    return {
      ok: false,
      xpAwarded: 0,
      alreadyCompleted: false,
      error: "Supabase belum dikonfigurasi.",
    };
  }

  const { data, error } = await supabase.rpc("complete_lesson_secure", {
    p_lesson_id: lessonUuid,
    p_time_spent_seconds: timeSpentSeconds,
  });

  if (error) {
    return {
      ok: false,
      xpAwarded: 0,
      alreadyCompleted: false,
      error: error.message,
    };
  }

  const payload = data as {
    xp_awarded?: number;
    already_completed?: boolean;
  } | null;

  return {
    ok: true,
    xpAwarded: payload?.xp_awarded ?? 0,
    alreadyCompleted: Boolean(payload?.already_completed),
  };
}

export async function completeDailyChallengeRpc(
  challengeLabel: string
): Promise<{
  ok: boolean;
  xpAwarded: number;
  alreadyCompleted: boolean;
  error?: string;
}> {
  const supabase = createClient();
  if (!supabase) {
    return {
      ok: false,
      xpAwarded: 0,
      alreadyCompleted: false,
      error: "Supabase belum dikonfigurasi.",
    };
  }

  const { data, error } = await supabase.rpc("complete_daily_challenge_secure", {
    p_challenge_label: challengeLabel,
  });

  if (error) {
    return {
      ok: false,
      xpAwarded: 0,
      alreadyCompleted: false,
      error: error.message,
    };
  }

  const payload = data as {
    xp_awarded?: number;
    already_completed?: boolean;
  } | null;

  return {
    ok: true,
    xpAwarded: payload?.xp_awarded ?? 0,
    alreadyCompleted: Boolean(payload?.already_completed),
  };
}

export async function fetchLeaderboard(
  period: "all_time" | "weekly" = "all_time"
): Promise<{ entries: LeaderboardEntry[]; isPersisted: boolean }> {
  if (!isSupabaseConfigured()) {
    return { entries: [], isPersisted: false };
  }
  const supabase = createClient();
  if (!supabase) {
    return { entries: [], isPersisted: false };
  }

  const { data, error } = await supabase.rpc("get_leaderboard", {
    p_period: period,
    p_limit: 25,
  });

  if (error || !data) {
    return { entries: [], isPersisted: false };
  }

  return {
    entries: (data as LeaderboardEntry[]).map((row) => ({
      ...row,
      total_xp: Number(row.total_xp ?? 0),
      rank_position: Number(row.rank_position ?? 1),
    })),
    isPersisted: true,
  };
}
