"use client";

import Link from "next/link";
import { CalendarCheck, Camera, ChevronRight, CircleCheck, Layers, Lock, Shuffle } from "lucide-react";
import { WhenReady } from "@/components/learning/WhenReady";
import { Card } from "@/components/ui/feedback";
import { cardsToReview, lessonsOf, lockedBy, type QuizScore } from "@/lib/learning";
import { cn } from "@/lib/utils";

const lastScore = (score?: QuizScore) => score && `Terakhir ${score.correct} dari ${score.total} benar`;

export function QuizList() {
  return (
    <WhenReady>
      {({ courses, progress }) => {
        const cards = cardsToReview(courses, progress).length;
        const activities = [
          { href: "/kuis/harian", icon: CalendarCheck, look: "bg-tangerine", title: "Tantangan harian", text: progress.stats?.challenge_done ? "Sudah lulus hari ini" : "5 soal, berganti setiap hari" },
          { href: "/kuis/semua", icon: Shuffle, look: "bg-lime", title: "Kuis campuran", text: lastScore(progress.quizScores.mixed) ?? "10 soal dari semua materi" },
          { href: "/kartu", icon: Layers, look: "bg-lavender", title: "Ulas kartu", text: cards ? `${cards} kartu dari pelajaranmu` : "Terbuka setelah pelajaran pertama" },
          { href: "/praktik", icon: Camera, look: "bg-accent-soft", title: "Coba kamera", text: "Eksperimental, tidak dinilai" },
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

            <h2 className="mt-12 text-heading">Per pelajaran</h2>
            <div className="mt-4 grid items-start gap-6 md:grid-cols-2">
              {courses
                .filter((course) => lessonsOf(course).some((l) => l.quiz_questions.length > 0))
                .map((course) => (
                  <Card key={course.id}>
                    <h3 className="font-bold">{course.title}</h3>
                    <ul className="mt-2 divide-y divide-line">
                      {lessonsOf(course)
                        .filter((lesson) => lesson.quiz_questions.length > 0)
                        .map((lesson) => {
                          const locked = lockedBy(course, lesson, progress.completedLessonIds) !== null;
                          const Icon = locked ? Lock : progress.passedQuizIds.includes(lesson.id) ? CircleCheck : ChevronRight;
                          const row = (
                            <>
                              <span className="flex-1">
                                <span className="block font-semibold">{lesson.title}</span>
                                <span className="text-sm text-ink-soft">
                                  {locked
                                    ? "Terkunci"
                                    : lastScore(progress.quizScores[lesson.id]) ?? `${lesson.quiz_questions.length} soal`}
                                </span>
                              </span>
                              <Icon
                                className={cn("h-6 w-6 shrink-0 text-ink-soft", Icon === CircleCheck && "text-good")}
                                aria-hidden="true"
                              />
                            </>
                          );
                          return (
                            <li key={lesson.id}>
                              {locked ? (
                                <div className="flex items-center gap-4 py-3 opacity-60">{row}</div>
                              ) : (
                                <Link
                                  href={`/kuis/${lesson.slug}`}
                                  className="-mx-3 flex items-center gap-4 rounded-xl px-3 py-3 transition-colors hover:bg-mist"
                                >
                                  {row}
                                </Link>
                              )}
                            </li>
                          );
                        })}
                    </ul>
                  </Card>
                ))}
            </div>
          </div>
        );
      }}
    </WhenReady>
  );
}
