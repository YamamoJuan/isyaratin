"use client";

import { useState } from "react";
import { CardDeck } from "@/components/learning/CardDeck";
import { WhenReady } from "@/components/learning/WhenReady";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Confetti } from "@/components/ui/Celebration";
import { Message } from "@/components/ui/feedback";
import { cardsToReview } from "@/lib/learning";
import type { LearningCard } from "@/types/lms";

/** As many cards as fit in a few minutes. */
const ROUND = 12;

export function ReviewPage() {
  return (
    <WhenReady>
      {({ courses, progress }) => <Review cards={cardsToReview(courses, progress).slice(0, ROUND)} />}
    </WhenReady>
  );
}

function Review({ cards }: { cards: LearningCard[] }) {
  // Kept for the whole round: judging a card changes the order of the next one.
  const [round, setRound] = useState(cards);
  const [understood, setUnderstood] = useState<number | null>(null);

  if (round.length === 0) {
    return (
      <Message title="Belum ada kartu" text="Kartu dari pelajaran yang sudah kamu selesaikan muncul di sini.">
        <ButtonLink href="/dashboard">Mulai belajar</ButtonLink>
      </Message>
    );
  }
  if (understood !== null) {
    return (
      <Message
        title={`${understood} dari ${round.length} kartu sudah kamu pahami`}
        text={understood < round.length ? "Kartu yang belum kamu pahami muncul lebih dulu di ulasan berikutnya." : "Semua kartu di putaran ini sudah kamu pahami."}
      >
        {understood === round.length && <Confetti />}
        <ButtonLink href="/dashboard">Selesai</ButtonLink>
        <Button
          variant="secondary"
          onClick={() => {
            setRound(cards);
            setUnderstood(null);
          }}
        >
          Ulas lagi
        </Button>
      </Message>
    );
  }
  return <CardDeck cards={round} close={{ href: "/dashboard", label: "Tutup kartu" }} onDone={setUnderstood} />;
}
