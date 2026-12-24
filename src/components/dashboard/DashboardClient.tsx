"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  History,
  Info,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Container } from "@/components/layout/Container";
import { HandScene } from "@/components/3d/HandScene";
import { useLearning } from "@/lib/context/LearningContext";
import { useAuth } from "@/lib/context/AuthContext";
import {
  completeDailyChallengeRpc,
  fetchLearningPaths,
  fetchUserLearningSnapshot,
  type UserLearningSnapshot,
} from "@/lib/lms/repository";
import { calculateCompletionPercent, getLevelInfo } from "@/lib/gamification";
import { LESSONS } from "@/lib/data/lessons";
import { ACHIEVEMENTS, DAILY_CHALLENGE, MOCK_USER } from "@/lib/data/dashboard";
import { getHandPose } from "@/lib/data/handPoses";
import type { LmsLearningPath } from "@/types/lms";
import { cn } from "@/lib/utils";

const AVATAR_BG: Record<string, string> = {
  cobalt: "bg-cobalt text-white",
  tangerine: "bg-tangerine text-white",
  lime: "bg-lime text-ink",
  lavender: "bg-lavender text-ink",
  ink: "bg-ink text-white",
};

const PATH_ACCENT_STYLES = {
  cobalt: {
    bar: "bg-cobalt",
    tag: "bg-cobalt-soft text-cobalt",
    borderHover: "hover:border-cobalt",
  },
  tangerine: {
    bar: "bg-tangerine",
    tag: "bg-tangerine-soft text-[#B8471C]",
    borderHover: "hover:border-tangerine",
  },
  lime: {
    bar: "bg-lime",
    tag: "bg-lime-soft text-[#4E6B0E]",
    borderHover: "hover:border-[#8AB525]",
  },
  lavender: {
    bar: "bg-lavender",
    tag: "bg-lavender-soft text-[#543EA8]",
    borderHover: "hover:border-lavender",
  },
};

