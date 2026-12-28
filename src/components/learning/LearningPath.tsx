"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Camera, Check, ClipboardCheck, Clock, Lock, Play } from "lucide-react";
import { HandImage, Stage } from "@/components/ui/Stage";
import { courseStatus, lockedBy, nextUp, type Progress } from "@/lib/learning";
import type { LmsCourse } from "@/types/lms";
import { cn } from "@/lib/utils";

type State = "done" | "current" | "open" | "locked" | "soon";

interface Stop {
  key: string;
  title: string;
  note: string;
  state: State;
  href?: string;
  /** The hand of a lesson about hands. */
  poseId?: string;
  /** What opens a locked stop. Tapping the stop shows it. */
  hint?: string;
  icon: typeof Lock;
}

const NODE: Record<State, string> = {
  done: "border-primary bg-primary text-white",
  current: "border-tangerine bg-tangerine text-ink shadow-[0_0_0_6px_theme(colors.tangerine.soft)]",
  open: "border-accent bg-card text-accent",
  locked: "border-line bg-mist text-ink-soft",
  soon: "border-dashed border-line bg-paper text-ink-soft",
};

const CHAPTERS = ["bg-tangerine-soft", "bg-lime-soft", "bg-lavender-soft", "bg-accent-soft"];

function lessonStops(course: LmsCourse, progress: Progress, moduleIndex: number, currentId?: string): Stop[] {
  return course.modules[moduleIndex].lessons.map((lesson) => {
    const lock = lockedBy(course, lesson, progress.completedLessonIds);
    const base = { key: lesson.id, title: lesson.title, icon: BookOpen };
    if (lesson.is_coming_soon)
      return { ...base, state: "soon", note: "Segera hadir, menunggu materi terverifikasi", icon: Clock };
    const about = lesson.contents.some((step) => step.content_type === "gesture_3d") ? { poseId: lesson.pose_id } : {};
    const href = `/belajar/${lesson.slug}`;
    if (progress.completedLessonIds.includes(lesson.id)) {
      const passed = lesson.quiz_questions.length === 0 || progress.passedQuizIds.includes(lesson.id);
      return {
        ...base,
        ...about,
        href,
        state: "done",
        note: passed ? "Selesai" : "Selesai, latihan belum lulus",
        icon: Check,
      };
    }
    if (lock)
      return {
        ...base,
        ...about,
        state: "locked",
        note: "Terkunci",
        hint: `Selesaikan “${lock.title}” dulu.`,
        icon: Lock,
      };
    const note = `${lesson.duration_minutes} menit, ${lesson.xp_reward} XP`;
    return { ...base, ...about, href, note, state: lesson.id === currentId ? "current" : "open", icon: Play };
  });
}

/** What every course ends with: its final quiz, then its practical assessment when it has one. */
function finalStops(course: LmsCourse, progress: Progress): Stop[] {
  const { lessonsDone, finalQuizPassed, assessmentOpen, completed } = courseStatus(course, progress);
  const stops: Stop[] = [
    {
      key: "quiz",
      title: "Kuis akhir",
      icon: finalQuizPassed ? Check : ClipboardCheck,
      state: finalQuizPassed ? "done" : lessonsDone ? "current" : "locked",
      note: finalQuizPassed
        ? "Lulus"
        : lessonsDone
          ? "Campuran semua materi kursus"
          : "Terbuka setelah semua pelajaran",
      href: lessonsDone ? `/kuis/akhir-${course.slug}` : undefined,
    },
  ];
  if (course.assessment) {
    stops.push({
      key: "assessment",
      title: "Ujian praktik",
      icon: completed ? Check : Camera,
      state: completed ? "done" : assessmentOpen ? "current" : "locked",
      note: completed
        ? "Lulus"
        : assessmentOpen && course.assessment.integration_status !== "ready"
          ? "Terbuka, menunggu penilaian kamera"
          : "Syarat terakhir untuk menyelesaikan kursus",
      // Always readable: it explains what is still missing.
      href: `/ujian/${course.slug}`,
    });
  }
  return stops;
}

