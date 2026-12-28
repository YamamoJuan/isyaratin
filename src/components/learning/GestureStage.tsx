"use client";

import { useRef, useState } from "react";
import { ArrowRight, Check, Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { FocusShell } from "@/components/layout/FocusShell";
import { PracticeNote } from "@/components/practice/PracticeNote";
import { SignCamera } from "@/components/practice/SignCamera";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/feedback";
import { SignMedia } from "@/components/ui/SignMedia";
import { StepHeading } from "@/components/ui/StepHeading";
import { skipSign, type CameraSign } from "@/lib/lessonFlow";
import { youTubeClip } from "@/lib/signVideo";
import { cn } from "@/lib/utils";

interface Props {
  signs: CameraSign[];
  close: { href: string; label: string };
  above: React.ReactNode;
  /** The part of the progress bar this stage fills, from 0 to 100. */
  from: number;
  to: number;
  onDone: () => void;
}

/**
 * The signs of the lesson's cards, made in front of the camera one by one: checked where the app can, otherwise compared
 * by the learner. Every sign can be skipped; nothing is stored.
 */
export function GestureStage({ signs, close, above, from, to, onDone }: Props) {
  const [round, setRound] = useState(signs);
  const [at, setAt] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [held, setHeld] = useState(false);
  const [large, setLarge] = useState(false);
  const placeRef = useRef<HTMLDivElement>(null);

  const sign = round[at];
  const repeating = at >= signs.length;
  const next = round[at + 1];

  const show = (index: number) => {
    setAt(index);
    setAttempt(attempt + 1);
    setHeld(false);
    // The button that was pressed disappears; keyboard users continue at the sign.
    placeRef.current?.focus({ preventScroll: true });
  };
  const skip = () => {
    const rest = skipSign(round, at);
    if (at === rest.length - 1) return onDone();
    setRound(rest);
    show(at + 1);
  };

  const checked = sign.label !== null;
  // YouTube's player needs room, and its own buttons cannot sit inside another one.
  const clip = youTubeClip(sign.videoUrl) !== null;
  const goOn = () => (next ? show(at + 1) : onDone());

  const example = (
    <SignMedia
      poseId={null}
      videoUrl={sign.videoUrl}
      alt={`Contoh ${sign.name}`}
      controls={large}
      className={cn("aspect-video", !large && "rounded-xl")}
    />
  );
  const Resize = large ? Minimize2 : Maximize2;
  const heading = (
    <div className="min-w-0">
      {/* No key: focus on every new sign would scroll the camera's feedback off a phone's screen. */}
      <StepHeading className="text-heading md:text-title">Tirukan {clip ? `“${sign.name}”` : sign.name}</StepHeading>
      <p className="text-sm font-semibold text-ink-soft">
        {repeating ? `Sekali lagi, ${at - signs.length + 1} dari ${round.length - signs.length}` : `Gerakan ${at + 1} dari ${signs.length}`}
      </p>
      {!checked && <p className="text-sm">Tidak diperiksa otomatis, bandingkan sendiri.</p>}
    </div>
  );

  return (
    <FocusShell
      close={close}
      above={above}
      progress={from + ((to - from) * at) / round.length}
      action={
        <div className="flex gap-3 sm:justify-center">
          {!checked ? (
            <>
              <Button variant="secondary" className="flex-1 whitespace-nowrap px-3 sm:max-w-52" onClick={skip}>
                {repeating ? "Lewati" : "Ulangi nanti"}
              </Button>
              <Button className="flex-1 whitespace-nowrap px-3 sm:max-w-52" onClick={goOn}>
                <Check className="h-5 w-5" aria-hidden="true" />
                Sudah mirip
              </Button>
            </>
          ) : held ? (
            <>
              <Button variant="secondary" className="px-4" onClick={() => show(at)}>
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
                Ulangi
              </Button>
              <Button className="flex-1 px-4 sm:max-w-sm" onClick={goOn}>
                {next ? `Lanjut ke ${next.name}` : "Selesai, lanjut"}
                <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" className="flex-1 px-3 sm:max-w-52" onClick={skip}>
                Lewati
              </Button>
              {/* Without a camera, skipping sign by sign twice would be a chore. */}
              <Button variant="quiet" className="flex-1 whitespace-nowrap px-3 sm:max-w-52" onClick={onDone}>
                Lewati semua
              </Button>
            </>
          )}
        </div>
      }
    >
      <div
        ref={placeRef}
        tabIndex={-1}
        role="group"
        aria-label={`Tirukan ${sign.name}`}
        className={cn("grid gap-4 outline-none md:gap-6", clip ? "md:grid-cols-2" : "md:grid-cols-[14rem_1fr]")}
      >
        {clip ? (
          <div className="flex flex-col gap-3">
            {heading}
            {example}
          </div>
        ) : (
          <div
            className={cn(
              "flex gap-3",
              large ? "flex-col md:col-span-2" : "items-center justify-between md:flex-col md:items-stretch md:justify-start"
            )}
          >
            {heading}
            {large && <div className="mx-auto w-full max-w-xl">{example}</div>}
            <button
              type="button"
              aria-expanded={large}
              onClick={() => setLarge(!large)}
              className={cn(
                "text-sm font-semibold text-primary",
                large ? "flex min-h-11 items-center justify-center gap-2" : "w-36 shrink-0 md:w-full"
              )}
            >
              {!large && example}
              <span className={cn("flex items-center justify-center gap-1", !large && "mt-1")}>
                <Resize className="h-4 w-4" aria-hidden="true" />
                {large ? "Kecilkan contoh" : "Besarkan contoh"}
              </span>
            </button>
          </div>
        )}
        <div className={cn("flex min-w-0 flex-col gap-3", large && !clip && "md:col-span-2")}>
          <SignCamera
            target={sign}
            attempt={attempt}
            detect={signs.some(({ label }) => label !== null)}
            onHeld={() => setHeld(true)}
          />
          {checked ? (
            <PracticeNote />
          ) : (
            <Notice role="note">
              Contohnya belum diverifikasi guru BISINDO. Gambar kameramu tetap di perangkat ini, dan latihan ini tidak memberi XP.
            </Notice>
          )}
        </div>
      </div>
    </FocusShell>
  );
}
