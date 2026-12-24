"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Clock, Layers } from "lucide-react";
import { Container } from "@/components/layout/Container";
import {
  enrollInCourse,
  fetchLearningPaths,
  fetchUserLearningSnapshot,
  type UserLearningSnapshot,
} from "@/lib/lms/repository";
import { useAuth } from "@/lib/context/AuthContext";
import { calculateCompletionPercent } from "@/lib/gamification";
import type { LmsLearningPath } from "@/types/lms";
import { cn } from "@/lib/utils";

const ACCENT_MAP = {
  cobalt: {
    bar: "bg-cobalt",
    badge: "bg-cobalt-soft text-cobalt",
  },
  tangerine: {
    bar: "bg-tangerine",
    badge: "bg-tangerine-soft text-[#B8471C]",
  },
  lime: {
    bar: "bg-lime",
    badge: "bg-lime-soft text-[#4E6B0E]",
  },
  lavender: {
    bar: "bg-lavender",
    badge: "bg-lavender-soft text-[#543EA8]",
  },
};

export function CourseCatalogClient() {
  const { user, notify } = useAuth();
  const [paths, setPaths] = useState<LmsLearningPath[]>([]);
  const [snapshot, setSnapshot] = useState<UserLearningSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterDiff, setFilterDiff] = useState<string>("Semua");
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchLearningPaths(),
      fetchUserLearningSnapshot(user?.id ?? null),
    ]).then(([pathRes, snap]) => {
      if (!active) return;
      setPaths(pathRes.paths);
      setSnapshot(snap);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const handleEnroll = async (courseId: string, courseTitle: string) => {
    if (!user) {
      notify({
        title: "Masuk untuk mendaftar kursus",
        description: "Progres kursus tersimpan permanen saat kamu masuk akun.",
        tone: "info",
      });
      return;
    }

    setEnrollingId(courseId);
    const res = await enrollInCourse(user.id, courseId);
    setEnrollingId(null);

    if (!res.ok) {
      notify({
        title: "Gagal mendaftar kursus",
        description: res.error,
        tone: "error",
      });
      return;
    }

    notify({
      title: `Terdaftar di ${courseTitle}`,
      description: "Kamu bisa mulai belajar sekarang.",
      tone: "success",
    });

    const refreshed = await fetchUserLearningSnapshot(user.id);
    setSnapshot(refreshed);
  };

  const completedSet = new Set(snapshot?.completedLessonIds ?? []);
  const enrolledCourseIds = new Set(
    (snapshot?.enrollments ?? []).map((e) => e.course_id)
  );

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <Container>
        <div className="flex flex-col justify-between gap-6 border-b border-ivory-border pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-ink-muted">
              KATALOG KURIKULUM · LEARNING PATH → COURSE → MODULE → LESSON
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
              Jalur & Kursus BISINDO
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary sm:text-base">
              Pilih jalur belajar sesuai tahapmu. Setiap kursus disusun bertahap
              dalam modul terstruktur, demonstrasi 3D ilustratif, dan kuis
              reflektif.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["Semua", "Pemula", "Dasar", "Menengah"].map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setFilterDiff(diff)}
                className={cn(
                  "rounded-sharp border px-3.5 py-2 text-xs font-semibold transition-colors",
                  filterDiff === diff
                    ? "border-ink bg-ink text-white"
                    : "border-ivory-border bg-white text-ink-secondary hover:text-ink"
                )}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-56 animate-pulse rounded-editorial border border-ivory-border bg-white/70"
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 space-y-12">
            {paths.map((path, pathIdx) => {
              const filteredCourses = path.courses.filter(
                (c) => filterDiff === "Semua" || c.difficulty === filterDiff
              );

              if (filterDiff !== "Semua" && filteredCourses.length === 0) {
                return null;
              }

              const accent = ACCENT_MAP[path.accent];

              return (
                <section key={path.id} className="space-y-5">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "rounded-sharp px-2.5 py-0.5 font-mono text-[11px] font-semibold",
                            accent.badge
                          )}
                        >
                          Jalur 0{pathIdx + 1}
                        </span>
                        <span className="text-xs font-medium text-ink-muted">
                          {path.subtitle}
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-2xl font-bold text-ink">
                        {path.title}
                      </h2>
                      <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
                        {path.description}
                      </p>
                    </div>
                  </div>

                  {filteredCourses.length === 0 ? (
                    <div className="rounded-editorial border border-dashed border-ivory-border bg-white/60 p-6 text-sm text-ink-secondary">
                      Kursus pada jalur ini sedang dipersiapkan dan dapat
                      ditambahkan langsung melalui Panel Admin CMS.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      {filteredCourses.map((course) => {
                        const allLessons = course.modules.flatMap(
                          (m) => m.lessons
                        );
                        const completedCount = allLessons.filter((l) =>
                          completedSet.has(l.id)
                        ).length;
                        const pct = calculateCompletionPercent(
                          completedCount,
                          allLessons.length
                        );
                        const isEnrolled = enrolledCourseIds.has(course.id);
                        const isCompleted =
                          allLessons.length > 0 &&
                          completedCount === allLessons.length;

                        return (
                          <div
                            key={course.id}
                            className="flex flex-col justify-between rounded-editorial border border-ivory-border bg-white p-6 shadow-subtle"
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span
                                  className={cn(
                                    "rounded-sharp px-2.5 py-1 font-mono text-[11px] font-semibold",
                                    ACCENT_MAP[course.accent].badge
                                  )}
                                >
                                  {course.difficulty}
                                </span>
                                <div className="flex items-center gap-3 font-mono text-xs text-ink-muted">
                                  <span className="inline-flex items-center gap-1">
                                    <Layers className="h-3.5 w-3.5" />
                                    {course.modules.length} modul
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <BookOpen className="h-3.5 w-3.5" />
                                    {allLessons.length} sesi
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="h-3.5 w-3.5" />~
                                    {course.estimated_minutes} mnt
                                  </span>
                                </div>
                              </div>

                              <h3 className="mt-4 font-display text-xl font-bold text-ink">
                                {course.title}
                              </h3>
                              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                                {course.description}
                              </p>

                              {course.objectives.length > 0 && (
                                <ul className="mt-4 space-y-1.5 border-t border-ivory-border pt-4 text-xs text-ink-secondary">
                                  {course.objectives.slice(0, 3).map((obj, i) => (
                                    <li key={i} className="flex items-start gap-2">
                                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cobalt" />
                                      <span>{obj}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>

                            <div className="mt-6 border-t border-ivory-border pt-4">
                              <div className="flex items-center justify-between text-xs text-ink-secondary">
                                <span>
                                  {isCompleted
                                    ? "Kursus selesai"
                                    : isEnrolled
                                      ? `Terdaftar · ${completedCount}/${allLessons.length} selesai`
                                      : "Belum terdaftar"}
                                </span>
                                <span className="font-mono font-semibold text-ink">
                                  {pct}%
                                </span>
                              </div>
                              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ivory-deep">
                                <div
                                  className={cn(
                                    "h-full transition-all",
                                    ACCENT_MAP[course.accent].bar
                                  )}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>

                              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                                <Link
                                  href={`/kursus/${course.slug}`}
                                  className="inline-flex items-center gap-1.5 rounded-sharp bg-ink px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-cobalt"
                                >
                                  {isCompleted ? (
                                    <>
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Tinjau Kursus
                                    </>
                                  ) : isEnrolled ? (
                                    <>
                                      Lanjutkan Kursus
                                      <ArrowRight className="h-3.5 w-3.5" />
                                    </>
                                  ) : (
                                    <>
                                      Lihat Silabus
                                      <ArrowRight className="h-3.5 w-3.5" />
                                    </>
                                  )}
                                </Link>

                                {!isEnrolled && user && (
                                  <button
                                    type="button"
                                    disabled={enrollingId === course.id}
                                    onClick={() =>
                                      handleEnroll(course.id, course.title)
                                    }
                                    className="rounded-sharp border border-cobalt px-3.5 py-2.5 text-xs font-semibold text-cobalt transition-colors hover:bg-cobalt-soft disabled:opacity-50"
                                  >
                                    {enrollingId === course.id
                                      ? "Mendaftar..."
                                      : "Daftar Kursus"}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </Container>
    </div>
  );
}