function StopRow({ stop, index }: { stop: Stop; index: number }) {
  const { icon: Icon, state, href } = stop;
  const [asked, setAsked] = useState(false);
  const right = index % 2 === 0;
  const card = (
    <span className="flex items-center gap-3">
      {stop.poseId && (
        <Stage className={cn("h-14 w-14 shrink-0 rounded-xl", state === "locked" && "opacity-40")}>
          <HandImage poseId={stop.poseId} alt="" />
        </Stage>
      )}
      <span className="min-w-0">
        <span className="block font-bold">{stop.title}</span>
        <span className="block text-sm text-ink-soft">{stop.note}</span>
        {asked && <span className="block animate-rise text-sm font-semibold">{stop.hint}</span>}
      </span>
    </span>
  );
  const look = cn(
    "block rounded-2xl border px-4 py-3",
    state === "current" ? "border-tangerine bg-card shadow-card" : "border-line bg-card",
    (state === "locked" || state === "soon") && "border-transparent bg-transparent",
  );
  return (
    <li
      className="relative grid animate-rise grid-cols-[3.5rem_1fr] items-center gap-3 py-3 sm:grid-cols-[1fr_3.5rem_1fr]"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute bottom-0 left-7 top-0 -ml-1 w-2 sm:left-1/2",
          state === "done" ? "bg-primary" : "bg-line",
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          "relative flex h-14 w-14 items-center justify-center rounded-full border-4 sm:col-start-2 sm:row-start-1",
          NODE[state],
          state === "current" && "animate-beat",
          asked && "animate-shake",
        )}
      >
        <Icon className="h-6 w-6" />
      </span>
      <div className={cn("sm:row-start-1", right ? "sm:col-start-3" : "sm:col-start-1")}>
        {href ? (
          <Link
            href={href}
            aria-current={state === "current" ? "step" : undefined}
            className={cn(look, "transition hover:-translate-y-0.5 hover:border-primary active:translate-y-0")}
          >
            {card}
          </Link>
        ) : stop.hint ? (
          <button
            type="button"
            aria-expanded={asked}
            onClick={() => setAsked(!asked)}
            className={cn(look, "w-full text-left transition-colors hover:bg-mist")}
          >
            {card}
          </button>
        ) : (
          <div className={look}>{card}</div>
        )}
      </div>
    </li>
  );
}

function Chapter({ title, text, look, stops }: { title: string; text: string; look: string; stops: Stop[] }) {
  const required = stops.filter((stop) => stop.state !== "soon");
  const done = required.filter((stop) => stop.state === "done").length;
  return (
    <section>
      <div className={cn("flex items-center gap-4 rounded-3xl px-5 py-4", look)}>
        <div className="min-w-0 flex-1">
          <h3 className="text-heading">{title}</h3>
          <p className="text-sm">{text}</p>
        </div>
        {required.length > 0 && (
          <p className="flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-card px-3 text-sm font-bold tabular-nums">
            {done === required.length && <Check className="h-4 w-4 text-good" aria-hidden="true" />}
            {done}/{required.length}
            <span className="sr-only"> selesai</span>
          </p>
        )}
      </div>
      <ol className="py-2">
        {stops.map((stop, i) => (
          <StopRow key={stop.key} stop={stop} index={i} />
        ))}
      </ol>
    </section>
  );
}

interface Props {
  course: LmsCourse;
  progress: Progress;
  /** Shows only the chapter being learned. */
  preview?: boolean;
}

/** The way through a course: its lessons, the final quiz and the practical assessment, if any. */
export function LearningPath({ course, progress, preview }: Props) {
  const next = nextUp([course], progress);
  const chapters = course.modules
    .map((mod, i) => ({
      key: mod.id,
      title: mod.title,
      text: mod.description,
      look: CHAPTERS[i % CHAPTERS.length],
      stops: lessonStops(course, progress, i, next?.lesson.id),
    }))
    .filter((chapter) => chapter.stops.length > 0);
  chapters.push({
    key: "final",
    title: "Evaluasi dan penguasaan",
    text: course.assessment
      ? "Kursus selesai setelah ujian praktik lulus."
      : "Kursus selesai setelah semua latihan dan kuis akhir lulus.",
    look: "bg-mist",
    stops: finalStops(course, progress),
  });
  const shown = preview ? chapters.filter((c) => c.key === (next?.module.id ?? "final")) : chapters;
  return (
    <div className="space-y-2">
      {shown.map(({ key, ...chapter }) => (
        <Chapter key={key} {...chapter} />
      ))}
    </div>
  );
}