export function DashboardClient() {
  const { user, profile, loading: authLoading, isConfigured, notify } = useAuth();
  const {
    xp: localXp,
    streakDays: localStreak,
    completedLessonIds: localCompleted,
    dailyChallengeDone,
    completeDailyChallenge,
  } = useLearning();

  const [paths, setPaths] = useState<LmsLearningPath[]>([]);
  const [snapshot, setSnapshot] = useState<UserLearningSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingDaily, setSubmittingDaily] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setLoading(true);
    Promise.all([
      fetchLearningPaths(),
      fetchUserLearningSnapshot(user?.id ?? null),
    ]).then(([pathRes, snap]) => {
      if (!active) return;
      setPaths(pathRes.paths);
      setSnapshot(snap);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user, authLoading]);

  if (isConfigured && (authLoading || loading)) {
    return (
      <div className="bg-ivory py-10 sm:py-14">
        <Container>
          <div className="space-y-6">
            <div className="flex items-center gap-4 border-b border-ivory-border pb-8">
              <div className="h-14 w-14 animate-pulse rounded-sharp bg-ivory-deep" />
              <div className="space-y-2.5">
                <div className="h-3 w-36 animate-pulse rounded bg-ivory-deep" />
                <div className="h-8 w-72 animate-pulse rounded bg-ivory-deep" />
              </div>
            </div>
            <div className="h-28 animate-pulse rounded-editorial border border-ivory-border bg-white/80" />
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="h-72 animate-pulse rounded-editorial bg-cobalt/15 lg:col-span-7" />
              <div className="h-72 animate-pulse rounded-editorial border border-ivory-border bg-white/80 lg:col-span-5" />
            </div>
          </div>
        </Container>
      </div>
    );
  }

  const isPersisted = Boolean(isConfigured && user);
  const metaName =
    typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const displayName = isPersisted
    ? profile?.full_name || metaName || user?.email?.split("@")[0] || "Pemelajar"
    : MOCK_USER.name;
  const firstName = displayName.split(" ")[0];
  const avatarColor = AVATAR_BG[profile?.avatar_seed ?? "cobalt"] ?? AVATAR_BG.cobalt;

  const activeXp = isPersisted ? snapshot?.totalXp ?? 0 : localXp;
  const activeStreak = isPersisted ? snapshot?.currentStreak ?? 0 : localStreak;
  const levelInfo = getLevelInfo(activeXp);

  const allCourses = paths.flatMap((p) => p.courses);
  const allLessons = allCourses.flatMap((c) => c.modules.flatMap((m) => m.lessons));
  const totalLessonsCount = Math.max(allLessons.length, LESSONS.length);

  const completedIdsSet = new Set(
    isPersisted ? snapshot?.completedLessonIds ?? [] : localCompleted
  );
  const completedCount = isPersisted
    ? snapshot?.completedLessonIds.length ?? 0
    : localCompleted.length;

  const overallProgress = calculateCompletionPercent(
    completedCount,
    totalLessonsCount
  );

  const totalLearningMinutes = isPersisted
    ? Math.max(0, Math.round((snapshot?.totalTimeSeconds ?? 0) / 60))
    : MOCK_USER.todayMinutes;

  const nextLessonSlug =
    allLessons.find((l) => !completedIdsSet.has(l.id))?.slug ??
    LESSONS[0].id;
  const nextLessonTitle =
    allLessons.find((l) => l.slug === nextLessonSlug)?.title ?? LESSONS[0].title;

  const dailyPose = getHandPose(DAILY_CHALLENGE.poseId);

  const handleDailyChallenge = async () => {
    if (dailyChallengeDone || submittingDaily) return;

    if (isPersisted && user) {
      setSubmittingDaily(true);
      const res = await completeDailyChallengeRpc(DAILY_CHALLENGE.word);
      setSubmittingDaily(false);

      if (!res.ok) {
        notify({
          title: "Gagal mencatat tantangan harian",
          description: res.error,
          tone: "error",
        });
        return;
      }

      completeDailyChallenge(res.xpAwarded);
      notify({
        title: res.alreadyCompleted
          ? "Tantangan hari ini sudah tercatat"
          : `Tantangan selesai! +${res.xpAwarded} XP`,
        description: "Runtun harianmu telah diperbarui.",
        tone: "success",
      });
      const refreshed = await fetchUserLearningSnapshot(user.id);
      setSnapshot(refreshed);
      return;
    }

    completeDailyChallenge(DAILY_CHALLENGE.xpReward);
    notify({
      title: `Tantangan selesai (+${DAILY_CHALLENGE.xpReward} XP)`,
      description: "Tercatat pada sesi pratinjau lokal.",
      tone: "info",
    });
  };

  const enrolledCourseIds = new Set(
    (snapshot?.enrollments ?? []).map((e) => e.course_id)
  );
  const hasNoEnrollments = isPersisted && enrolledCourseIds.size === 0;

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <Container>
        {/* Honest Demo Mode Banner when Supabase is not configured */}
        {!isPersisted && !loading && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-sharp border border-cobalt/25 bg-cobalt-soft/70 px-4 py-3 text-xs text-ink">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0 text-cobalt" />
              <span>
                <strong>Mode Pratinjau Lokal:</strong> Statistik di bawah
                menggunakan data tiruan. Hubungkan proyek Supabase di{" "}
                <code className="font-mono">.env.local</code> dan masuk akun
                untuk pelacakan progres persisten.
              </span>
            </div>
            <Link
              href="/masuk"
              className="font-semibold text-cobalt hover:underline"
            >
              Masuk Akun →
            </Link>
          </div>
        )}

        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col justify-between gap-6 border-b border-ivory-border pb-8 lg:flex-row lg:items-end"
        >
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "flex h-14 w-14 shrink-0 items-center justify-center rounded-sharp font-display text-xl font-extrabold",
                avatarColor
              )}
              aria-hidden="true"
            >
              {firstName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <p className="font-mono text-xs text-ink-muted">
                LEVEL {levelInfo.level} · {levelInfo.name.toUpperCase()}
              </p>
              <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
                Selamat datang kembali, {firstName}!
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-secondary">
                Konsistensi kecil setiap hari membangun kelancaran berisyarat.
                Lanjutkan sesi singkat hari ini untuk menjaga ritme belajarmu.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-sharp border border-ivory-border bg-white px-4 py-2.5">
              <Flame className="h-4 w-4 text-tangerine" aria-hidden="true" />
              <span className="font-display text-sm font-bold text-ink">
                {activeStreak} Hari Beruntun
              </span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-sharp border border-cobalt/20 bg-cobalt-soft px-4 py-2.5">
              <Sparkles className="h-4 w-4 text-cobalt" aria-hidden="true" />
              <span className="font-mono text-sm font-semibold text-cobalt">
                {activeXp} XP
              </span>
            </div>
          </div>
        </motion.div>

        {/* Learning Statistics Strip */}
        <div className="mt-8 grid grid-cols-2 gap-4 rounded-editorial border border-ivory-border bg-white p-5 sm:grid-cols-4 sm:divide-x sm:divide-ivory-border sm:gap-0">
          <div className="sm:pr-6">
            <p className="font-mono text-[11px] text-ink-muted">PROGRES TOTAL</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">
              {overallProgress}%
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ivory-deep">
              <div
                className="h-full bg-cobalt transition-all duration-500"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
          </div>

          <div className="sm:px-6">
            <p className="font-mono text-[11px] text-ink-muted">TINGKAT SAAT INI</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">
              {levelInfo.name}
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              {levelInfo.xpToNext > 0
                ? `${levelInfo.xpToNext} XP lagi naik level`
                : "Level tertinggi tercapai"}
            </p>
          </div>

          <div className="sm:px-6">
            <p className="font-mono text-[11px] text-ink-muted">
              PELAJARAN SELESAI
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">
              {completedCount}
              <span className="text-base font-medium text-ink-muted">
                /{totalLessonsCount}
              </span>
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              {isPersisted
                ? `${enrolledCourseIds.size} kursus terdaftar`
                : "Data pratinjau lokal"}
            </p>
          </div>

          <div className="sm:pl-6">
            <p className="font-mono text-[11px] text-ink-muted">WAKTU BELAJAR</p>
            <p className="mt-1 flex items-baseline gap-1 font-display text-2xl font-bold text-ink">
              {totalLearningMinutes}
              <span className="text-sm font-medium text-ink-muted">mnt</span>
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              Target harian: {profile?.daily_goal_minutes ?? 10} menit
            </p>
          </div>
        </div>

        {/* Main Asymmetric Grid: Continue Learning + Daily Challenge */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-editorial bg-cobalt p-7 text-white sm:p-8 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-sharp bg-white/15 px-2.5 py-1 font-mono text-[11px] text-sky-soft">
                  {hasNoEnrollments ? "MULAI KURSUS PERTAMA" : "LANJUTKAN BELAJAR"}
                </span>
                <Link
                  href="/kursus"
                  className="font-mono text-xs text-sky-soft underline-offset-4 hover:underline"
                >
                  Semua Kursus →
                </Link>
              </div>

              <h2 className="mt-5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                {hasNoEnrollments
                  ? "Belum ada kursus yang diikuti"
                  : "Dasar-Dasar BISINDO"}
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/85">
                {hasNoEnrollments
                  ? "Pilih kursus pertamamu dari katalog untuk mulai mencatat progres modul, kuis, dan runtun belajar harian."
                  : `Pelajaran berikutnya: ${nextLessonTitle}.`}
              </p>

              {!hasNoEnrollments && (
                <div className="mt-6 rounded-sharp bg-white/10 p-4">
                  <div className="flex items-center justify-between text-xs text-sky-soft">
                    <span>Progres Keseluruhan</span>
                    <span className="font-mono">
                      {completedCount} dari {totalLessonsCount} sesi
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full bg-lime transition-all duration-500"
                      style={{ width: `${overallProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={hasNoEnrollments ? "/kursus" : `/belajar/${nextLessonSlug}`}
                className="inline-flex items-center gap-2 rounded-sharp bg-lime px-5 py-3 text-sm font-bold text-ink shadow-tactile transition-transform hover:-translate-y-0.5"
              >
                {hasNoEnrollments ? "Jelajahi Katalog Kursus" : "Lanjutkan Pelajaran"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/kuis"
                className="inline-flex items-center gap-2 rounded-sharp border border-white/25 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Latihan Kuis Cepat
              </Link>
            </div>
          </div>

          {/* Daily Practice */}
          <div className="flex flex-col justify-between overflow-hidden rounded-editorial border border-ivory-border bg-white lg:col-span-5">
            <div className="flex items-center justify-between border-b border-ivory-border px-5 py-3.5">
              <div>
                <p className="font-mono text-[11px] text-ink-muted">
                  {DAILY_CHALLENGE.title.toUpperCase()}
                </p>
                <h2 className="font-display text-base font-bold text-ink">
                  {DAILY_CHALLENGE.word}
                </h2>
              </div>
              <span className="rounded-sharp bg-tangerine-soft px-2.5 py-1 font-mono text-xs font-semibold text-[#B8471C]">
                +{DAILY_CHALLENGE.xpReward} XP
              </span>
            </div>

            <div className="h-[220px] w-full bg-ivory/70">
              <HandScene
                pose={dailyPose}
                interactive={true}
                cameraPreset="front"
                handScale={0.95}
              />
            </div>

            <div className="border-t border-ivory-border p-5">
              <p className="text-xs leading-relaxed text-ink-secondary">
                {DAILY_CHALLENGE.description}
              </p>
              <button
                type="button"
                onClick={handleDailyChallenge}
                disabled={dailyChallengeDone || submittingDaily}
                className={cn(
                  "mt-4 inline-flex w-full items-center justify-center gap-2 rounded-sharp px-4 py-2.5 text-sm font-semibold transition-colors",
                  dailyChallengeDone
                    ? "bg-lime-soft text-[#4E6B0E] cursor-default"
                    : "bg-ink text-white hover:bg-cobalt disabled:opacity-60"
                )}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {dailyChallengeDone
                  ? "Tantangan Hari Ini Selesai"
                  : submittingDaily
                    ? "Menyimpan..."
                    : "Sudah Saya Praktikkan"}
              </button>
            </div>
          </div>
        </div>

        {/* Enrolled / Available Courses */}
        <section className="mt-14" aria-labelledby="kursus-saya-heading">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs text-ink-muted">
                JALUR & KURSUS TERSTRUKTUR
              </p>
              <h2
                id="kursus-saya-heading"
                className="mt-1 font-display text-2xl font-bold text-ink"
              >
                Kursus Pembelajaran BISINDO
              </h2>
            </div>
            <Link
              href="/kursus"
              className="text-sm font-semibold text-cobalt hover:underline"
            >
              Lihat Katalog Lengkap →
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {allCourses.map((course) => {
              const style = PATH_ACCENT_STYLES[course.accent];
              const lessons = course.modules.flatMap((m) => m.lessons);
              const done = lessons.filter((l) => completedIdsSet.has(l.id)).length;
              const pct = calculateCompletionPercent(done, lessons.length);
              const enrolled = enrolledCourseIds.has(course.id);

              return (
                <Link
                  key={course.id}
                  href={`/kursus/${course.slug}`}
                  className={cn(
                    "group flex flex-col justify-between rounded-editorial border border-ivory-border bg-white p-6 transition-all",
                    style.borderHover
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "rounded-sharp px-2.5 py-1 font-mono text-[11px] font-medium",
                          style.tag
                        )}
                      >
                        {course.difficulty}
                      </span>
                      <span className="font-mono text-xs text-ink-muted">
                        {enrolled ? "Terdaftar · " : ""}
                        {course.modules.length} modul · ~{course.estimated_minutes}{" "}
                        mnt
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-xl font-bold text-ink transition-colors group-hover:text-cobalt">
                      {course.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      {course.description}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-ivory-border pt-4">
                    <div className="flex items-center justify-between text-xs text-ink-secondary">
                      <span>
                        {done} dari {lessons.length} pelajaran selesai
                      </span>
                      <span className="font-mono font-semibold text-ink">
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ivory-deep">
                      <div
                        className={cn("h-full transition-all", style.bar)}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Bottom Split: Achievements + Recent Activity History */}
        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <section
            className="lg:col-span-7"
            aria-labelledby="pencapaian-heading"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-5 w-5 text-cobalt" aria-hidden="true" />
                <h2
                  id="pencapaian-heading"
                  className="font-display text-2xl font-bold text-ink"
                >
                  Pencapaian Belajar
                </h2>
              </div>
              <Link
                href="/leaderboard"
                className="text-xs font-semibold text-cobalt hover:underline"
              >
                Lihat Peringkat →
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {ACHIEVEMENTS.map((item) => {
                const unlocked = isPersisted
                  ? (snapshot?.unlockedAchievementCodes ?? []).includes(item.id)
                  : item.unlocked;
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "rounded-editorial border p-5",
                      unlocked
                        ? "border-ivory-border bg-white"
                        : "border-dashed border-ivory-border bg-ivory-deep/50 opacity-80"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-sharp",
                          unlocked
                            ? "bg-cobalt-soft text-cobalt"
                            : "bg-white text-ink-muted"
                        )}
                      >
                        {unlocked ? (
                          <Award className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <BookOpen className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {unlocked ? "Tercapai" : "Terkunci"}
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Activity History */}
          <section className="lg:col-span-5" aria-labelledby="riwayat-heading">
            <div className="flex items-center gap-2.5">
              <History className="h-5 w-5 text-cobalt" aria-hidden="true" />
              <h2
                id="riwayat-heading"
                className="font-display text-2xl font-bold text-ink"
              >
                Riwayat Aktivitas
              </h2>
            </div>

            <div className="mt-5 rounded-editorial border border-ivory-border bg-white p-5">
              {isPersisted && (snapshot?.recentActivity.length ?? 0) > 0 ? (
                <ul className="divide-y divide-ivory-border">
                  {snapshot!.recentActivity.map((act) => (
                    <li
                      key={act.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {act.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                          <Clock className="h-3 w-3" />
                          {new Date(act.created_at).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      {act.xp_delta > 0 && (
                        <span className="shrink-0 rounded-sharp bg-cobalt-soft px-2 py-0.5 font-mono text-xs font-semibold text-cobalt">
                          +{act.xp_delta} XP
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="py-8 text-center">
                  <p className="font-display text-sm font-bold text-ink">
                    Belum ada riwayat tersimpan
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Selesaikan satu pelajaran atau kuis untuk mulai mencatat
                    jejak belajarmu di sini.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      </Container>
    </div>
  );
}
