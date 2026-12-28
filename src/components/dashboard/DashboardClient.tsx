"use client";

import Link from "next/link";
import { Award, CalendarCheck, ChevronRight, CircleCheck, Flame, Layers, Star, Target } from "lucide-react";
import { DemoStats } from "@/components/dashboard/DemoStats";
import { RecentLessons } from "@/components/dashboard/RecentLessons";
import { WeekChart } from "@/components/dashboard/WeekChart";
import { LearningPath } from "@/components/learning/LearningPath";
import { WhenReady } from "@/components/learning/WhenReady";
import { useAchievements } from "@/components/profile/useAchievements";
import { ButtonLink } from "@/components/ui/Button";
import { Card, Notice, ProgressBar } from "@/components/ui/feedback";
import { LessonPicture } from "@/components/ui/SignMedia";
import { HandImage, Stage } from "@/components/ui/Stage";
import { useAuth } from "@/lib/context/AuthContext";
import { getLevelInfo } from "@/lib/gamification";
import { cardsToReview, courseProgress, courseStatus, lessonsOf, nextUp, type Progress } from "@/lib/learning";
import { cn } from "@/lib/utils";
import type { LmsCourse, UserProfile } from "@/types/lms";

const GOAL_UNITS = { xp: "XP", lessons: "pelajaran", questions: "soal" };

export function DashboardClient() {
  const { profile } = useAuth();
  return (
    <WhenReady>
      {({ courses, progress, isDemo }) => (
        <div className="mx-auto max-w-5xl space-y-6 px-5 py-6 sm:py-10">
          <h1 className="text-title">{profile ? `Halo, ${profile.full_name.split(" ")[0]}` : "Halo"}</h1>
          <Today courses={courses} progress={progress} isDemo={isDemo}>
            {isDemo ? (
              <>
                <DemoStats progress={progress} />
                <Notice>
                  <strong>Mode demo.</strong> Progres pelajaran hanya tersimpan di browser ini. XP, runtun, target
                  harian, dan pencapaian membutuhkan akun.
                </Notice>
              </>
            ) : (
              <Status progress={progress} profile={profile} />
            )}
          </Today>
        </div>
      )}
    </WhenReady>
  );
}

/** Level, streak and daily goal, all counted by the database. */
function Status({ progress, profile }: { progress: Progress; profile: UserProfile | null }) {
  const { level, name, progressPercent, xpToNext } = getLevelInfo(progress.xp);
  const kind = profile?.daily_goal_kind ?? "xp";
  const target = profile?.daily_goal_target ?? 50;
  const reached = progress.stats?.today[kind] ?? 0;
  const tile = "rounded-3xl p-4 sm:p-5 animate-rise";
  return (
    <section aria-label="Perkembanganmu" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      <div className={`${tile} bg-lime`}>
        <p className="flex items-center gap-2 font-semibold">
          <Star className="h-5 w-5" aria-hidden="true" />
          Level {level}, {name}
        </p>
        <p className="mt-2 text-title tabular-nums">{progress.xp} XP</p>
        <ProgressBar value={progressPercent} label={`Kemajuan level ${level}`} className="mt-2 bg-card" />
        <p className="mt-2 text-sm">{xpToNext > 0 ? `${xpToNext} XP lagi ke level ${level + 1}` : "Level tertinggi"}</p>
      </div>
      <div className={`${tile} bg-tangerine`}>
        <p className="flex items-center gap-2 font-semibold">
          <Flame className="h-5 w-5" aria-hidden="true" />
          Runtun
        </p>
        <p className="mt-2 text-title tabular-nums">{progress.streak} hari</p>
        {progress.stats && (
          <span aria-hidden="true" className="mt-2 flex gap-1.5">
            {progress.stats.week.map(({ day, xp }) => (
              <span key={day} className={cn("h-3 flex-1 rounded-full", xp > 0 ? "bg-ink" : "bg-tangerine-soft")} />
            ))}
          </span>
        )}
        <p className="mt-2 text-sm">
          {progress.streak === 0
            ? "Selesaikan satu kegiatan untuk memulai."
            : progress.stats?.today.questions || progress.stats?.today.lessons
              ? "Hari ini sudah aman."
              : "Belajar hari ini supaya tidak putus."}
        </p>
        <p className="mt-1 text-sm">Terpanjang {progress.longestStreak} hari</p>
      </div>
      <div className={`${tile} col-span-2 bg-lavender sm:col-span-1`}>
        <p className="flex items-center gap-2 font-semibold">
          <Target className="h-5 w-5" aria-hidden="true" />
          Target hari ini
        </p>
        <p className="mt-2 text-title tabular-nums">
          {reached} / {target} {GOAL_UNITS[kind]}
        </p>
        <ProgressBar
          value={Math.min(100, Math.round((reached / target) * 100))}
          label="Target hari ini"
          className="mt-2 bg-card"
        />
        <p className="mt-2 text-sm">
          {reached >= target ? (
            "Target tercapai."
          ) : (
            <Link href="/profil" className="font-semibold underline">
              Ubah target
            </Link>
          )}
        </p>
      </div>
    </section>
  );
}

interface TodayProps {
  courses: LmsCourse[];
  progress: Progress;
  isDemo: boolean;
  /** The numbers, right below what to do next. */
  children: React.ReactNode;
}

