"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  PlayCircle,
} from "lucide-react";
import { Container } from "@/components/layout/Container";
import {
  enrollInCourse,
  fetchLearningPaths,
  fetchUserLearningSnapshot,
  type UserLearningSnapshot,
} from "@/lib/lms/repository";
import { useAuth } from "@/lib/context/AuthContext";
import { calculateCompletionPercent } from "@/lib/gamification";
import type { LmsCourse } from "@/types/lms";
import { cn } from "@/lib/utils";

export function CourseDetailClient({ slug }: { slug: string }) {
  const { user, notify } = useAuth();
  const [course, setCourse] = useState<LmsCourse | null>(null);
  const [snapshot, setSnapshot] = useState<UserLearningSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchLearningPaths(),
      fetchUserLearningSnapshot(user?.id ?? null),
    ]).then(([pathRes, snap]) => {
      if (!active) return;
      const allCourses = pathRes.paths.flatMap((p) => p.courses);
      const found = allCourses.find((c) => c.slug === slug) ?? null;
      setCourse(found);
      setSnapshot(snap);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [slug, user]);

  if (loading) {
    return (
      <div className="bg-ivory py-14">
        <Container>
          <div className="h-64 animate-pulse rounded-editorial border border-ivory-border bg-white" />
        </Container>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="bg-ivory py-16">
        <Container size="narrow">
          <div className="rounded-editorial border border-ivory-border bg-white p-8 text-center">
            <h1 className="font-display text-2xl font-bold text-ink">
              Kursus tidak ditemukan
            </h1>
            <p className="mt-2 text-sm text-ink-secondary">
              Periksa kembali tautan atau jelajahi katalog kursus yang tersedia.
            </p>
            <Link
              href="/kursus"
              className="mt-6 inline-flex items-center gap-2 rounded-sharp bg-cobalt px-5 py-2.5 text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Katalog Kursus
            </Link>
          </div>
        </Container>
      </div>
    );
  }

  const completedIds = new Set(snapshot?.completedLessonIds ?? []);
  const allLessons = course.modules.flatMap((m) => m.lessons);
  const completedCount = allLessons.filter((l) => completedIds.has(l.id)).length;
  const coursePct = calculateCompletionPercent(completedCount, allLessons.length);
  const isEnrolled = (snapshot?.enrollments ?? []).some(
    (e) => e.course_id === course.id
  );

  const isModuleCompleted = (moduleId: string) => {
    const mod = course.modules.find((m) => m.id === moduleId);
    if (!mod || mod.lessons.length === 0) return true;
    return mod.lessons.every((l) => completedIds.has(l.id));
  };

  const handleEnroll = async () => {
    if (!user) {
      notify({
        title: "Silakan masuk terlebih dahulu",
        description: "Masuk agar progres pendaftaran kursusmu tersimpan.",
        tone: "info",
      });
      return;
    }
    setEnrolling(true);
    const res = await enrollInCourse(user.id, course.id);
    setEnrolling(false);
    if (!res.ok) {
      notify({ title: "Gagal mendaftar", description: res.error, tone: "error" });
      return;
    }
    notify({
      title: "Berhasil mendaftar kursus!",
      description: "Modul pertama sudah siap dipelajari.",
      tone: "success",
    });
    const refreshed = await fetchUserLearningSnapshot(user.id);
    setSnapshot(refreshed);
  };

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <Container>
        <Link
          href="/kursus"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-cobalt"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Katalog Kursus
        </Link>

        {/* Course Hero Card */}
        <div className="mt-5 grid grid-cols-1 gap-8 rounded-editorial border border-ivory-border bg-white p-7 shadow-subtle lg:grid-cols-12 sm:p-9">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-sharp bg-cobalt-soft px-2.5 py-1 font-mono text-[11px] font-semibold text-cobalt">
                {course.difficulty}
              </span>
              <span className="font-mono text-xs text-ink-muted">
                {course.modules.length} modul · {allLessons.length} pelajaran · ~
                {course.estimated_minutes} menit
              </span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-[-0.025em] text-ink sm:text-4xl">
              {course.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-base">
              {course.description}
            </p>

            {course.objectives.length > 0 && (
              <div className="mt-6">
                <p className="font-mono text-[11px] text-ink-muted">
                  TUJUAN PEMBELAJARAN
                </p>
                <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {course.objectives.map((obj, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 rounded-sharp bg-ivory p-3 text-xs text-ink"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cobalt" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between rounded-editorial border border-ivory-border bg-ivory p-6 lg:col-span-4">
            <div>
              <p className="font-mono text-[11px] text-ink-muted">
                PROGRES KURSUS
              </p>
              <p className="mt-1 font-display text-3xl font-extrabold text-ink">
                {coursePct}%
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-ivory-deep">
                <div
                  className="h-full bg-cobalt transition-all"
                  style={{ width: `${coursePct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-ink-secondary">
                {completedCount} dari {allLessons.length} pelajaran selesai
              </p>
            </div>

            <div className="mt-6 space-y-2.5">
              {!isEnrolled && user ? (
                <button
                  type="button"
                  disabled={enrolling}
                  onClick={handleEnroll}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-sharp bg-cobalt px-5 py-3 text-sm font-semibold text-white shadow-tactile-cobalt hover:bg-cobalt-electric disabled:opacity-60"
                >
                  {enrolling ? "Mendaftar..." : "Daftar Kursus Ini"}
                </button>
              ) : allLessons[0] ? (
                <Link
                  href={`/belajar/${allLessons[0].slug}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-sharp bg-cobalt px-5 py-3 text-sm font-semibold text-white shadow-tactile-cobalt hover:bg-cobalt-electric"
                >
                  {completedCount > 0 ? "Lanjutkan Belajar" : "Mulai Pelajaran 1"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {/* Ordered Modules & Lessons */}
        <div className="mt-10 space-y-6">
          {course.modules.map((mod, modIdx) => {
            const unlocked =
              !mod.unlock_after_module_id ||
              !snapshot?.isPersisted ||
              isModuleCompleted(mod.unlock_after_module_id);
            const modDoneCount = mod.lessons.filter((l) =>
              completedIds.has(l.id)
            ).length;
            const modPct = calculateCompletionPercent(
              modDoneCount,
              mod.lessons.length
            );

            return (
              <section
                key={mod.id}
                className={cn(
                  "overflow-hidden rounded-editorial border bg-white",
                  unlocked
                    ? "border-ivory-border"
                    : "border-dashed border-ivory-border opacity-80"
                )}
              >
                <div className="flex flex-col justify-between gap-4 border-b border-ivory-border bg-ivory/60 px-6 py-5 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-ink-muted">
                        MODUL 0{modIdx + 1}
                      </span>
                      {!unlocked && (
                        <span className="inline-flex items-center gap-1 rounded-sharp bg-ivory-deep px-2 py-0.5 font-mono text-[10px] text-ink-secondary">
                          <Lock className="h-3 w-3" />
                          Selesaikan modul sebelumnya
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1 font-display text-lg font-bold text-ink">
                      {mod.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {mod.description}
                    </p>
                  </div>

                  <div className="w-full sm:w-44">
                    <div className="flex items-center justify-between text-xs text-ink-secondary">
                      <span>
                        {modDoneCount}/{mod.lessons.length} sesi
                      </span>
                      <span className="font-mono font-semibold text-ink">
                        {modPct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-ivory-deep">
                      <div
                        className="h-full bg-cobalt"
                        style={{ width: `${modPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-ivory-border">
                  {mod.lessons.length === 0 ? (
                    <p className="px-6 py-5 text-xs text-ink-muted">
                      Belum ada pelajaran dipublikasikan di modul ini.
                    </p>
                  ) : (
                    mod.lessons.map((lesson) => {
                      const done = completedIds.has(lesson.id);
                      return (
                        <div
                          key={lesson.id}
                          className="flex flex-col justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-start gap-3.5">
                            <span className="mt-0.5 shrink-0">
                              {done ? (
                                <CheckCircle2 className="h-5 w-5 text-cobalt" />
                              ) : unlocked ? (
                                <PlayCircle className="h-5 w-5 text-ink-secondary" />
                              ) : (
                                <Lock className="h-5 w-5 text-ink-muted" />
                              )}
                            </span>
                            <div>
                              <p className="font-display text-sm font-bold text-ink">
                                {lesson.title}
                              </p>
                              <p className="mt-0.5 text-xs text-ink-secondary">
                                {lesson.subtitle}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 self-end sm:self-center">
                            <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-muted">
                              <Clock className="h-3.5 w-3.5" />
                              {lesson.duration_minutes} mnt · +{lesson.xp_reward}{" "}
                              XP
                            </span>
                            {unlocked ? (
                              <Link
                                href={`/belajar/${lesson.slug}`}
                                className={cn(
                                  "rounded-sharp px-3.5 py-2 text-xs font-semibold transition-colors",
                                  done
                                    ? "border border-ivory-border bg-ivory text-ink hover:border-cobalt"
                                    : "bg-ink text-white hover:bg-cobalt"
                                )}
                              >
                                {done ? "Ulangi" : "Buka Sesi"}
                              </Link>
                            ) : (
                              <span className="rounded-sharp bg-ivory px-3 py-2 text-xs font-medium text-ink-muted">
                                Terkunci
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </Container>
    </div>
  );
}
