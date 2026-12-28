"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, Search } from "lucide-react";
import { WhenReady } from "@/components/learning/WhenReady";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, ProgressBar } from "@/components/ui/feedback";
import { LessonPicture } from "@/components/ui/SignMedia";
import { HandImage, Stage } from "@/components/ui/Stage";
import { courseProgress, courseStatus, lessonsOf, minutesOf, type Progress } from "@/lib/learning";
import type { LmsCourse } from "@/types/lms";

/** The first three different hands of a course. */
const coverPoses = (course: LmsCourse) =>
  [...new Set(lessonsOf(course).flatMap((lesson) => lesson.contents.map((step) => step.payload.poseId)))]
    .filter((id) => typeof id === "string")
    .slice(0, 3);

const LEVELS: LmsCourse["difficulty"][] = ["Pemula", "Dasar", "Menengah"];

export function CourseList() {
  return <WhenReady>{({ courses, progress }) => <Catalog courses={courses} progress={progress} />}</WhenReady>;
}

function Catalog({ courses, progress }: { courses: LmsCourse[]; progress: Progress }) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");

  const wanted = text.trim().toLowerCase();
  const shown = courses.filter(
    (course) =>
      (!category || course.category === category) &&
      (!level || course.difficulty === level) &&
      [course.title, course.description, ...lessonsOf(course).map((l) => l.title)]
        .join(" ")
        .toLowerCase()
        .includes(wanted),
  );
  const field = "h-12 rounded-xl border border-line bg-card px-4";
  return (
    <div className="mx-auto max-w-5xl px-5 py-6 sm:py-12">
      <h1 className="text-title">Kursus</h1>
      <div role="search" className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search className="absolute left-4 top-3.5 h-5 w-5 text-ink-soft" aria-hidden="true" />
          <input
            type="search"
            aria-label="Cari kursus atau pelajaran"
            placeholder="Cari kursus atau pelajaran"
            value={text}
            onChange={(event) => setText(event.target.value)}
            className={`${field} w-full pl-12 placeholder:text-ink-soft`}
          />
        </div>
        <select aria-label="Kategori" value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
          <option value="">Semua kategori</option>
          {[...new Set(courses.map((c) => c.category))].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select aria-label="Tingkat" value={level} onChange={(e) => setLevel(e.target.value)} className={field}>
          <option value="">Semua tingkat</option>
          {LEVELS.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>

      <p role="status" className="mt-4 text-sm text-ink-soft">
        {shown.length} kursus
      </p>
      {shown.length === 0 && (
        <div className="mt-6 flex flex-col items-start gap-4">
          <p>Tidak ada kursus yang cocok.</p>
          <Button
            variant="secondary"
            onClick={() => {
              setText("");
              setCategory("");
              setLevel("");
            }}
          >
            Hapus saringan
          </Button>
        </div>
      )}
      <ul className="mt-4 grid gap-6 md:grid-cols-2">
        {shown.map((course, i) => (
          <li key={course.id} className="animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
            <CourseCard course={course} progress={progress} priority={i < 2} />
          </li>
        ))}
      </ul>

      <Card className="mt-12 flex flex-wrap items-center justify-between gap-4 bg-lavender-soft">
        <div>
          <h2 className="text-heading">Semua huruf</h2>
          <p className="text-sm">Cari satu huruf dari A sampai Z dan tonton videonya.</p>
        </div>
        <ButtonLink href="/alfabet" variant="secondary">
          Buka huruf
        </ButtonLink>
      </Card>
    </div>
  );
}

function CourseCard({ course, progress, priority }: { course: LmsCourse; progress: Progress; priority: boolean }) {
  const { done, total, percent } = courseProgress(course, progress.completedLessonIds);
  const { completed, assessmentOpen } = courseStatus(course, progress);
  const poses = coverPoses(course);
  const look = "block h-full overflow-hidden rounded-3xl border border-line/60 bg-card";
  const text = (
    <div className="p-5">
      <p className="text-sm text-ink-soft">
        {course.category}, {course.difficulty}
      </p>
      <h2 className="mt-1 text-heading">{course.title}</h2>
      <p className="mt-1 text-ink-soft">{course.description}</p>
      {total > 0 && (
        <>
          <p className="mt-4 flex items-center gap-1.5 text-sm font-semibold">
            <Clock className="h-4 w-4" aria-hidden="true" />
            {minutesOf(course)} menit, {total} pelajaran
          </p>
          {done === 0 ? (
            <p className="mt-3 font-semibold text-primary">Mulai kursus</p>
          ) : (
            <>
              <ProgressBar value={percent} label={`Progres ${course.title}`} className="mt-3" />
              <p className="mt-2 text-sm">
                {completed
                  ? "Kursus selesai"
                  : assessmentOpen
                    ? "Menunggu ujian praktik"
                    : `${done} dari ${total} selesai`}
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
  if (total === 0) {
    return (
      <div className={look}>
        <p className="flex h-24 items-center justify-center bg-mist font-semibold text-ink-soft">Segera hadir</p>
        {text}
      </div>
    );
  }
  return (
    <Link
      href={`/kursus/${course.slug}`}
      className={`${look} group shadow-card transition hover:-translate-y-1 hover:border-primary active:translate-y-0`}
    >
      <Stage className="flex h-44 justify-center rounded-none">
        {poses.length === 0 && <LessonPicture lesson={lessonsOf(course)[0]} />}
        {poses.map((poseId) => (
          <div
            key={poseId}
            className="-mx-[3%] w-[38%] shrink-0 transition-transform duration-300 group-hover:-translate-y-1"
          >
            <HandImage poseId={poseId} alt="" priority={priority} />
          </div>
        ))}
      </Stage>
      {text}
    </Link>
  );
}
