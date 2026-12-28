"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { SignCamera } from "@/components/practice/SignCamera";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/feedback";
import { HandImage, Stage } from "@/components/ui/Stage";
import type { ShapeLabel } from "@/lib/gesture/handshape";
import { cn } from "@/lib/utils";

const TARGETS: { label: ShapeLabel; name: string; poseId: string }[] = [
  { label: "ANGKA_1", name: "Angka 1", poseId: "angka_satu" },
  { label: "ANGKA_2", name: "Angka 2", poseId: "angka_dua" },
  { label: "ANGKA_3", name: "Angka 3", poseId: "angka_tiga" },
  { label: "ANGKA_4", name: "Angka 4", poseId: "angka_empat" },
  { label: "ANGKA_5", name: "Angka 5", poseId: "angka_lima" },
];

export function PracticeClient() {
  const [index, setIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [held, setHeld] = useState(false);
  const pickerRef = useRef<HTMLFieldSetElement>(null);

  const nextRef = useRef<HTMLDivElement>(null);

  // Below an upright phone picture the next step can be out of view.
  useEffect(() => {
    if (held) nextRef.current?.scrollIntoView({ block: "nearest" });
  }, [held]);

  const target = TARGETS[index];
  const next = (index + 1) % TARGETS.length;

  const practise = (i: number) => {
    setIndex(i);
    setAttempt(attempt + 1);
    setHeld(false);
    // The button that was pressed disappears; keyboard users continue at the target.
    pickerRef.current?.querySelectorAll("input")[i].focus({ preventScroll: true });
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-4 sm:py-12">
      <h1 className="text-title">Praktik kamera</h1>

      <div className="mt-3 grid gap-4 sm:mt-6 md:grid-cols-[12rem_1fr] md:gap-10">
        <fieldset ref={pickerRef} className="min-w-0">
          <legend className="sr-only">Pilih angka</legend>
          <div className="grid grid-cols-5 gap-2 md:grid-cols-1 md:gap-3">
            {TARGETS.map((option, i) => (
              <label
                key={option.label}
                className={cn(
                  "relative flex cursor-pointer flex-col items-center rounded-xl border p-1 font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary md:flex-row md:gap-3 md:p-2",
                  i === index ? "border-primary bg-primary-soft" : "border-line hover:bg-mist"
                )}
              >
                <Stage className="aspect-square w-full rounded-lg md:w-16">
                  <HandImage poseId={option.poseId} className="scale-100" priority />
                </Stage>
                <span className="hidden md:inline">{option.name}</span>
                <span aria-hidden="true" className="md:hidden">
                  {i + 1}
                </span>
                <input
                  type="radio"
                  name="target"
                  aria-label={option.name}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  checked={i === index}
                  onChange={() => practise(i)}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex min-w-0 flex-col gap-3">
          <SignCamera target={target} attempt={attempt} onHeld={() => setHeld(true)} />
          {held && (
            <div ref={nextRef} className="flex scroll-mb-20 flex-wrap gap-2 sm:justify-center">
              <Button onClick={() => practise(next)} className="grow px-4 sm:grow-0">
                {next === 0 ? "Kembali ke" : "Lanjut ke"} {TARGETS[next].name}
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Button>
              <Button variant="secondary" onClick={() => practise(index)} className="grow px-4 sm:grow-0">
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
                Ulangi
              </Button>
            </div>
          )}
          <Notice role="note" className="mt-3">
            Bentuk jarimu dibandingkan dengan video tim kami. Pemeriksaan ini belum diverifikasi guru BISINDO, bisa keliru, dan
            tidak memberi XP. Video dan titik tanganmu tetap di perangkat ini.
          </Notice>
        </div>
      </div>
    </div>
  );
}
