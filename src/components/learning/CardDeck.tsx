"use client";

import { useState } from "react";
import { Check, ChevronLeft, RefreshCw, RotateCw } from "lucide-react";
import { AnswerTrack } from "@/components/quiz/ScoreSummary";
import { FocusShell } from "@/components/layout/FocusShell";
import { Button } from "@/components/ui/Button";
import { Unverified } from "@/components/ui/feedback";
import { SignMedia } from "@/components/ui/SignMedia";
import { StepHeading } from "@/components/ui/StepHeading";
import { useAuth } from "@/lib/context/AuthContext";
import { useLearning } from "@/lib/context/LearningContext";
import { youTubeClip } from "@/lib/signVideo";
import type { LearningCard } from "@/types/lms";
import { cn } from "@/lib/utils";

const FACE = "flip-face absolute inset-0 flex flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-card";

interface Props {
  cards: LearningCard[];
  close: { href: string; label: string };
  /** The part of the progress bar this deck fills, from 0 to 100. */
  from?: number;
  to?: number;
  /** Where the learner is in the lesson around these cards. */
  above?: React.ReactNode;
  onDone: (understood: number) => void;
}

/** One card at a time: remember, turn it over, then say whether it was known. */
export function CardDeck({ cards, close, from = 0, to = 100, above, onDone }: Props) {
  const { reviewCard } = useLearning();
  const { notify } = useAuth();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Record<string, boolean>>({});
  const card = cards[index];
  // YouTube's player has its own buttons and shows the sentence, so it cannot be the front of a card that turns.
  const clip = youTubeClip(card.video_url) !== null;
  const understoodSoFar = Object.values(known).filter(Boolean).length;

  const go = (next: number) => {
    setIndex(next);
    setFlipped(false);
  };
  const judge = (understood: boolean) => {
    const all = { ...known, [card.id]: understood };
    setKnown(all);
    reviewCard(card.id, understood).catch((error) => {
      console.error("Card review was not saved:", error);
      notify({ title: "Kartu ini belum tersimpan. Periksa koneksimu.", tone: "error" });
    });
    if (index < cards.length - 1) go(index + 1);
    else onDone(Object.values(all).filter(Boolean).length);
  };

  return (
    <FocusShell
      close={close}
      above={above}
      progress={from + ((to - from) * index) / cards.length}
      action={
        <div className="flex gap-3 sm:justify-center">
          {flipped ? (
            <>
              <Button variant="secondary" className="flex-1 whitespace-nowrap px-3 sm:max-w-52" onClick={() => judge(false)}>
                <RefreshCw className="h-5 w-5" aria-hidden="true" />
                Ulangi nanti
              </Button>
              <Button className="flex-1 whitespace-nowrap px-3 sm:max-w-52" onClick={() => judge(true)}>
                <Check className="h-5 w-5" aria-hidden="true" />
                Sudah paham
              </Button>
            </>
          ) : (
            <Button className="flex-1 sm:max-w-sm" onClick={() => setFlipped(true)}>
              <RotateCw className="h-5 w-5" aria-hidden="true" />
              {clip ? "Lihat artinya" : "Balik kartu"}
            </Button>
          )}
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <div className="flex min-h-11 items-center justify-between">
          <StepHeading key={card.id} className="font-semibold">
            Kartu {index + 1} dari {cards.length}
          </StepHeading>
          {index > 0 && (
            <button
              type="button"
              onClick={() => go(index - 1)}
              className="flex min-h-11 items-center gap-1 rounded-xl px-2 font-semibold text-ink-soft hover:text-ink"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              Sebelumnya
            </button>
          )}
        </div>
        <AnswerTrack results={cards.slice(0, index).map((c) => known[c.id])} total={cards.length} />
        {index > 0 && (
          <p className="mt-2 text-sm text-ink-soft">
            {understoodSoFar} paham, {Object.keys(known).length - understoodSoFar} perlu diulang
          </p>
        )}
        {/* A new element per card, so the next one does not turn back and show its answer. */}
        {clip && (
          <div key={card.id} className="mt-4 animate-rise">
            <SignMedia poseId={null} videoUrl={card.video_url} alt={card.term} />
            <div className={cn("mt-4 rounded-3xl p-5 transition-colors", flipped ? "bg-lime-soft" : "bg-lavender-soft")}>
              <p className="text-heading">{card.term}</p>
              <p className="mt-1">{flipped ? card.meaning : "Kapan kalimat ini dipakai?"}</p>
              {flipped && card.note && <p className="mt-2 text-sm text-ink-soft">{card.note}</p>}
            </div>
          </div>
        )}
        {!clip && (
          <div key={card.id} className="flip mt-4 animate-rise">
            <button
              type="button"
              onClick={() => setFlipped(!flipped)}
              aria-label={flipped ? "Lihat sisi depan" : "Lihat sisi belakang"}
              aria-describedby="card-face"
              className={cn("relative block h-[46dvh] min-h-72 w-full rounded-3xl", flipped && "flip-back")}
            >
              <span className={FACE} aria-hidden="true">
                {card.pose_id || card.video_url ? (
                  <>
                    <SignMedia poseId={card.pose_id} videoUrl={card.video_url} alt="" className="min-h-0 flex-1 rounded-none" />
                    <span className="p-4 font-semibold">{card.video_url ? "Isyarat apa ini?" : "Apa yang kamu ingat tentang bentuk ini?"}</span>
                  </>
                ) : (
                  <span className="flex flex-1 flex-col items-center justify-center bg-lavender-soft p-6 text-center">
                    <span className="text-display">{card.term}</span>
                    <span className="mt-3 text-ink-soft">Apa artinya?</span>
                  </span>
                )}
              </span>
              <span
                className={cn(FACE, "flip-back items-center justify-center bg-lime-soft p-6 text-center")}
                aria-hidden="true"
              >
                <span className="text-title">{card.term}</span>
                <span className="mt-3 text-lg">{card.meaning}</span>
                {card.note && <span className="mt-4 text-sm text-ink-soft">{card.note}</span>}
              </span>
            </button>
          </div>
        )}
        <p id="card-face" role="status" className="sr-only">
          {flipped ? `${card.term}: ${card.meaning}. ${card.note}` : !clip && (card.pose_id || card.video_url) ? "Gambar tangan" : card.term}
        </p>
        <Unverified what="Materi contoh" className="mt-4 text-center" />
      </div>
    </FocusShell>
  );
}
