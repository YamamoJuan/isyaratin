"use client";

import { useState } from "react";
import { WhenReady } from "@/components/learning/WhenReady";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Message } from "@/components/ui/feedback";
import { HandImage, Stage } from "@/components/ui/Stage";
import { StepHeading } from "@/components/ui/StepHeading";
import { findLesson } from "@/lib/learning";
import type { QuizResult } from "@/lib/quiz/client";
import { QuizRunner, type Mistake } from "./QuizRunner";

const CLOSE = { href: "/kuis", label: "Tutup kuis" };

export function QuizPage({ scope }: { scope: string }) {
  const [outcome, setOutcome] = useState<{ result: QuizResult; mistakes: Mistake[] } | null>(null);

  return (
    <WhenReady>
      {({ courses, recordQuiz }) => {
        const lesson = findLesson(courses, (l) => l.slug === scope)?.lesson;
        if (scope !== "semua" && !lesson?.quiz_questions.length) {
          return (
            <Message title="Kuis tidak ditemukan">
              <ButtonLink href="/kuis">Lihat semua kuis</ButtonLink>
            </Message>
          );
        }
        if (outcome) return <Result {...outcome} onRepeat={() => setOutcome(null)} />;
        return (
          <QuizRunner
            lessonId={lesson?.id ?? null}
            close={CLOSE}
            onFinish={(result, mistakes) => {
              setOutcome({ result, mistakes });
              void recordQuiz(lesson?.id ?? "all", { correct: result.correct_count, total: result.total_questions });
            }}
          />
        );
      }}
    </WhenReady>
  );
}

function Result({ result, mistakes, onRepeat }: { result: QuizResult; mistakes: Mistake[]; onRepeat: () => void }) {
  const xp = result.reward?.xp_awarded ?? 0;
  return (
    <main className="mx-auto max-w-xl px-5 py-12">
      <StepHeading className="text-display">
        {result.correct_count} dari {result.total_questions} benar
      </StepHeading>
      {xp > 0 && <p className="mt-2 font-semibold text-good">+{xp} XP</p>}
      {mistakes.length === 0 && <p className="mt-2 text-ink-soft">Kamu mengingat semuanya.</p>}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/kuis" className="sm:min-w-40">
          Selesai
        </ButtonLink>
        <Button variant="secondary" onClick={onRepeat}>
          Ulangi kuis
        </Button>
      </div>

      {mistakes.length > 0 && (
        <section className="mt-12">
          <h2 className="text-heading">Lihat lagi</h2>
          <ul className="mt-4 divide-y divide-line">
            {mistakes.map(({ question, chosenId, verdict }) => {
              const option = (id: string) => question.options.find((o) => o.id === id)!;
              return (
                <li key={question.id} className="py-5">
                  <h3 className="font-bold">{question.target_word}</h3>
                  <div className="mt-3 grid grid-cols-2 gap-4">
                    {[
                      { id: verdict.correct_option_id, label: "Jawaban benar", look: "text-good" },
                      { id: chosenId, label: "Pilihanmu", look: "text-bad" },
                    ].map(({ id, label, look }) => (
                      <figure key={label}>
                        <Stage className="aspect-square">
                          <HandImage poseId={option(id).pose_id} alt={option(id).description} />
                        </Stage>
                        <figcaption className={`mt-2 text-sm font-semibold ${look}`}>{label}</figcaption>
                      </figure>
                    ))}
                  </div>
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
