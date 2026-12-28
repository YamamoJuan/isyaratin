"use client";

import { useEffect, useState } from "react";
import { CircleCheck, CircleX, Flame } from "lucide-react";
import { FocusShell } from "@/components/layout/FocusShell";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Message, Notice, Skeleton, Unverified } from "@/components/ui/feedback";
import { SignMedia } from "@/components/ui/SignMedia";
import { StepHeading } from "@/components/ui/StepHeading";
import {
  startQuiz,
  type QuizAnswer,
  type QuizQuestion,
  type QuizResult,
  type QuizScope,
  type QuizSession,
  type Verdict,
} from "@/lib/quiz/client";
import { isComplete, QuestionInput } from "./QuestionInput";
import { currentRun } from "./score";
import { cn } from "@/lib/utils";

export interface Mistake {
  question: QuizQuestion;
  answer: QuizAnswer;
  verdict: Verdict;
}

interface Props {
  /** Must stay the same object while the quiz runs: a new one starts a new quiz. */
  scope: QuizScope;
  close: { href: string; label: string };
  /** Where the progress bar starts, when the quiz ends a lesson. */
  progressFrom?: number;
  /** Where the learner is in the lesson around this quiz. */
  above?: React.ReactNode;
  /** The last list says for each question, in order, whether it was right. */
  onFinish: (result: QuizResult, mistakes: Mistake[], results: boolean[]) => void;
}

export function QuizRunner({ scope, close, progressFrom = 0, above, onFinish }: Props) {
  const [session, setSession] = useState<QuizSession | null>(null);
  const [startFailed, setStartFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<QuizAnswer | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [results, setResults] = useState<boolean[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    // Delayed because development mode runs effects twice, and a second start would cancel the first.
    const timer = setTimeout(() => {
      startQuiz(scope).then(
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
  }, [scope, tries]);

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
    return <Skeleton />;
  }

  const { questions } = session;
  const question = questions[index];
  const last = index === questions.length - 1;
  const right = results.filter(Boolean).length;
  const run = currentRun(results);
  const done = (index + (verdict ? 1 : 0)) / questions.length;

  const act = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isComplete(question, answer) || busy) return;
    setFailed(false);
    if (verdict && !last) {
      setIndex(index + 1);
      setAnswer(null);
      setVerdict(null);
      return;
    }
    setBusy(true);
    try {
      if (verdict) {
        onFinish(await session.finish(), mistakes, results);
        return; // stays busy until the parent shows the result
      }
      const result = await session.answer(question.id, answer);
      setVerdict(result);
      setResults([...results, result.is_correct]);
      if (!result.is_correct) setMistakes([...mistakes, { question, answer, verdict: result }]);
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
        loses={index > 0 || verdict ? "Kuis yang belum selesai tidak dihitung dan dimulai lagi dari awal." : undefined}
        progress={progressFrom + (100 - progressFrom) * done}
        above={
          <>
            {above}
            <div className="mx-auto flex max-w-lg items-center justify-between text-sm font-semibold text-ink-soft">
              <p>
                Soal {index + 1} dari {questions.length}
              </p>
              {results.length > 0 && (
                <p key={right} className={cn("tabular-nums", right > 0 && "animate-pop text-good")}>
                  {right} tepat
                </p>
              )}
            </div>
          </>
        }
        tone={verdict ? (verdict.is_correct ? "good" : "bad") : undefined}
        action={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div role="status">
              {verdict && (
                <div key={question.id} className="animate-rise">
                  <p
                    className={cn(
                      "flex flex-wrap items-center gap-2 text-heading",
                      verdict.is_correct ? "text-good" : "text-bad"
                    )}
                  >
                    {verdict.is_correct ? (
                      <CircleCheck className="h-8 w-8 animate-pop" aria-hidden="true" />
                    ) : (
                      <CircleX className="h-8 w-8 animate-pop" aria-hidden="true" />
                    )}
                    <span>{verdict.is_correct ? "Benar" : "Belum tepat"}</span>
                    {verdict.is_correct && run >= 2 && (
                      <span className="flex animate-pop items-center gap-1 rounded-full bg-tangerine px-3 py-1 text-sm font-bold text-ink [animation-delay:150ms]">
                        <Flame className="h-4 w-4" aria-hidden="true" />
                        {run} beruntun
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-sm">{verdict.explanation}</p>
                </div>
              )}
              {failed && (
                <Notice tone="bad">Belum terkirim. Periksa koneksimu, lalu tekan tombolnya lagi.</Notice>
              )}
            </div>
            <Button type="submit" disabled={!isComplete(question, answer)} busy={busy} className="w-full shrink-0 sm:w-auto sm:min-w-44">
              {!verdict ? "Periksa" : last ? "Lihat hasil" : "Lanjut"}
            </Button>
          </div>
        }
      >
        <fieldset
          disabled={busy || verdict !== null}
          data-kind={question.kind}
          key={question.id}
          className="mx-auto min-w-0 max-w-lg animate-rise"
        >
          <legend className="contents">
            <StepHeading className="text-title">{question.prompt}</StepHeading>
          </legend>
          {(question.pose_id || question.video_url) && (
            <SignMedia
              poseId={question.pose_id}
              videoUrl={question.video_url}
              controls
              className={cn("mt-5", question.video_url ? "aspect-video" : "h-56 sm:h-64")}
            />
          )}
          <div className="mt-5">
            <QuestionInput question={question} answer={answer} verdict={verdict} onChange={setAnswer} />
          </div>
          <Unverified what="Materi contoh" className="mt-5 text-center" />
        </fieldset>
      </FocusShell>
    </form>
  );
}
