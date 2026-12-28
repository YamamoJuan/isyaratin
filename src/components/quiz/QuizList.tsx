"use client";

import Link from "next/link";
import { CalendarCheck, Camera, ChevronDown, ChevronRight, CircleCheck, Layers, Lock, Shuffle } from "lucide-react";
import { WhenReady } from "@/components/learning/WhenReady";
import { Card } from "@/components/ui/feedback";
import { cardsToReview, courseStatus, lessonsOf, lockedBy, nextUp, type Progress, type QuizScore } from "@/lib/learning";
import type { LmsCourse } from "@/types/lms";
import { cn } from "@/lib/utils";

const lastScore = (score?: QuizScore) => score && `Terakhir ${score.correct} dari ${score.total} benar`;

interface QuizPackage {
  title: string;
  href: string;
  /** What has to be done first, or null when the quiz is open. */
  lock: string | null;
  tried: boolean;
  passed: boolean;
  /** The latest result, or how many questions wait. */
  note: string;
}

/** The quizzes of a course: one per lesson, then the final quiz. */
function packagesOf(course: LmsCourse, progress: Progress): QuizPackage[] {
  const lessons = lessonsOf(course).filter((lesson) => lesson.quiz_questions.length > 0);
  if (lessons.length === 0) return [];
  const { lessonsDone, finalQuizPassed } = courseStatus(course, progress);
  return [
    ...lessons.map((lesson) => {
      const blocker = lockedBy(course, lesson, progress.completedLessonIds);
      return {
        title: lesson.title,
        href: `/kuis/${lesson.slug}`,
        lock: blocker && `Selesaikan “${blocker.title}” dulu`,
        tried: Boolean(progress.quizScores[lesson.id]),
        passed: progress.passedQuizIds.includes(lesson.id),
        note: lastScore(progress.quizScores[lesson.id]) ?? `${lesson.quiz_questions.length} soal`,
      };
    }),
    {
      title: "Kuis akhir",
      href: `/kuis/akhir-${course.slug}`,
      lock: lessonsDone ? null : "Selesaikan semua pelajaran dulu",
      tried: Boolean(progress.quizScores[course.id]),
      passed: finalQuizPassed,
      note: lastScore(progress.quizScores[course.id]) ?? "Campuran semua materi kursus",
    },
  ];
}

function PackageRow({ title, href, lock, passed, note }: QuizPackage) {
  const Icon = lock ? Lock : passed ? CircleCheck : ChevronRight;
  const look = "flex min-h-16 items-center gap-4 rounded-2xl px-4 py-3";
  const row = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm">{lock ? `Terkunci. ${lock}.` : passed ? `Lulus. ${note}` : note}</span>
      </span>
      <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
    </>
  );
  if (lock) return <div className={cn(look, "bg-mist text-ink-soft")}>{row}</div>;
  return (
    <Link
      href={href}
      className={cn(
        look,
        "border transition-colors hover:border-primary",
        passed ? "border-good-soft bg-good-soft text-good" : "border-line"
      )}
    >
      {row}
    </Link>
  );
}

export function QuizList() {
  return (
    <WhenReady>
      {({ courses, progress }) => {
        const current = nextUp(courses, progress)?.course;
        const cards = cardsToReview(courses, progress).length;
        const activities = [
          { href: "/kuis/harian", icon: CalendarCheck, look: "bg-tangerine", title: "Tantangan harian", text: progress.stats?.challenge_done ? "Sudah lulus hari ini" : "5 soal, berganti setiap hari" },
          { href: "/kuis/semua", icon: Shuffle, look: "bg-lime", title: "Kuis campuran", text: lastScore(progress.quizScores.mixed) ?? "10 soal dari semua materi" },
          { href: "/kartu", icon: Layers, look: "bg-lavender", title: "Ulas kartu", text: cards ? `${cards} kartu dari pelajaranmu` : "Terbuka setelah pelajaran pertama" },
          { href: "/praktik", icon: Camera, look: "bg-accent-soft", title: "Coba kamera", text: "Angka 1 sampai 5, tidak dinilai" },
        ];
        return (
          <div className="mx-auto max-w-5xl px-5 py-6 sm:py-12">
            <h1 className="text-title">Latihan</h1>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {activities.map(({ href, icon: Icon, look, title, text }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className={cn("flex h-full items-center gap-4 rounded-3xl p-5 transition-transform hover:-translate-y-0.5", look)}
                  >
                    <Icon className="h-8 w-8 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="block text-heading">{title}</span>
                      <span className="text-sm">{text}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <h2 className="mt-12 text-heading">Paket kuis</h2>
            <div className="mt-4 grid items-start gap-6 md:grid-cols-2">
              {courses
                .map((course) => ({ course, packages: packagesOf(course, progress) }))
                .filter(({ packages }) => packages.length > 0)
                .map(({ course, packages }) => (
                  <Card key={course.id}>
                    <details
                      open={course === current || (packages.some((p) => p.tried) && !packages.every((p) => p.passed))}
                      className="group"
                    >
                      <summary className="-m-2 flex cursor-pointer list-none items-center gap-4 rounded-2xl p-2 hover:bg-mist [&::-webkit-details-marker]:hidden">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-heading">{course.title}</h3>
                          <span className="text-sm text-ink-soft">
                            {packages.filter((p) => p.passed).length} dari {packages.length} kuis lulus
                          </span>
                        </div>
                        <ChevronDown className="h-6 w-6 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                      </summary>
                      <ul className="mt-4 space-y-2">
                        {packages.map((item) => (
                          <li key={item.href}>
                            <PackageRow {...item} />
                          </li>
                        ))}
                      </ul>
                    </details>
                  </Card>
                ))}
            </div>
          </div>
        );
      }}
    </WhenReady>
  );
}
