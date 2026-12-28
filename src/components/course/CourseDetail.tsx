"use client";

import { Award, Check } from "lucide-react";
import { LearningPath } from "@/components/learning/LearningPath";
import { WhenReady } from "@/components/learning/WhenReady";
import { ButtonLink } from "@/components/ui/Button";
import { Card, Message, ProgressBar, Unverified } from "@/components/ui/feedback";
import { courseProgress, courseStatus, minutesOf, nextUp } from "@/lib/learning";
import { cn } from "@/lib/utils";

export function CourseDetail({ slug }: { slug: string }) {
  return (
    <WhenReady>
      {({ courses, progress }) => {
        const course = courses.find((c) => c.slug === slug);
        const back = <ButtonLink href="/kursus">Lihat semua kursus</ButtonLink>;
        if (!course) return <Message title="Kursus tidak ditemukan">{back}</Message>;

        const { done, total, percent } = courseProgress(course, progress.completedLessonIds);
        if (total === 0)
          return (
            <Message title={course.title} text="Segera hadir. Pelajarannya muncul setelah video isyaratnya siap.">
              {back}
            </Message>
          );

        const next = nextUp([course], progress);
        const status = courseStatus(course, progress);
        const facts = [
          ["Tingkat", course.difficulty],
          ["Modul", course.modules.filter((m) => m.lessons.length > 0).length],
          ["Pelajaran", total],
          ["Waktu", `${minutesOf(course)} menit`],
        ];
        const passed = total - status.unpassed.length;
        const goals = [
          { name: "Pelajaran", note: `${done}/${total}`, met: status.lessonsDone },
          { name: "Latihan lulus", note: `${passed}/${total}`, met: passed === total },
          { name: "Kuis akhir", note: "", met: status.finalQuizPassed },
          ...(course.assessment ? [{ name: "Ujian praktik", note: "", met: status.completed }] : []),
        ];
        return (
          <div className="mx-auto grid max-w-5xl gap-8 px-5 py-6 sm:py-12 lg:grid-cols-[20rem_1fr] lg:gap-12">
            <div>
              <Card className="lg:sticky lg:top-6">
                {status.completed && (
                  <p className="mb-4 flex animate-pop items-center gap-3 rounded-2xl bg-lime px-4 py-3 font-bold">
                    <Award className="h-7 w-7 shrink-0" aria-hidden="true" />
                    {course.assessment ? "Kamu lulus ujian praktiknya" : "Kamu menyelesaikan kursus ini"}
                  </p>
                )}
                <h1 className="text-title">{course.title}</h1>
                <p className="mt-2 text-ink-soft">{course.description}</p>
                <dl className="mt-5 grid grid-cols-2 gap-3">
                  {facts.map(([name, value]) => (
                    <div key={name}>
                      <dt className="text-sm text-ink-soft">{name}</dt>
                      <dd className="font-bold">{value}</dd>
                    </div>
                  ))}
                </dl>
                <ProgressBar value={percent} label="Progres kursus" className="mt-6" />
                <p className="mt-2 text-sm">
                  {done} dari {total} pelajaran selesai
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {status.completed
                    ? "Kursus selesai"
                    : status.assessmentOpen
                      ? "Menunggu ujian praktik"
                      : status.lessonsDone
                        ? "Tinggal evaluasi"
                        : done > 0
                          ? "Sedang dipelajari"
                          : "Belum dimulai"}
                </p>
                {next ? (
                  <ButtonLink href={`/belajar/${next.lesson.slug}`} className="mt-5 w-full">
                    {done === 0 ? "Mulai" : `Lanjut: ${next.lesson.title}`}
                  </ButtonLink>
                ) : !status.finalQuizPassed ? (
                  <ButtonLink href={`/kuis/akhir-${course.slug}`} className="mt-5 w-full">
                    Mulai kuis akhir
                  </ButtonLink>
                ) : course.assessment ? (
                  <ButtonLink href={`/ujian/${course.slug}`} className="mt-5 w-full">
                    Lihat ujian praktik
                  </ButtonLink>
                ) : status.completed ? (
                  <ButtonLink href="/kursus" className="mt-5 w-full">
                    Pilih kursus lain
                  </ButtonLink>
                ) : (
                  <ButtonLink href={`/kuis/${status.unpassed[0].slug}`} className="mt-5 w-full">
                    Ulangi latihan: {status.unpassed[0].title}
                  </ButtonLink>
                )}
                <h2 className="mt-6 font-bold">Syarat menyelesaikan kursus</h2>
                <ul className="mt-2 grid grid-cols-2 gap-2 text-sm">
                  {goals.map(({ name, note, met }) => (
                    <li key={name} className={cn("rounded-xl px-3 py-2 last:odd:col-span-2", met ? "bg-good-soft text-good" : "bg-mist")}>
                      <span className="flex items-center gap-1 font-semibold">
                        {met && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                        {name}
                      </span>
                      <span className="tabular-nums">{note || (met ? "Lulus" : "Belum")}</span>
                    </li>
                  ))}
                </ul>
                {course.objectives.length > 0 && (
                  <>
                    <h2 className="mt-6 font-bold">Yang akan kamu bisa</h2>
                    <ul className="mt-2 space-y-2 text-sm">
                      {course.objectives.map((objective) => (
                        <li key={objective} className="flex gap-2">
                          <Check className="h-5 w-5 shrink-0 text-good" aria-hidden="true" />
                          {objective}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {course.is_illustrative_placeholder && <Unverified className="mt-5" />}
              </Card>
            </div>
            <section>
              <h2 className="sr-only">Peta belajar</h2>
              <LearningPath course={course} progress={progress} />
            </section>
          </div>
        );
      }}
    </WhenReady>
  );
}
