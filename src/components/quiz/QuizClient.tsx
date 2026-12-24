"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Container } from "@/components/layout/Container";
import { HandScene } from "@/components/3d/HandScene";
import { QUIZ_QUESTIONS } from "@/lib/data/quiz";
import { getHandPose } from "@/lib/data/handPoses";
import { useLearning } from "@/lib/context/LearningContext";
import { cn } from "@/lib/utils";

export function QuizClient() {
  const { addXp } = useLearning();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [previewPoseId, setPreviewPoseId] = useState<string>(
    QUIZ_QUESTIONS[0].options[0].poseId
  );
  const [submitted, setSubmitted] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);
  const [finished, setFinished] = useState(false);

  const question = QUIZ_QUESTIONS[currentIndex];
  const isCorrect = submitted && selectedOptionId === question.correctOptionId;
  const progressPct = Math.round(
    ((currentIndex + (submitted ? 1 : 0)) / QUIZ_QUESTIONS.length) * 100
  );

  const handleSelectOption = (optionId: string, poseId: string) => {
    if (submitted) return;
    setSelectedOptionId(optionId);
    setPreviewPoseId(poseId);
  };

  const handleSubmitAnswer = () => {
    if (!selectedOptionId || submitted) return;
    setSubmitted(true);
    if (selectedOptionId === question.correctOptionId) {
      setCorrectCount((c) => c + 1);
      setEarnedXp((x) => x + question.xpReward);
      addXp(question.xpReward);
    }
  };

  const handleNext = () => {
    if (currentIndex < QUIZ_QUESTIONS.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setSelectedOptionId(null);
      setSubmitted(false);
      setPreviewPoseId(QUIZ_QUESTIONS[nextIdx].options[0].poseId);
    } else {
      setFinished(true);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setSubmitted(false);
    setCorrectCount(0);
    setEarnedXp(0);
    setFinished(false);
    setPreviewPoseId(QUIZ_QUESTIONS[0].options[0].poseId);
  };

  if (finished) {
    const accuracy = Math.round((correctCount / QUIZ_QUESTIONS.length) * 100);
    return (
      <div className="bg-ivory py-14 sm:py-20">
        <Container size="narrow">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="overflow-hidden rounded-editorial border border-ivory-border bg-white shadow-subtle"
          >
            <div className="bg-cobalt p-8 text-white sm:p-10">
              <span className="inline-flex items-center gap-1.5 rounded-sharp bg-white/15 px-3 py-1 font-mono text-xs text-sky-soft">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                SESI KUIS SELESAI
              </span>
              <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Kerja bagus! Terus pertajam kepekaan visualmu.
              </h1>
              <p className="mt-2 text-sm text-white/85">
                Kamu telah menyelesaikan seluruh soal latihan pada sesi ini.
              </p>
            </div>

            <div className="p-8 sm:p-10">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-sharp border border-ivory-border bg-ivory p-4">
                  <p className="font-mono text-[11px] text-ink-muted">
                    JAWABAN BENAR
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">
                    {correctCount} / {QUIZ_QUESTIONS.length}
                  </p>
                </div>
                <div className="rounded-sharp border border-ivory-border bg-ivory p-4">
                  <p className="font-mono text-[11px] text-ink-muted">AKURASI</p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">
                    {accuracy}%
                  </p>
                </div>
                <div className="rounded-sharp border border-cobalt/20 bg-cobalt-soft p-4">
                  <p className="font-mono text-[11px] text-cobalt">
                    XP DIPEROLEH
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-cobalt">
                    +{earnedXp} XP
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-2 rounded-sharp bg-cobalt px-5 py-3 text-sm font-semibold text-white shadow-tactile-cobalt transition-colors hover:bg-cobalt-electric"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Ulangi Kuis
                </button>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-sharp border border-ivory-border bg-white px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-ink"
                >
                  Kembali ke Dasbor
                </Link>
              </div>
            </div>
          </motion.div>
        </Container>
      </div>
    );
  }

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <Container>
        {/* Top Progress Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-ivory-border pb-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-xs text-ink-muted">
              KUIS INTERAKTIF · PERTANYAAN {currentIndex + 1} DARI{" "}
              {QUIZ_QUESTIONS.length}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
              {question.prompt}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="shrink-0 whitespace-nowrap rounded-sharp border border-cobalt/20 bg-cobalt-soft px-3 py-1.5 font-mono text-xs font-semibold text-cobalt">
              Sesi ini: +{earnedXp} XP
            </span>
            <div className="w-32 sm:w-44">
              <div className="h-2 w-full overflow-hidden rounded-full bg-ivory-deep">
                <div
                  className="h-full bg-cobalt transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Question & Options */}
          <div className="lg:col-span-7">
            <div className="rounded-editorial border border-ivory-border bg-white p-6">
              <p className="font-mono text-[11px] text-ink-muted">
                KOSAKATA TARGET
              </p>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-3xl font-extrabold text-cobalt">
                  {question.targetWord}
                </p>
                <span className="text-xs text-ink-secondary">
                  {question.context}
                </span>
              </div>
            </div>

            {/* Answer Choices */}
            <div
              className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2"
              role="radiogroup"
              aria-label="Pilihan gerakan"
            >
              {question.options.map((opt, idx) => {
                const isSelected = selectedOptionId === opt.id;
                const isRightOption = opt.id === question.correctOptionId;

                let stateClasses =
                  "border-ivory-border bg-white hover:border-ink/40";
                if (submitted) {
                  if (isRightOption) {
                    stateClasses = "border-[#7AA61C] bg-lime-soft";
                  } else if (isSelected && !isRightOption) {
                    stateClasses = "border-tangerine bg-tangerine-soft";
                  } else {
                    stateClasses = "border-ivory-border bg-white/60 opacity-65";
                  }
                } else if (isSelected) {
                  stateClasses = "border-cobalt bg-cobalt-soft/60 ring-1 ring-cobalt";
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={submitted}
                    onClick={() => handleSelectOption(opt.id, opt.poseId)}
                    onMouseEnter={() => {
                      if (!submitted) setPreviewPoseId(opt.poseId);
                    }}
                    className={cn(
                      "flex flex-col justify-between rounded-editorial border p-5 text-left transition-all",
                      stateClasses
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-ink-muted">
                        OPSI 0{idx + 1}
                      </span>
                      {submitted && isRightOption && (
                        <CheckCircle2 className="h-4 w-4 text-[#4E6B0E]" />
                      )}
                      {submitted && isSelected && !isRightOption && (
                        <XCircle className="h-4 w-4 text-[#C24518]" />
                      )}
                    </div>
                    <div className="mt-3">
                      <p className="font-display text-base font-bold text-ink">
                        {opt.label}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                        {opt.sublabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Feedback Banner */}
            <AnimatePresence mode="wait">
              {submitted && (
                <motion.div
                  key="feedback"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={cn(
                    "mt-5 rounded-editorial border p-5",
                    isCorrect
                      ? "border-[#8AB525] bg-lime-soft text-ink"
                      : "border-tangerine bg-tangerine-soft text-ink"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold">
                      {isCorrect
                        ? `Tepat sekali! +${question.xpReward} XP`
                        : "Belum tepat — mari perhatikan polanya"}
                    </p>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    {question.explanation}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Action Buttons */}
            <div className="mt-6 flex items-center gap-3">
              {!submitted ? (
                <button
                  type="button"
                  disabled={!selectedOptionId}
                  onClick={handleSubmitAnswer}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-sharp px-6 py-3.5 text-sm font-semibold transition-all",
                    selectedOptionId
                      ? "bg-cobalt text-white shadow-tactile-cobalt hover:bg-cobalt-electric"
                      : "bg-ivory-deep text-ink-muted cursor-not-allowed"
                  )}
                >
                  Periksa Jawaban
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 rounded-sharp bg-ink px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-cobalt"
                >
                  {currentIndex < QUIZ_QUESTIONS.length - 1
                    ? "Pertanyaan Berikutnya"
                    : "Lihat Ringkasan Hasil"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Right Live 3D Pose Inspector for Selected/Hovered Option */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-editorial border border-ivory-border bg-white shadow-subtle lg:sticky lg:top-24">
              <div className="flex items-center justify-between border-b border-ivory-border px-5 py-3.5">
                <span className="font-mono text-xs text-ink-muted">
                  PRATINJAU 3D OPSI
                </span>
                <span className="text-xs font-medium text-ink-secondary">
                  Arahkan kursor atau pilih opsi
                </span>
              </div>
              <div className="h-[340px] w-full bg-ivory/60 sm:h-[380px]">
                <HandScene
                  pose={getHandPose(previewPoseId)}
                  interactive={true}
                  showLandmarks={false}
                  cameraPreset="front"
                  handScale={1.04}
                />
              </div>
              <div className="border-t border-ivory-border bg-white px-5 py-3.5 text-xs text-ink-secondary">
                Putar model tangan 3D untuk membandingkan posisi ibu jari dan
                kelengkungan tiap ruas jari sebelum mengunci jawabanmu.
              </div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
