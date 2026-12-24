"use client";

import { WhenReady } from "@/components/learning/WhenReady";
import { LessonList } from "@/components/learning/LessonList";
import { ButtonLink } from "@/components/ui/Button";
import { Message, ProgressBar, Unverified } from "@/components/ui/feedback";
import { courseProgress, nextUp } from "@/lib/learning";

export function CourseDetail({ slug }: { slug: string }) {
  return (
    <WhenReady>
      {({ courses, progress }) => {
        const course = courses.find((c) => c.slug === slug);
        const back = <ButtonLink href="/kursus">Lihat semua kursus</ButtonLink>;
        if (!course) return <Message title="Kursus tidak ditemukan">{back}</Message>;

        const { done, total, percent } = courseProgress(course, progress.completedLessonIds);
        if (total === 0) return <Message title={course.title} text="Pelajarannya belum tersedia.">{back}</Message>;

        const next = nextUp([course], progress);
        return (
          <div className="mx-auto grid max-w-5xl gap-10 px-5 py-6 sm:py-12 md:grid-cols-[2fr_3fr] md:gap-16">
            <div>
              <h1 className="text-title">{course.title}</h1>
              <p className="mt-2 text-ink-soft">{course.description}</p>
              <ProgressBar value={percent} label="Progres kursus" className="mt-6" />
              <p className="mt-2 text-sm text-ink-soft">
                {done} dari {total} pelajaran selesai
              </p>
              {next ? (
                <ButtonLink href={`/belajar/${next.lesson.slug}`} className="mt-6 w-full">
                  {done === 0 ? "Mulai" : `Lanjut: ${next.lesson.title}`}
                </ButtonLink>
              ) : (
                <ButtonLink href="/kuis" className="mt-6 w-full">
                  Uji ingatanmu di kuis
                </ButtonLink>
              )}
              {course.is_illustrative_placeholder && <Unverified className="mt-4" />}
            </div>
            <LessonList course={course} completed={progress.completedLessonIds} />
          </div>
        );
      }}
    </WhenReady>
  );
}
