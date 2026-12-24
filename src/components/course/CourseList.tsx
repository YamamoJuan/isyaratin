"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { WhenReady } from "@/components/learning/WhenReady";
import { ButtonLink } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/feedback";
import { HandImage, Stage } from "@/components/ui/Stage";
import { courseProgress, lessonsOf } from "@/lib/learning";
import type { LmsCourse } from "@/types/lms";

/** The first three different hands of a course. */
const coverPoses = (course: LmsCourse) =>
  [...new Set(lessonsOf(course).flatMap((lesson) => lesson.contents.map((step) => step.payload.poseId)))]
    .filter((id) => typeof id === "string")
    .slice(0, 3);

export function CourseList() {
  return (
    <WhenReady>
      {({ courses, progress }) => {
        const open = courses.filter((course) => lessonsOf(course).length > 0);
        const coming = courses.filter((course) => lessonsOf(course).length === 0);
        return (
          <div className="mx-auto max-w-5xl px-5 py-6 sm:py-12">
            <h1 className="text-title">Kursus</h1>
            <ul className="mt-6 grid gap-x-8 gap-y-10 md:grid-cols-2">
              {open.map((course) => {
                const { done, total, percent } = courseProgress(course, progress.completedLessonIds);
                return (
                  <li key={course.id}>
                    <Link href={`/kursus/${course.slug}`} className="group block rounded-3xl">
                      <Stage className="flex h-48 justify-center sm:h-56">
                        {coverPoses(course).map((poseId) => (
                            <div key={poseId} className="-mx-[3%] w-[38%] shrink-0">
                              <HandImage poseId={poseId} alt="" />
                            </div>
                          ))}
                      </Stage>
                      <h2 className="mt-4 flex items-center gap-1 text-heading group-hover:text-primary">
                        {course.title}
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </h2>
                      <p className="mt-1 text-ink-soft">{course.description}</p>
                      <p className="mt-3 text-sm font-semibold">
                        {done === 0 ? `${total} pelajaran` : `${done} dari ${total} pelajaran selesai`}
                      </p>
                      {done > 0 && <ProgressBar value={percent} label={`Progres ${course.title}`} className="mt-2" />}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <section className="mt-12 border-t border-line pt-8">
              <h2 className="text-heading">Bentuk huruf</h2>
              <p className="mt-1 text-ink-soft">Lihat dan putar bentuk tangan untuk beberapa huruf.</p>
              <ButtonLink href="/alfabet" variant="secondary" className="mt-4">
                Buka huruf
              </ButtonLink>
            </section>

            {coming.length > 0 && (
              <section className="mt-12 border-t border-line pt-8">
                <h2 className="text-heading">Segera hadir</h2>
                <ul className="mt-2 space-y-1 text-ink-soft">
                  {coming.map((course) => (
                    <li key={course.id}>{course.title}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        );
      }}
    </WhenReady>
  );
}
