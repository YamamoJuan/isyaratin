"use client";

import { useEffect, useRef, useState } from "react";
import { FocusShell } from "@/components/layout/FocusShell";
import { WhenReady } from "@/components/learning/WhenReady";
import { QuizRunner } from "@/components/quiz/QuizRunner";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Message, Notice } from "@/components/ui/feedback";
import { HandImage, Stage } from "@/components/ui/Stage";
import { StepHeading } from "@/components/ui/StepHeading";
import { useLearning } from "@/lib/context/LearningContext";
import { findLesson, lockedBy, nextUp } from "@/lib/learning";
import type { QuizResult } from "@/lib/quiz/client";
import type { LmsCourse, LmsLesson, Reward } from "@/types/lms";
import { LessonStep, needsAnswer, stepsOf } from "./LessonStep";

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
        const lock = lockedBy(found.course, found.module, progress.completedLessonIds);
        if (lock) {
          return (
            <Message title="Pelajaran ini masih terkunci" text={`Selesaikan “${lock.title}” dulu.`}>
              <ButtonLink href={`/kursus/${found.course.slug}`}>Buka kursus</ButtonLink>
            </Message>
          );
        }
        return <LessonFlow course={found.course} lesson={found.lesson} />;
      }}
    </WhenReady>
  );
}

function LessonFlow({ course, lesson }: { course: LmsCourse; lesson: LmsLesson }) {
  const { startLesson, completeLesson, recordQuiz, isDemo } = useLearning();
  const steps = stepsOf(lesson.contents);
  const hasQuiz = lesson.quiz_questions.length > 0;
  const total = steps.length + (hasQuiz ? 1 : 0);

  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<string[]>([]);
  const [quiz, setQuiz] = useState<QuizResult | null>(null);
  const [saving, setSaving] = useState<"idle" | "busy" | "failed" | "saved">("idle");
  const [rewards, setRewards] = useState<Reward[]>([]);
  const openedAt = useRef(0);

  useEffect(() => {
    if (openedAt.current) return;
    openedAt.current = Date.now();
    // Only marks where the learner is. The lesson works without it, and finishing saves again.
    startLesson(lesson.id).catch((error) => console.error("Lesson start was not saved:", error));
  }, [lesson.id, startLesson]);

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
    return <Finish lesson={lesson} course={course} state={saving} quiz={quiz} rewards={rewards} onRetry={() => save(quiz)} />;
  }

  const step = steps[index];
  if (!step && hasQuiz) {
    return (
      <QuizRunner
        lessonId={lesson.id}
        close={close}
        progressFrom={(steps.length / total) * 100}
        onFinish={(result) => {
          setQuiz(result);
          void save(result);
        }}
      />
    );
  }
  if (!step) {
    return (
      <Message title={lesson.title} text="Isi pelajaran ini belum tersedia.">
        <ButtonLink href={close.href}>Buka kursus</ButtonLink>
      </Message>
    );
  }

  const last = index === total - 1;
  return (
    <FocusShell
      close={close}
      progress={(index / total) * 100}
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
            onClick={() => (last ? save(null) : setIndex(index + 1))}
          >
            {last ? "Selesai" : "Lanjut"}
          </Button>
        </div>
      }
    >
      <LessonStep step={step} onAnswered={() => setAnswered([...answered, step.id])} />
    </FocusShell>
  );
}

interface FinishProps {
  lesson: LmsLesson;
  course: LmsCourse;
  state: "busy" | "failed" | "saved";
  quiz: QuizResult | null;
  rewards: Reward[];
  onRetry: () => void;
}

function Finish({ lesson, course, state, quiz, rewards, onRetry }: FinishProps) {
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
  const xp = rewards.reduce((sum, reward) => sum + reward.xp_awarded, 0);
  const unlocked = rewards.flatMap((reward) => reward.newly_unlocked_achievements);
  const next = nextUp(courses, progress);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <Stage className="h-56">
        <HandImage poseId={lesson.pose_id} />
      </Stage>
      <StepHeading className="mt-6 text-title">
        {next?.course === course ? `“${lesson.title}” selesai` : `Kursus “${course.title}” selesai`}
      </StepHeading>
      {quiz && (
        <p className="mt-2 text-ink-soft">
          Latihan: {quiz.correct_count} dari {quiz.total_questions} benar
        </p>
      )}
      {xp > 0 && <p className="mt-2 font-semibold text-good">+{xp} XP</p>}
      {unlocked.map((achievement) => (
        <p key={achievement.code} className="mt-1 text-sm">
          Pencapaian baru: <strong>{achievement.title}</strong>
        </p>
      ))}
      <div className="mt-8 flex flex-col gap-3">
        {next ? (
          <ButtonLink href={`/belajar/${next.lesson.slug}`}>Lanjut: {next.lesson.title}</ButtonLink>
        ) : (
          <ButtonLink href="/kuis">Buka kuis</ButtonLink>
        )}
        <ButtonLink href="/dashboard" variant="quiet">
          Cukup untuk sekarang
        </ButtonLink>
      </div>
    </main>
  );
}
