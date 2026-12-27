"use client";

import { useState } from "react";
import { CircleCheck, CircleX, RotateCcw } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ProgressBar, Unverified } from "@/components/ui/feedback";
import { HandImage, Stage } from "@/components/ui/Stage";
import { getHandPose } from "@/lib/data/handPoses";
import { cn } from "@/lib/utils";

const ROUNDS = [
  { poseId: "angka_dua", options: ["1", "2", "5"], answer: "2" },
  { poseId: "angka_lima", options: ["5", "3", "4"], answer: "5" },
  { poseId: "angka_tiga", options: ["4", "2", "3"], answer: "3" },
];

/** Three sample questions for visitors. Nothing is saved. */
export function TryQuiz({ start }: { start: string }) {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const finished = round === ROUNDS.length;
  const { poseId, options, answer } = ROUNDS[Math.min(round, ROUNDS.length - 1)];

  const pick = (option: string) => {
    setPicked(option);
    if (option === answer) setRight(right + 1);
  };

  return (
    <div className="grid overflow-hidden rounded-3xl border border-line/60 bg-card shadow-card md:grid-cols-2">
      <Stage className="h-64 rounded-none md:h-auto md:min-h-[24rem]">
        <div key={poseId} className="absolute inset-0 animate-rise">
          <HandImage poseId={poseId} />
        </div>
      </Stage>
      <div className="flex flex-col p-5 sm:p-8">
        <ProgressBar value={Math.round(((round + (picked ? 1 : 0)) / ROUNDS.length) * 100) || 0} label="Soal contoh" />
        {finished ? (
          <div className="my-auto animate-rise pt-6">
            <h3 className="text-title">
              {right} dari {ROUNDS.length} benar
            </h3>
            <p className="mt-2 text-ink-soft">Begitulah rasanya kuis di sini. Pelajaran pertama sudah menunggu.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href={start}>Buka pelajaran pertama</ButtonLink>
              <Button
                variant="secondary"
                onClick={() => {
                  setRound(0);
                  setPicked(null);
                  setRight(0);
                }}
              >
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
                Ulangi
              </Button>
            </div>
          </div>
        ) : (
          <>
            <h3 className="mt-6 text-heading">Angka berapa ini?</h3>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {options.map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => pick(option)}
                  className={cn(
                    "h-16 rounded-xl border-2 text-title transition enabled:hover:-translate-y-0.5 enabled:hover:border-accent enabled:active:scale-95",
                    picked && option === answer
                      ? "border-good bg-good-soft text-good"
                      : picked === option
                        ? "border-bad bg-bad-soft text-bad"
                        : "border-line bg-card disabled:opacity-50",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
            <div role="status" className="mt-4 min-h-20">
              {picked && (
                <div className="flex animate-rise gap-3">
                  {picked === answer ? (
                    <CircleCheck className="h-6 w-6 shrink-0 text-good" aria-hidden="true" />
                  ) : (
                    <CircleX className="h-6 w-6 shrink-0 text-bad" aria-hidden="true" />
                  )}
                  <p>
                    <strong>{picked === answer ? "Benar." : `Belum tepat, ini angka ${answer}.`}</strong>{" "}
                    {getHandPose(poseId).shortNote}
                  </p>
                </div>
              )}
            </div>
            <Button
              variant="secondary"
              className="mt-auto"
              disabled={picked === null}
              onClick={() => {
                setPicked(null);
                setRound(round + 1);
              }}
            >
              {round === ROUNDS.length - 1 ? "Lihat hasil" : "Soal berikutnya"}
            </Button>
          </>
        )}
        <Unverified className="mt-4" />
      </div>
    </div>
  );
}
