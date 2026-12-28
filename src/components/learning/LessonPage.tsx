"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, CircleCheck } from "lucide-react";
import { FocusShell } from "@/components/layout/FocusShell";
import { WhenReady } from "@/components/learning/WhenReady";
import { QuizRunner } from "@/components/quiz/QuizRunner";
import { ScoreSummary } from "@/components/quiz/ScoreSummary";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Message, Notice, ProgressBar } from "@/components/ui/feedback";
import { Confetti, Rewards } from "@/components/ui/Celebration";
import { StepHeading } from "@/components/ui/StepHeading";
import { useLearning } from "@/lib/context/LearningContext";
import { courseStatus, findLesson, lessonsOf, lockedBy, nextUp, PASS_SCORE } from "@/lib/learning";
import { lessonFlow, type LessonStage } from "@/lib/lessonFlow";
import type { QuizResult, QuizScope } from "@/lib/quiz/client";
import type { LmsCourse, LmsLesson, Reward } from "@/types/lms";
import { CardDeck } from "./CardDeck";
import { GestureStage } from "./GestureStage";
import { LessonStages } from "./LessonStages";
import { LessonStep, needsAnswer } from "./LessonStep";

export function LessonPage({ slug }: { slug: string }) {
  return (
    <WhenReady>
      {({ courses, progress }) => {
        const found = findLesson(courses, (lesson) => lesson.slug === slug);
        if (!found) {
          return (
            <Message title="Pelajaran tidak ditemukan">
              <ButtonLink href="/kursus">Lihat semua kursus</ButtonLink>
            </Message>
          );
        }
        const lock = lockedBy(found.course, found.lesson, progress.completedLessonIds);
        if (found.lesson.is_coming_soon) {
          return (
            <Message title={found.lesson.title} text="Materinya masih menunggu verifikasi, jadi belum bisa dipelajari.">
              <ButtonLink href={`/kursus/${found.course.slug}`}>Buka kursus</ButtonLink>
            </Message>
          );
        }
        if (lock) {
          return (
            <Message title="Pelajaran ini masih terkunci" text={`Selesaikan “${lock.title}” dulu.`}>
              <ButtonLink href={`/kursus/${found.course.slug}`}>Buka kursus</ButtonLink>
            </Message>
          );
        }
        return <LessonFlow key={found.lesson.id} course={found.course} lesson={found.lesson} />;
      }}
    </WhenReady>
  );
}

function LessonFlow({ course, lesson }: { course: LmsCourse; lesson: LmsLesson }) {
  const { startLesson, completeLesson, recordQuiz, isDemo } = useLearning();
  const { steps, signs, stages } = lessonFlow(lesson);
  const rest = stages.filter((name) => name !== "Materi");
  const total = steps.length + rest.length;

  const [stage, setStage] = useState(stages[0]);
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<string[]>([]);
  const [quizScope] = useState<QuizScope>({ kind: "lesson", id: lesson.id });
  const [quiz, setQuiz] = useState<QuizResult | null>(null);
  const [quizResults, setQuizResults] = useState<boolean[]>([]);
  const [saving, setSaving] = useState<"idle" | "busy" | "failed" | "saved">("idle");
  const [rewards, setRewards] = useState<Reward[]>([]);
  const openedAt = useRef(0);

  useEffect(() => {
    if (openedAt.current) return;
    openedAt.current = Date.now();
    // Only marks where the learner is. The lesson works without it, and finishing saves again.
    startLesson(lesson.id).catch((error) => console.error("Lesson start was not saved:", error));
  }, [lesson.id, startLesson]);

  const above = <LessonStages title={lesson.title} stages={stages} current={stage} />;
  /** Where a stage after the steps starts on the progress bar. */
  const start = (name: Exclude<LessonStage, "Materi">) => ((steps.length + rest.indexOf(name)) / total) * 100;
  const close = { href: `/kursus/${course.slug}`, label: "Tutup pelajaran" };

  const save = async (result: QuizResult | null) => {
    setSaving("busy");
    try {
      if (isDemo && result) {
        await recordQuiz(lesson.id, { correct: result.correct_count, total: result.total_questions });
      }
      const reward = await completeLesson(lesson.id, Math.round((Date.now() - openedAt.current) / 1000));
      setRewards([result?.reward, reward].filter((r) => r != null));
      setSaving("saved");
    } catch (error) {
      console.error("Lesson could not be saved:", error);
      setSaving("failed");
    }
  };

  if (saving !== "idle") {
    return <Finish lesson={lesson} course={course} state={saving} quiz={quiz} quizResults={quizResults} rewards={rewards} onRetry={() => save(quiz)} />;
  }

  const finishStage = () => {
    const next = stages[stages.indexOf(stage) + 1];
    if (next) setStage(next);
    else void save(null);
  };

  if (stage === "Kartu") {
    const from = start(stage);
    return <CardDeck cards={lesson.cards} close={close} above={above} from={from} to={from + 100 / total} onDone={finishStage} />;
  }
  if (stage === "Gerakan") {
    const from = start(stage);
    return <GestureStage signs={signs} close={close} above={above} from={from} to={from + 100 / total} onDone={finishStage} />;
  }
  if (stage === "Latihan") {
    return (
      <QuizRunner
        scope={quizScope}
        close={close}
        above={above}
        progressFrom={start(stage)}
        onFinish={(result, _mistakes, results) => {
          setQuiz(result);
          setQuizResults(results);
          void save(result);
        }}
      />
    );
  }
  if (!stage) {
    return (
      <Message title={lesson.title} text="Isi pelajaran ini belum tersedia.">
        <ButtonLink href={close.href}>Buka kursus</ButtonLink>
      </Message>
    );
  }

  const step = steps[index];
  const lastStep = index === steps.length - 1;
  const last = lastStep && stages.length === 1;
  return (
    <FocusShell
      close={close}
      progress={(index / total) * 100}
      above={above}
      action={
        <div className="flex gap-3 sm:justify-end">
          {index > 0 && (
            <Button variant="secondary" onClick={() => setIndex(index - 1)}>
              Kembali
            </Button>
          )}
          <Button
            className="flex-1 sm:min-w-44 sm:flex-none"
            disabled={needsAnswer(step) && !answered.includes(step.id)}
            onClick={() => (lastStep ? finishStage() : setIndex(index + 1))}
          >
            {last ? "Selesai" : "Lanjut"}
            {!last && <ArrowRight className="h-5 w-5" aria-hidden="true" />}
          </Button>
        </div>
      }
    >
      <p className="mb-3 text-sm font-semibold text-ink-soft">
        Langkah {index + 1} dari {steps.length}
        {index === 0 && lesson.subtitle && <span className="font-normal"> · Tujuan: {lesson.subtitle}</span>}
      </p>
      <LessonStep step={step} onAnswered={() => setAnswered([...answered, step.id])} />
    </FocusShell>
  );
}

