"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { HandScene } from "@/components/3d/HandScene";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/feedback";
import { Stage } from "@/components/ui/Stage";
import { LETTERS, type Letter } from "@/lib/data/alphabet";
import { getHandPose } from "@/lib/data/handPoses";
import { cn } from "@/lib/utils";

const ALL = Object.keys(LETTERS) as Letter[];

const stepFrom = (now: Letter, step: number) => ALL[(ALL.indexOf(now) + step + ALL.length) % ALL.length];

export function AlphabetClient() {
  const [letter, setLetter] = useState<Letter>("A");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (step) setLetter((now) => stepFrom(now, step));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:py-12">
      <h1 className="text-title">Alfabet</h1>
      <Notice className="mt-4">Ini ilustrasi satu tangan. Alfabet BISINDO memakai dua tangan.</Notice>
      <div className="mt-6 grid gap-6 md:grid-cols-2 md:gap-12">
        <Stage className="h-64 md:h-[28rem]">
          <HandScene pose={{ ...getHandPose(`alfabet_${letter}`), accentColor: "cobalt" }} cameraPreset="front" />
        </Stage>
        <div className="flex flex-col gap-6">
          <div role="status" className="flex min-h-12 items-center gap-4">
            <p
              key={letter}
              className="flex h-20 w-20 shrink-0 animate-pop items-center justify-center rounded-3xl bg-lavender text-display"
            >
              {letter}
            </p>
            <p className="text-lg">{LETTERS[letter]}</p>
          </div>
          <div role="group" aria-label="Pilih huruf" className="grid grid-cols-6 gap-2">
            {ALL.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={option === letter}
                onClick={() => setLetter(option)}
                className={cn(
                  "h-12 rounded-xl font-bold transition active:scale-95",
                  option === letter ? "bg-accent text-white" : "bg-mist hover:bg-line",
                )}
              >
                {option}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => setLetter(stepFrom(letter, -1))}>
              <ChevronLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
              Sebelumnya
            </Button>
            <Button variant="secondary" onClick={() => setLetter(stepFrom(letter, 1))}>
              Berikutnya
              <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
            </Button>
          </div>
          <p className="text-sm text-ink-soft">Huruf lain belum tersedia.</p>
        </div>
      </div>
    </div>
  );
}
