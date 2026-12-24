"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Info,
  Loader2,
  RotateCcw,
  Sparkles,
  Tag,
} from "lucide-react";
import { Container } from "@/components/layout/Container";
import { HandScene } from "@/components/3d/HandScene";
import { ContentBlockRenderer } from "@/components/learning/ContentBlockRenderer";
import { useLearning } from "@/lib/context/LearningContext";
import { useAuth } from "@/lib/context/AuthContext";
import { LESSONS } from "@/lib/data/lessons";
import { SEED_LEARNING_PATHS } from "@/lib/data/lmsSeed";
import { completeLessonRpc, fetchLearningPaths } from "@/lib/lms/repository";
import { getHandPose } from "@/lib/data/handPoses";
import type { CameraPreset, Lesson } from "@/types";
import type { LessonContentBlock } from "@/types/lms";
import { cn } from "@/lib/utils";

const CAMERA_OPTIONS: { id: CameraPreset; label: string }[] = [
  { id: "three-quarter", label: "3/4" },
  { id: "front", label: "Depan" },
  { id: "side", label: "Samping" },
  { id: "top", label: "Atas" },
];

export function LessonClient({ lesson }: { lesson: Lesson }) {
  const { completedLessonIds, completeLesson } = useLearning();
  const { user, notify } = useAuth();
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("three-quarter");
  const [resetTrigger, setResetTrigger] = useState(0);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [showLandmarks, setShowLandmarks] = useState(false);
  const [contentBlocks, setContentBlocks] = useState<LessonContentBlock[]>([]);
  const [lessonUuid, setLessonUuid] = useState<string | null>(null);
  const [savingCompletion, setSavingCompletion] = useState(false);

  useEffect(() => {
    let active = true;
    fetchLearningPaths().then(({ paths }) => {
      if (!active) return;
      const allLessons = paths
        .flatMap((p) => p.courses)
        .flatMap((c) => c.modules)
        .flatMap((m) => m.lessons);
      const matched =
        allLessons.find((l) => l.slug === lesson.id) ??
        SEED_LEARNING_PATHS.flatMap((p) => p.courses)
          .flatMap((c) => c.modules)
          .flatMap((m) => m.lessons)
          .find((l) => l.slug === lesson.id);

      if (matched) {
        setLessonUuid(matched.id);
        setContentBlocks(matched.contents ?? []);
      }
    });
    return () => {
      active = false;
    };
  }, [lesson.id]);

  const pose = getHandPose(lesson.poseId);
  const isCompleted = completedLessonIds.includes(lesson.id);

  const handleCompleteLesson = async () => {
    if (isCompleted || savingCompletion) return;

    if (user && lessonUuid) {
      setSavingCompletion(true);
      const res = await completeLessonRpc(lessonUuid, lesson.durationMinutes * 60);
      setSavingCompletion(false);

      if (!res.ok) {
        notify({
          title: "Gagal menyimpan progres",
          description: res.error ?? "Periksa koneksi internetmu lalu coba lagi.",
          tone: "error",
        });
        return;
      }

      completeLesson(lesson.id, res.xpAwarded);
      notify({
        title: res.alreadyCompleted
          ? "Pelajaran sudah tercatat selesai"
          : `Pelajaran selesai! +${res.xpAwarded} XP`,
        description: "Progres dan runtun harianmu tersimpan di akun.",
        tone: "success",
      });
      return;
    }

    completeLesson(lesson.id, lesson.xpReward);
    notify({
      title: `Pelajaran selesai (+${lesson.xpReward} XP)`,
      description: "Mode pratinjau lokal — masuk akun untuk menyimpan progres permanen.",
      tone: "info",
    });
  };

  const currentIdx = LESSONS.findIndex((l) => l.id === lesson.id);
  const prevLesson = currentIdx > 0 ? LESSONS[currentIdx - 1] : null;
  const nextLesson =
    currentIdx < LESSONS.length - 1 ? LESSONS[currentIdx + 1] : null;

  const progressPct = Math.round(((currentIdx + 1) / LESSONS.length) * 100);

  return (
    <div className="bg-ivory py-8 sm:py-12">
      <Container>
        {/* Top Breadcrumb & Lesson Progress */}
        <div className="flex flex-col justify-between gap-4 border-b border-ivory-border pb-6 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:text-cobalt"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke Dasbor
            </Link>
            <p className="mt-2 font-mono text-xs text-ink-muted">
              {lesson.moduleTitle.toUpperCase()} · SESI {lesson.order} DARI{" "}
              {LESSONS.length}
            </p>
          </div>

          <div className="w-full sm:w-64">
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span>Progres Modul</span>
              <span className="font-mono font-semibold text-ink">
                {progressPct}%
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-ivory-deep">
              <div
                className="h-full bg-cobalt transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Lesson Navigation Sidebar */}
          <aside
            className="order-2 lg:order-1 lg:col-span-3"
            aria-label="Daftar pelajaran dalam modul"
          >
            <div className="rounded-editorial border border-ivory-border bg-white p-4 lg:sticky lg:top-24">
              <p className="px-2 font-mono text-[11px] text-ink-muted">
                DAFTAR PELAJARAN
              </p>
              <nav className="mt-3 space-y-1">
                {LESSONS.map((item) => {
                  const active = item.id === lesson.id;
                  const done = completedLessonIds.includes(item.id);
                  return (
                    <Link
                      key={item.id}
                      href={`/belajar/${item.id}`}
                      className={cn(
                        "flex items-start gap-3 rounded-sharp px-3 py-2.5 text-sm transition-colors",
                        active
                          ? "bg-cobalt-soft font-semibold text-cobalt"
                          : "text-ink-secondary hover:bg-ivory hover:text-ink"
                      )}
                    >
                      <span className="mt-0.5 shrink-0">
                        {done ? (
                          <CheckCircle2
                            className="h-4 w-4 text-cobalt"
                            aria-hidden="true"
                          />
                        ) : (
                          <span className="flex h-4 w-4 items-center justify-center rounded-full border border-ivory-border font-mono text-[10px]">
                            {item.order}
                          </span>
                        )}
                      </span>
                      <span className="leading-snug">{item.title}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-4 border-t border-ivory-border pt-4">
                <Link
                  href="/kuis"
                  className="flex w-full items-center justify-center gap-1.5 rounded-sharp border border-ink/15 bg-ivory px-3 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-cobalt hover:text-cobalt"
                >
                  Uji Pemahaman di Kuis →
                </Link>
              </div>
            </div>
          </aside>

          {/* Main Content & 3D Centerpiece */}
          <div className="order-1 lg:order-2 lg:col-span-9">
            {/* Lesson Heading */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-sharp bg-cobalt-soft px-2.5 py-1 font-mono text-[11px] font-medium text-cobalt">
                    {lesson.difficulty}
                  </span>
                  <span className="font-mono text-xs text-ink-muted">
                    ~{lesson.durationMinutes} menit · +{lesson.xpReward} XP
                  </span>
                </div>
                <h1 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.025em] text-ink sm:text-4xl">
                  {lesson.title}
                </h1>
                <p className="mt-2 text-base text-ink-secondary">
                  {lesson.subtitle}
                </p>
              </div>
            </div>

            {/* 3D Hand Stage Centerpiece */}
            <div className="mt-6 overflow-hidden rounded-editorial border border-ivory-border bg-white shadow-subtle">
              {/* Interactive Camera Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ivory-border bg-ivory/70 px-4 py-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Sudut:
                  </span>
                  {CAMERA_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCameraPreset(opt.id)}
                      className={cn(
                        "rounded-sharp px-2.5 py-1 text-xs font-semibold transition-colors",
                        cameraPreset === opt.id
                          ? "bg-ink text-white"
                          : "bg-white text-ink-secondary border border-ivory-border hover:text-ink"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowAnnotations((v) => !v)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-sharp border px-2.5 py-1 text-xs font-medium transition-colors",
                      showAnnotations
                        ? "border-cobalt bg-cobalt-soft text-cobalt"
                        : "border-ivory-border bg-white text-ink-secondary hover:text-ink"
                    )}
                  >
                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                    Anotasi
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLandmarks((v) => !v)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-sharp border px-2.5 py-1 text-xs font-medium transition-colors",
                      showLandmarks
                        ? "border-cobalt bg-cobalt-soft text-cobalt"
                        : "border-ivory-border bg-white text-ink-secondary hover:text-ink"
                    )}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Landmark
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCameraPreset("three-quarter");
                      setResetTrigger((n) => n + 1);
                    }}
                    className="inline-flex items-center gap-1 rounded-sharp border border-ivory-border bg-white px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:text-ink"
                    aria-label="Reset sudut kamera 3D"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset
                  </button>
                </div>
              </div>

              {/* 3D Viewport */}
              <div className="relative h-[380px] w-full bg-gradient-to-b from-sky-tint/40 to-white sm:h-[440px]">
                <HandScene
                  pose={pose}
                  interactive={true}
                  showAnnotations={showAnnotations}
                  showLandmarks={showLandmarks}
                  cameraPreset={cameraPreset}
                  resetTrigger={resetTrigger}
                  handScale={1.08}
                />
              </div>

              {/* Illustrative Notice Footer */}
              <div className="flex flex-col justify-between gap-2 border-t border-ivory-border bg-ivory/80 px-5 py-3.5 text-xs text-ink-secondary sm:flex-row sm:items-center">
                <div className="flex items-start gap-2">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-cobalt"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold text-ink">
                      Model 3D Ilustratif:
                    </strong>{" "}
                    Visualisasi ini adalah panduan prototipe satu tangan.
                    Integrasi gerakan BISINDO terverifikasi bersama komunitas
                    Tuli disiapkan pada tahap selanjutnya.
                  </span>
                </div>
              </div>
            </div>

            {/* Structured Lesson Explanation */}
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-12">
              <div className="rounded-editorial border border-ivory-border bg-white p-6 md:col-span-7">
                <h2 className="font-display text-lg font-bold text-ink">
                  Detail Gerakan & Langkah
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {lesson.summary}
                </p>

                <ol className="mt-5 space-y-4">
                  {lesson.keyPoints.map((point, idx) => (
                    <li
                      key={point.title}
                      className="flex items-start gap-3.5 border-t border-ivory-border pt-4 first:border-t-0 first:pt-0"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sharp bg-cobalt-soft font-mono text-xs font-semibold text-cobalt">
                        0{idx + 1}
                      </span>
                      <div>
                        <p className="font-display text-sm font-bold text-ink">
                          {point.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                          {point.instruction}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="flex flex-col gap-5 md:col-span-5">
                <div className="rounded-editorial border border-ivory-border bg-white p-6">
                  <p className="font-mono text-[11px] text-ink-muted">
                    KONTEKS PENGGUNAAN
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {lesson.contextNote}
                  </p>
                </div>

                <div className="rounded-editorial bg-lime-soft border border-lime p-6">
                  <p className="font-mono text-[11px] text-[#4E6B0E]">
                    CATATAN BUDAYA BISINDO
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-ink">
                    {lesson.culturalTip}
                  </p>
                </div>
              </div>
            </div>

            {/* Multi-type Interactive Lesson Content Blocks */}
            <ContentBlockRenderer blocks={contentBlocks} />

            {/* Action & Prev/Next Bar */}
            <div className="mt-8 flex flex-col justify-between gap-4 rounded-editorial border border-ivory-border bg-white p-5 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCompleteLesson}
                  disabled={isCompleted || savingCompletion}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-sharp px-5 py-3 text-sm font-semibold transition-all",
                    isCompleted
                      ? "bg-lime text-ink cursor-default"
                      : "bg-cobalt text-white shadow-tactile-cobalt hover:bg-cobalt-electric disabled:opacity-60"
                  )}
                >
                  {savingCompletion ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  {isCompleted
                    ? "Pelajaran Selesai"
                    : savingCompletion
                      ? "Menyimpan..."
                      : `Tandai Selesai (+${lesson.xpReward} XP)`}
                </button>
                <Link
                  href="/kuis"
                  className="inline-flex items-center rounded-sharp border border-ivory-border bg-ivory px-4 py-3 text-sm font-semibold text-ink transition-colors hover:border-ink"
                >
                  Praktik di Kuis
                </Link>
              </div>

              <div className="flex items-center gap-2">
                {prevLesson && (
                  <Link
                    href={`/belajar/${prevLesson.id}`}
                    className="inline-flex items-center gap-1.5 rounded-sharp border border-ivory-border px-3.5 py-2.5 text-xs font-semibold text-ink-secondary transition-colors hover:border-ink hover:text-ink"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Sebelumnya
                  </Link>
                )}
                {nextLesson && (
                  <Link
                    href={`/belajar/${nextLesson.id}`}
                    className="inline-flex items-center gap-1.5 rounded-sharp bg-ink px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-cobalt"
                  >
                    Berikutnya
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