interface FinishProps {
  lesson: LmsLesson;
  course: LmsCourse;
  state: "busy" | "failed" | "saved";
  quiz: QuizResult | null;
  quizResults: boolean[];
  rewards: Reward[];
  onRetry: () => void;
}

function Finish({ lesson, course, state, quiz, quizResults, rewards, onRetry }: FinishProps) {
  const { courses, progress } = useLearning();
  if (state === "busy") {
    return (
      <p role="status" className="px-5 py-32 text-center text-ink-soft">
        Menyimpan…
      </p>
    );
  }
  if (state === "failed") {
    return (
      <div className="mx-auto max-w-md px-5 py-20">
        <Notice tone="bad" role="alert">
          Pelajaranmu belum tersimpan. Periksa koneksi internetmu.
        </Notice>
        <Button className="mt-4 w-full" onClick={onRetry}>
          Simpan lagi
        </Button>
      </div>
    );
  }
  const next = nextUp(courses, progress);
  const { lessonsDone } = courseStatus(course, progress);
  const lessons = lessonsOf(course);
  const done = lessons.filter((l) => progress.completedLessonIds.includes(l.id)).length;
  const passed = !quiz || quiz.correct_count * 100 >= PASS_SCORE * quiz.total_questions;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <Confetti />
      <CircleCheck className="mb-4 h-16 w-16 animate-pop fill-lime" aria-hidden="true" />
      <StepHeading className="animate-rise text-display">“{lesson.title}” selesai</StepHeading>
      {quiz && (
        <p className="mt-3 text-lg">
          Latihan: {quiz.correct_count} dari {quiz.total_questions} benar
        </p>
      )}
      {quiz && <ScoreSummary result={quiz} results={quizResults} />}
      {!passed && (
        <Notice className="mt-4">
          Nilai {PASS_SCORE}% dibutuhkan untuk menyelesaikan kursus. Kamu bisa mengulang latihannya kapan saja.
        </Notice>
      )}
      <Rewards rewards={rewards} />
      <div className="mt-6">
        <p className="flex justify-between gap-3 text-sm font-semibold">
          <span>{course.title}</span>
          <span className="shrink-0 tabular-nums">
            {done} / {lessons.length} pelajaran
          </span>
        </p>
        <ProgressBar value={Math.round((done / lessons.length) * 100)} label={`Progres ${course.title}`} className="mt-2" />
      </div>
      <div className="mt-8 flex flex-col gap-3">
        {lessonsDone && next?.course !== course ? (
          <ButtonLink href={`/kursus/${course.slug}`}>Lanjut ke kuis akhir</ButtonLink>
        ) : (
          next && <ButtonLink href={`/belajar/${next.lesson.slug}`}>Lanjut: {next.lesson.title}</ButtonLink>
        )}
        {!passed && (
          <ButtonLink href={`/kuis/${lesson.slug}`} variant="secondary">
            Ulangi latihan
          </ButtonLink>
        )}
        <ButtonLink href="/dashboard" variant="quiet">
          Cukup untuk sekarang
        </ButtonLink>
      </div>
    </main>
  );
}
