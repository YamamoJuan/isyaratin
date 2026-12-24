"use client";

import { useEffect, useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { FocusShell } from "@/components/layout/FocusShell";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Message, Notice, Unverified } from "@/components/ui/feedback";
import { HandImage, Stage } from "@/components/ui/Stage";
import { StepHeading } from "@/components/ui/StepHeading";
import { startQuiz, type QuizQuestion, type QuizResult, type QuizSession, type Verdict } from "@/lib/quiz/client";
import { cn } from "@/lib/utils";

export interface Mistake {
  question: QuizQuestion;
  chosenId: string;
  verdict: Verdict;
}

interface Props {
  /** Null asks about everything. */
  lessonId: string | null;
  close: { href: string; label: string };
  /** Where the progress bar starts, when the quiz ends a lesson. */
  progressFrom?: number;
  onFinish: (result: QuizResult, mistakes: Mistake[]) => void;
}

export function QuizRunner({ lessonId, close, progressFrom = 0, onFinish }: Props) {
  const [session, setSession] = useState<QuizSession | null>(null);
  const [startFailed, setStartFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [index, setIndex] = useState(0);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    // Delayed because development mode runs effects twice, and a second start would cancel the first.
    const timer = setTimeout(() => {
      startQuiz(lessonId).then(
        (started) => active && setSession(started),
        (error) => {
          console.error("Quiz could not start:", error);
          if (active) setStartFailed(true);
        }
      );
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [lessonId, tries]);

  if (startFailed) {
    return (
      <Message title="Kuis belum bisa dimuat" text="Periksa koneksi internetmu.">
        <Button
          onClick={() => {
            setStartFailed(false);
            setTries(tries + 1);
          }}
        >
          Coba lagi
        </Button>
        <ButtonLink href={close.href} variant="secondary">
          Kembali
        </ButtonLink>
      </Message>
    );
  }
  if (!session) {
    return (
      <p role="status" className="px-5 py-32 text-center text-ink-soft">
        Memuat…
      </p>
    );
  }

  const { questions } = session;
  const question = questions[index];
  const last = index === questions.length - 1;
  const done = (index + (verdict ? 1 : 0)) / questions.length;

  const act = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!chosenId || busy) return;
    setFailed(false);
    if (verdict && !last) {
      setIndex(index + 1);
      setChosenId(null);
      setVerdict(null);
      return;
    }
    setBusy(true);
    try {
      if (verdict) {
        onFinish(await session.finish(), mistakes);
        return; // stays busy until the parent shows the result
      }
      const answer = await session.answer(question.id, chosenId);
      setVerdict(answer);
      if (!answer.is_correct) setMistakes([...mistakes, { question, chosenId, verdict: answer }]);
    } catch (error) {
      console.error("Quiz answer could not be sent:", error);
      setFailed(true);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={act}>
      <FocusShell
        close={close}
        progress={progressFrom + (100 - progressFrom) * done}
        tone={verdict ? (verdict.is_correct ? "good" : "bad") : undefined}
        action={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div role="status">
              {verdict && (
                <>
                  <p
                    className={cn(
                      "flex items-center gap-2 text-heading",
                      verdict.is_correct ? "text-good" : "text-bad"
                    )}
                  >
                    {verdict.is_correct ? (
                      <CircleCheck className="h-6 w-6" aria-hidden="true" />
                    ) : (
                      <CircleX className="h-6 w-6" aria-hidden="true" />
                    )}
                    {verdict.is_correct ? "Benar" : "Belum tepat"}
                  </p>
                  <p className="mt-1 text-sm">{verdict.explanation}</p>
                </>
              )}
              {failed && (
                <Notice tone="bad">Belum terkirim. Periksa koneksimu, lalu tekan tombolnya lagi.</Notice>
              )}
            </div>
            <Button type="submit" disabled={!chosenId} busy={busy} className="w-full shrink-0 sm:w-auto sm:min-w-44">
              {!verdict ? "Periksa" : last ? "Lihat hasil" : "Lanjut"}
            </Button>
          </div>
        }
      >
        <fieldset disabled={busy || verdict !== null} className="mx-auto max-w-lg">
          <legend className="contents">
            <StepHeading key={question.id} className="text-title">
              {question.prompt}
            </StepHeading>
          </legend>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4">
            {question.options.map((option) => {
              const right = verdict?.correct_option_id === option.id;
              const wrong = verdict !== null && !right && option.id === chosenId;
              return (
                <label
                  key={option.id}
                  className={cn(
                    "relative block cursor-pointer rounded-3xl transition-opacity has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-primary",
                    verdict && "cursor-default",
                    verdict && !right && !wrong && "opacity-40"
                  )}
                >
                  <input
                    type="radio"
                    name="option"
                    className="peer sr-only"
                    checked={option.id === chosenId}
                    onChange={() => setChosenId(option.id)}
                  />
                  <Stage
                    className={cn(
                      "aspect-square border-4 border-stage peer-checked:border-primary",
                      right && "border-good peer-checked:border-good",
                      wrong && "peer-checked:border-bad"
                    )}
                  >
                    <HandImage poseId={option.pose_id} alt={option.description} />
                  </Stage>
                  {(right || wrong) && (
                    <span
                      className={cn(
                        "absolute right-3 top-3 rounded-full bg-paper p-0.5",
                        right ? "text-good" : "text-bad"
                      )}
                    >
                      {right ? (
                        <CircleCheck className="h-7 w-7" role="img" aria-label="Jawaban benar" />
                      ) : (
                        <CircleX className="h-7 w-7" role="img" aria-label="Pilihanmu" />
                      )}
                    </span>
                  )}
                </label>
              );
            })}
          </div>
          <Unverified className="mt-4 text-center" />
        </fieldset>
      </FocusShell>
    </form>
  );
}