function Today({ courses, progress, isDemo, children }: TodayProps) {
  const next = nextUp(courses, progress);
  // A course whose lessons are done but not its final quiz comes before starting another one.
  const unfinished = courses.find((course) => {
    const { lessonsDone, finalQuizPassed } = courseStatus(course, progress);
    return lessonsDone && !finalQuizPassed;
  });
  const course = unfinished ?? next?.course ?? courses.find((c) => lessonsOf(c).length > 0);
  if (!course) return <p>Belum ada kursus yang bisa dipelajari.</p>;

  const { done, total, percent } = courseProgress(course, progress.completedLessonIds);
  const lesson = unfinished ? null : next?.lesson;
  const main = unfinished
    ? {
        title: "Kuis akhir",
        text: "Semua pelajaran selesai. Buktikan ingatanmu.",
        href: `/kuis/akhir-${course.slug}`,
        label: "Mulai kuis akhir",
      }
    : lesson
      ? {
          title: lesson.title,
          text: lesson.subtitle,
          href: `/belajar/${lesson.slug}`,
          label: progress.lastLessonId === lesson.id ? "Lanjutkan" : "Mulai",
        }
      : {
          title: "Semua pelajaran selesai",
          text: "Tinggal ujian praktik. Sambil menunggu, jaga ingatanmu.",
          href: "/kuis/semua",
          label: "Kuis campuran",
        };
  const cards = cardsToReview(courses, progress).filter((c) => !progress.understoodCardIds.includes(c.id)).length;
  const challengeDone = progress.stats?.challenge_done;

  return (
    <>
      <section className="overflow-hidden rounded-3xl bg-primary text-white shadow-card sm:grid sm:grid-cols-[1fr_20rem] animate-rise">
        <div className="p-6 sm:p-8">
          <p>{course.title}</p>
          <h2 className="mt-1 text-display">{main.title}</h2>
          <p className="mt-2">{main.text}</p>
          <ButtonLink
            href={main.href}
            variant="secondary"
            className="mt-6 w-full border-transparent bg-stage hover:bg-white sm:w-auto sm:px-10"
          >
            {main.label}
          </ButtonLink>
          <ProgressBar
            value={percent}
            label={`Progres ${course.title}`}
            className="mt-6 bg-primary-dark [&>div]:bg-lime"
          />
          <p className="mt-2 text-sm">
            {done} dari {total} pelajaran selesai
          </p>
        </div>
        <Stage className="h-44 rounded-none sm:h-auto">
          {lesson ? (
            <LessonPicture key={lesson.id} lesson={lesson} priority className="sm:absolute sm:inset-0" />
          ) : (
            <HandImage poseId="baik" alt="" priority className="sm:absolute sm:inset-0" />
          )}
        </Stage>
      </section>
      {children}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          <Card>
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-heading">Peta belajar</h2>
              <Link
                href={`/kursus/${course.slug}`}
                className="inline-flex min-h-11 items-center font-semibold text-primary hover:text-primary-dark"
              >
                Lihat semua
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
            <LearningPath course={course} progress={progress} preview />
          </Card>
          <RecentLessons courses={courses} progress={progress} isDemo={isDemo} />
        </div>

        <div className="space-y-6">
          <Card className="bg-tangerine-soft">
            <h2 className="flex items-center gap-2 text-heading">
              {challengeDone ? (
                <CircleCheck className="h-6 w-6 text-good" aria-hidden="true" />
              ) : (
                <CalendarCheck className="h-6 w-6" aria-hidden="true" />
              )}
              Tantangan harian
            </h2>
            <p className="mt-1 text-sm">
              {challengeDone
                ? "Lulus. Soal baru datang besok."
                : `5 soal${progress.stats ? ", dengan bonus XP kalau lulus" : ""}.`}
            </p>
            {!challengeDone && (
              <ButtonLink href="/kuis/harian" variant="secondary" className="mt-4 w-full">
                Ambil tantangan
              </ButtonLink>
            )}
          </Card>

          {cards > 0 && (
            <Card className="bg-lavender-soft">
              <h2 className="flex items-center gap-2 text-heading">
                <Layers className="h-6 w-6" aria-hidden="true" />
                {cards} kartu untuk diulas
              </h2>
              <ButtonLink href="/kartu" variant="secondary" className="mt-4 w-full">
                Ulas kartu
              </ButtonLink>
            </Card>
          )}

          {progress.stats && (
            <Card>
              <h2 className="mb-3 text-heading">XP 7 hari terakhir</h2>
              <WeekChart week={progress.stats.week} />
              {progress.stats.answered > 0 && (
                <p className="mt-4 text-sm">
                  {Math.round((progress.stats.correct / progress.stats.answered) * 100)}% dari {progress.stats.answered}{" "}
                  jawaban kuismu benar.
                </p>
              )}
            </Card>
          )}
          {progress.stats && <LatestAchievements codes={progress.achievementCodes} />}
        </div>
      </div>
    </>
  );
}

function LatestAchievements({ codes }: { codes: string[] }) {
  const { list } = useAchievements();
  const earned = Array.isArray(list) ? list.filter((a) => codes.includes(a.code)) : [];
  return (
    <Card>
      <h2 className="text-heading">
        Pencapaian
        {Array.isArray(list) && (
          <span className="text-ink-soft">
            {" "}
            {earned.length}/{list.length}
          </span>
        )}
      </h2>
      {codes.length === 0 ? (
        <p className="mt-2 text-sm text-ink-soft">Selesaikan pelajaran pertamamu untuk membuka yang pertama.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {earned.slice(-3).map((item) => (
            <li key={item.code} className="flex items-center gap-3 rounded-xl bg-lavender-soft px-3 py-2 font-semibold">
              <Award className="h-6 w-6 shrink-0" aria-hidden="true" />
              {item.title}
            </li>
          ))}
        </ul>
      )}
      <Link href="/profil" className="mt-3 inline-flex min-h-11 items-center font-semibold text-primary">
        Lihat semua
      </Link>
    </Card>
  );
}
