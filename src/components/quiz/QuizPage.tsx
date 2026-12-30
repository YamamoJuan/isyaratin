"use client";

import { useState } from "react";
import { WhenReady } from "@/components/learning/WhenReady";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Confetti, Rewards } from "@/components/ui/Celebration";
import { Message, Notice } from "@/components/ui/feedback";
import { SignMedia } from "@/components/ui/SignMedia";
import { StepHeading } from "@/components/ui/StepHeading";
import { courseStatus, findLesson, lessonsOf, lockedBy, PASS_SCORE } from "@/lib/learning";
import type { Learning } from "@/lib/context/LearningContext";
import type { QuizAnswer, QuizQuestion, QuizResult, QuizScope } from "@/lib/quiz/client";
import { QuizRunner, type Mistake } from "./QuizRunner";
import { ScoreSummary } from "./ScoreSummary";

/** The final quiz of a course has the address /kuis/akhir-<course>. */
const FINAL = "akhir-";

type Found = { scope: QuizScope; close: { href: string; label: string } } | { title: string; text?: string; href: string };

/** The quiz behind an address, or why it cannot be taken. */
function findQuiz(address: string, { courses, progress }: Learning): Found {
  const close = { href: "/kuis", label: "Tutup kuis" };
  if (address === "semua") return { scope: { kind: "mixed" }, close };
  if (address === "harian") return { scope: { kind: "daily" }, close: { ...close, href: "/dashboard" } };

  const course = courses.find((c) => address === FINAL + c.slug && lessonsOf(c).length > 0);
  if (course) {
    const href = `/kursus/${course.slug}`;
    if (!courseStatus(course, progress).lessonsDone) {
      return { title: "Kuis akhir masih terkunci", text: "Selesaikan semua pelajaran kursus ini dulu.", href };
    }
    return {
      scope: { kind: "course", id: course.id, lessonIds: lessonsOf(course).map((l) => l.id) },
      close: { ...close, href },
    };
  }

  const found = findLesson(courses, (l) => l.slug === address && !l.is_coming_soon);
  if (!found?.lesson.quiz_questions.length) return { title: "Kuis tidak ditemukan", href: "/kuis" };
  const lock = lockedBy(found.course, found.lesson, progress.completedLessonIds);
  if (lock) return { title: "Kuis ini masih terkunci", text: `Selesaikan “${lock.title}” dulu.`, href: `/kursus/${found.course.slug}` };
  return { scope: { kind: "lesson", id: found.lesson.id }, close };
}

export function QuizPage({ address }: { address: string }) {
  return (
    <WhenReady>
      {(learning) => {
        const found = findQuiz(address, learning);
        if (!("scope" in found)) {
          return (
            <Message title={found.title} text={found.text}>
              <ButtonLink href={found.href}>Kembali</ButtonLink>
            </Message>
          );
        }
        return <Quiz {...found} recordQuiz={learning.recordQuiz} />;
      }}
    </WhenReady>
  );
}

function Quiz({
  scope: found,
  close,
  recordQuiz,
}: {
  scope: QuizScope;
  close: { href: string; label: string };
  recordQuiz: Learning["recordQuiz"];
}) {
  const [scope] = useState(found);
  const [outcome, setOutcome] = useState<{ result: QuizResult; mistakes: Mistake[]; results: boolean[] } | null>(null);
  if (outcome) return <Result {...outcome} close={close} onRepeat={() => setOutcome(null)} />;
  return (
    <QuizRunner
      scope={scope}
      close={close}
      onFinish={(result, mistakes, results) => {
        setOutcome({ result, mistakes, results });
        const key = scope.kind === "lesson" || scope.kind === "course" ? scope.id : scope.kind;
        void recordQuiz(key, { correct: result.correct_count, total: result.total_questions });
      }}
    />
  );
}

/** An answer in words. Pictures without a label are described by their fingers. */
function answerText(question: QuizQuestion, answer: QuizAnswer): string {
  const name = (id: string) => {
    const option = question.options.find((o) => o.id === id);
    return option ? option.label ?? option.description : id;
  };
  if (typeof answer === "string") return name(answer);
  if (Array.isArray(answer)) return answer.map(name).join(" → ");
  return Object.entries(answer)
    .map(([id, label]) => `${name(id)} = ${label}`)
    .join("; ");
}

interface ResultProps {
  result: QuizResult;
  mistakes: Mistake[];
  results: boolean[];
  close: { href: string };
  onRepeat: () => void;
}

function Result({ result, mistakes, results, close, onRepeat }: ResultProps) {
  const passed = result.correct_count * 100 >= PASS_SCORE * result.total_questions;
  return (
    <main className="mx-auto max-w-xl px-5 py-12">
      {passed && <Confetti />}
      <StepHeading className="text-display">
        {result.correct_count} dari {result.total_questions} benar
      </StepHeading>
      <p className="mt-2 text-lg">
        {mistakes.length === 0 ? "Sempurna, kamu mengingat semuanya." : passed ? "Kamu lulus kuis ini." : "Belum lulus."}
      </p>
      <ScoreSummary result={result} results={results} />
      {!passed && <Notice className="mt-4">Nilai {PASS_SCORE}% dibutuhkan untuk lulus. Lihat lagi jawabannya, lalu ulangi.</Notice>}
      {result.reward && <Rewards rewards={[result.reward]} />}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href={close.href} variant={passed ? "primary" : "secondary"} className="sm:min-w-40">
          Selesai
        </ButtonLink>
        <Button variant={passed ? "secondary" : "primary"} onClick={onRepeat} className={passed ? undefined : "order-first"}>
          Ulangi kuis
        </Button>
      </div>

      {mistakes.length > 0 && (
        <section className="mt-12">
          <h2 className="text-heading">Lihat lagi {mistakes.length} soal</h2>
          <ul className="mt-4 divide-y divide-line">
            {mistakes.map(({ question, answer, verdict }) => {
              const pictures = question.kind === "sign_choice";
              return (
                <li key={question.id} className="py-5">
                  <h3 className="font-bold">{question.prompt}</h3>
                  {(question.pose_id || question.video_url) && (
                    <SignMedia poseId={question.pose_id} videoUrl={question.video_url} className="mt-3 h-40" />
                  )}
                  <dl className="mt-3 grid grid-cols-2 gap-4">
                    {[
                      { value: verdict.correct_answer, label: "Jawaban benar", look: "text-good" },
                      { value: answer, label: "Pilihanmu", look: "text-bad" },
                    ].map(({ value, label, look }) => {
                      const option = pictures ? question.options.find((o) => o.id === value) : undefined;
                      return (
                        <div key={label}>
                          <dt className={`text-sm font-semibold ${look}`}>{label}</dt>
                          <dd className="mt-1">
                            {option ? (
                              <SignMedia
                                poseId={option.pose_id}
                                videoUrl={option.video_url}
                                alt={option.description}
                                className="aspect-square"
                              />
                            ) : (
                              answerText(question, value)
                            )}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                  <p className="mt-3 text-sm text-ink-soft">{verdict.explanation}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
