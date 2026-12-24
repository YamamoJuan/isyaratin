"use client";

import { WhenReady } from "@/components/learning/WhenReady";
import { LessonList } from "@/components/learning/LessonList";
import { ButtonLink } from "@/components/ui/Button";
import { Message, ProgressBar } from "@/components/ui/feedback";
import { HandImage, Stage } from "@/components/ui/Stage";
import { courseProgress, lessonsOf, nextUp } from "@/lib/learning";

export function DashboardClient() {
  return (
    <WhenReady>
      {({ courses, progress, isDemo }) => {
        const next = nextUp(courses, progress);
        if (!next) {
          return (
            <Message title="Semua pelajaran selesai" text="Kuis membantu kamu tetap ingat.">
              <ButtonLink href="/kuis">Buka kuis</ButtonLink>
            </Message>
          );
        }
        const { course, lesson } = next;
        const { done, total, percent } = courseProgress(course, progress.completedLessonIds);
        const opened = progress.lastLessonId === lesson.id;
        return (
          <div className="mx-auto max-w-5xl px-5 py-6 sm:py-12">
            <section className="grid items-center gap-6 md:grid-cols-2 md:gap-12">
              <Stage className="h-60 sm:h-80">
                <HandImage poseId={lesson.pose_id} />
              </Stage>
              <div>
                <p className="text-ink-soft">
                  Pelajaran {lessonsOf(course).indexOf(lesson) + 1} dari {total}
                </p>
                <h1 className="text-title sm:text-display">{lesson.title}</h1>
                <p className="mt-2 text-ink-soft">{lesson.duration_minutes} menit</p>
                <ButtonLink href={`/belajar/${lesson.slug}`} className="mt-6 w-full sm:w-auto sm:px-10">
                  {opened ? "Lanjutkan" : "Mulai"}
                </ButtonLink>
                {progress.streak > 1 && <p className="mt-4 text-sm font-semibold">{progress.streak} hari beruntun</p>}
              </div>
            </section>

            <section className="mt-12 grid gap-6 md:grid-cols-[1fr_2fr] md:gap-12">
              <div>
                <h2 className="text-heading">{course.title}</h2>
                <ProgressBar value={percent} label={`Progres ${course.title}`} className="mt-4" />
                <p className="mt-2 text-sm text-ink-soft">
                  {done} dari {total} pelajaran selesai
                </p>
                {isDemo && (
                  <p className="mt-4 text-sm text-ink-soft">Mode demo: progres hanya tersimpan di browser ini.</p>
                )}
              </div>
              <LessonList course={course} completed={progress.completedLessonIds} />
            </section>
          </div>
        );
      }}
    </WhenReady>
  );
}
