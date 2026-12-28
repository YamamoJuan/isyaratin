"use client";

import { Award, Camera, CircleCheck, CircleDashed } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { WhenReady } from "@/components/learning/WhenReady";
import { ButtonLink } from "@/components/ui/Button";
import { Card, Message, Unverified } from "@/components/ui/feedback";
import { isShapeLabel } from "@/lib/gesture/handshape";
import { courseProgress, courseStatus, nextUp, PASS_SCORE } from "@/lib/learning";
import { ExamUnavailable, PracticalExam, StartExam } from "./PracticalExam";

/**
 * The practical assessment of a course: what it asks, what is still missing, and the exam itself.
 * Only an exam that the database marks as ready can be taken; demo mode has nowhere to record a result.
 */
export function AssessmentPage({ slug }: { slug: string }) {
  const [attemptId, setAttemptId] = useState<string | null>(null);
  return (
    <WhenReady>
      {({ courses, progress, isDemo }) => {
        const course = courses.find((c) => c.slug === slug);
        if (!course?.assessment) {
          return (
            <Message title="Ujian praktik tidak ditemukan">
              <ButtonLink href="/kursus">Lihat semua kursus</ButtonLink>
            </Message>
          );
        }
        const { assessment } = course;
        // Before the course counts as completed, or passing would replace the result on screen.
        if (attemptId) {
          return (
            <div className="mx-auto max-w-xl px-5 py-6 sm:py-12">
              <PracticalExam
                key={attemptId}
                attemptId={attemptId}
                course={course}
                tasks={assessment.tasks}
                onRestart={() => setAttemptId(null)}
              />
            </div>
          );
        }
        const ready =
          !isDemo && assessment.integration_status === "ready" && assessment.tasks.every(({ label }) => isShapeLabel(label));
        const { lessonsDone, unpassed, finalQuizPassed, assessmentOpen, completed } = courseStatus(course, progress);
        const { done, total } = courseProgress(course, progress.completedLessonIds);
        const next = nextUp([course], progress);
        const requirements = [
          {
            title: "Selesaikan semua pelajaran",
            note: `${done} dari ${total}`,
            met: lessonsDone,
            href: next && `/belajar/${next.lesson.slug}`,
          },
          {
            title: `Lulus latihan setiap pelajaran, minimal ${PASS_SCORE}%`,
            note: `${total - unpassed.length} dari ${total}`,
            met: total > 0 && unpassed.length === 0,
            // While lessons are left, the first line already leads there.
            href: lessonsDone && unpassed.length > 0 && `/kuis/${unpassed[0].slug}`,
          },
          {
            title: `Lulus kuis akhir, minimal ${PASS_SCORE}%`,
            note: finalQuizPassed ? "Lulus" : lessonsDone ? "Sudah terbuka" : "Terbuka setelah semua pelajaran",
            met: finalQuizPassed,
            href: lessonsDone && !finalQuizPassed && `/kuis/akhir-${course.slug}`,
          },
        ];
        return (
          <div className="mx-auto max-w-3xl px-5 py-6 sm:py-12">
            <Link href={`/kursus/${course.slug}`} className="inline-flex min-h-11 items-center font-semibold text-primary">
              {course.title}
            </Link>
            <h1 className="text-title">Ujian praktik</h1>
            <p className="mt-2 text-ink-soft">
              Kursus baru dinyatakan selesai setelah kamu memperagakan isyaratnya dan lulus di sini.
            </p>

            {completed ? (
              <Card className="mt-6 flex items-center gap-4 bg-lime">
                <Award className="h-10 w-10 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="text-heading">Kamu lulus</h2>
                  <p>Kursus ini selesai dan sertifikatnya tercatat di akunmu.</p>
                </div>
              </Card>
            ) : (
              <>
                <Card className="mt-6">
                  <h2 className="text-heading">{assessmentOpen ? "Semua syarat terpenuhi" : "Masih terkunci"}</h2>
                  <ul className="mt-3 divide-y divide-line">
                    {requirements.map(({ title, note, met, href }) => (
                      <li key={title} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                        {met ? (
                          <CircleCheck className="h-6 w-6 shrink-0 text-good" role="img" aria-label="Terpenuhi" />
                        ) : (
                          <CircleDashed className="h-6 w-6 shrink-0 text-ink-soft" role="img" aria-label="Belum" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{title}</span>
                          <span className="text-sm text-ink-soft">{note}</span>
                        </span>
                        {href && (
                          <ButtonLink href={href} variant="secondary">
                            Kerjakan
                          </ButtonLink>
                        )}
                      </li>
                    ))}
                  </ul>
                </Card>
                {assessmentOpen &&
                  (ready ? <StartExam courseId={course.id} onStart={setAttemptId} /> : <ExamUnavailable />)}
              </>
            )}

            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <Card>
                <h2 className="text-heading">Cara ujiannya</h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 marker:font-bold marker:text-primary">
                  {assessment.instructions.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ol>
              </Card>
              <Card>
                <h2 className="text-heading">Yang diperagakan</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {assessment.tasks.map(({ label, title }) => (
                    <li key={label} className="rounded-xl bg-mist px-3 py-2 font-semibold">
                      {title}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-sm">Nilai lulus {assessment.pass_score}%.</p>
                <Unverified what="Daftar contoh" className="mt-2" />
              </Card>
            </div>
            <p className="mt-6 flex gap-3 text-sm text-ink-soft">
              <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
              Video tetap di perangkatmu. Hanya titik koordinat tangan yang dikirim untuk dinilai, dan hasilnya belum diverifikasi
              guru BISINDO.
            </p>
          </div>
        );
      }}
    </WhenReady>
  );
}
