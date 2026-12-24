"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { WhenReady } from "@/components/learning/WhenReady";
import { ButtonLink } from "@/components/ui/Button";
import { lessonsOf, type QuizScore } from "@/lib/learning";

const lastScore = (score?: QuizScore) => score && `Terakhir ${score.correct} dari ${score.total} benar`;

export function QuizList() {
  return (
    <WhenReady>
      {({ courses, progress }) => (
        <div className="mx-auto max-w-xl px-5 py-6 sm:py-12">
          <h1 className="text-title">Kuis</h1>
          <p className="mt-2 text-ink-soft">{lastScore(progress.quizScores.all) ?? "Uji ingatanmu tentang semua bentuk."}</p>
          <ButtonLink href="/kuis/semua" className="mt-5 w-full sm:w-auto sm:px-10">
            Mulai kuis campuran
          </ButtonLink>

          <h2 className="mt-12 text-heading">Per pelajaran</h2>
          <ul className="mt-2 divide-y divide-line">
            {courses
              .flatMap(lessonsOf)
              .filter((lesson) => lesson.quiz_questions.length > 0)
              .map((lesson) => (
                <li key={lesson.id}>
                  <Link
                    href={`/kuis/${lesson.slug}`}
                    className="-mx-3 flex items-center gap-4 rounded-xl px-3 py-3 transition-colors hover:bg-mist"
                  >
                    <span className="flex-1">
                      <span className="block font-semibold">{lesson.title}</span>
                      <span className="text-sm text-ink-soft">
                        {lastScore(progress.quizScores[lesson.id]) ?? `${lesson.quiz_questions.length} soal`}
                      </span>
                    </span>
                    <ChevronRight className="h-6 w-6 text-ink-soft" aria-hidden="true" />
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      )}
    </WhenReady>
  );
}
