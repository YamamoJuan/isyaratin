"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Unverified } from "@/components/ui/feedback";
import { useLearning } from "@/lib/context/LearningContext";
import { SignMedia } from "@/components/ui/SignMedia";
import { LETTERS } from "@/lib/data/alphabet";
import { cn } from "@/lib/utils";

const stepFrom = (now: string, step: number) =>
  LETTERS[(LETTERS.indexOf(now) + step + LETTERS.length) % LETTERS.length];

export function AlphabetClient() {
  const [letter, setLetter] = useState("A");
  const packages = useLearning().courses.find((course) => course.slug === "abjad");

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
      <div className="mt-6 grid gap-6 md:grid-cols-[3fr_2fr] md:gap-10">
        <SignMedia
          poseId={null}
          videoUrl={`/videos/huruf_${letter.toLowerCase()}.mp4`}
          alt={`Video isyarat huruf ${letter}`}
          controls
          className="aspect-video"
        />
        <div className="flex flex-col gap-6">
          <div role="status" className="flex min-h-12 items-center gap-4">
            <p
              key={letter}
              className="flex h-20 w-20 shrink-0 animate-pop items-center justify-center rounded-3xl bg-lavender text-display"
            >
              {letter}
            </p>
            <p className="text-lg">Tonton, lalu tirukan.</p>
          </div>
          <div role="group" aria-label="Pilih huruf" className="grid grid-cols-6 gap-2">
            {LETTERS.map((option) => (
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
          {packages && <ButtonLink href={`/kursus/${packages.slug}`}>Belajar per paket</ButtonLink>}
          <Unverified what="Rekaman tim" />
        </div>
      </div>
    </div>
  );
}
