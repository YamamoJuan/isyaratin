"use client";

import React, { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import type { LessonContentBlock } from "@/types/lms";
import { HandScene } from "@/components/3d/HandScene";
import { getHandPose } from "@/lib/data/handPoses";
import { cn } from "@/lib/utils";

interface ContentBlockRendererProps {
  blocks: LessonContentBlock[];
}

function TrueFalseBlock({ block }: { block: LessonContentBlock }) {
  const statement = String(block.payload.statement ?? "");
  const correctAnswer = Boolean(block.payload.correctAnswer);
  const explanation = String(block.payload.explanation ?? "");
  const [selected, setSelected] = useState<boolean | null>(null);

  const isCorrect = selected !== null && selected === correctAnswer;

  return (
    <div className="rounded-editorial border border-ivory-border bg-white p-6">
      <p className="font-mono text-[11px] text-cobalt">BENAR ATAU SALAH</p>
      <h3 className="mt-1 font-display text-base font-bold text-ink">
        {block.title || "Cek Pemahaman"}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
        {statement}
      </p>

      <div className="mt-4 flex flex-wrap gap-2.5">
        {[
          { value: true, label: "Benar" },
          { value: false, label: "Salah" },
        ].map((opt) => (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => setSelected(opt.value)}
            className={cn(
              "rounded-sharp border px-4 py-2 text-xs font-semibold transition-colors",
              selected === opt.value
                ? opt.value === correctAnswer
                  ? "border-[#8AB525] bg-lime-soft text-ink"
                  : "border-tangerine bg-tangerine-soft text-ink"
                : "border-ivory-border bg-ivory text-ink hover:border-ink"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {selected !== null && (
        <div
          className={cn(
            "mt-4 flex items-start gap-2 rounded-sharp border p-3.5 text-xs",
            isCorrect
              ? "border-[#8AB525] bg-lime-soft text-ink"
              : "border-tangerine bg-tangerine-soft text-ink"
          )}
        >
          {isCorrect ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4E6B0E]" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C24518]" />
          )}
          <p className="leading-relaxed">{explanation}</p>
        </div>
      )}
    </div>
  );
}

function PracticeChecklistBlock({ block }: { block: LessonContentBlock }) {
  const checklist = Array.isArray(block.payload.checklist)
    ? (block.payload.checklist as string[])
    : [];
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  return (
    <div className="rounded-editorial border border-ivory-border bg-white p-6">
      <p className="font-mono text-[11px] text-ink-muted">AKTIVITAS PRAKTIK</p>
      <h3 className="mt-1 font-display text-base font-bold text-ink">
        {block.title || "Latihan Mandiri"}
      </h3>
      <ul className="mt-4 space-y-2.5">
        {checklist.map((item, idx) => (
          <li key={idx}>
            <label className="flex cursor-pointer items-start gap-3 rounded-sharp border border-ivory-border bg-ivory/60 p-3 text-xs text-ink transition-colors hover:bg-ivory">
              <input
                type="checkbox"
                checked={Boolean(checked[idx])}
                onChange={() =>
                  setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))
                }
                className="mt-0.5 h-4 w-4 rounded border-ivory-border text-cobalt focus:ring-cobalt"
              />
              <span
                className={cn(
                  "leading-relaxed",
                  checked[idx] && "line-through text-ink-muted"
                )}
              >
                {item}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MatchingBlock({ block }: { block: LessonContentBlock }) {
  const pairs = Array.isArray(block.payload.pairs)
    ? (block.payload.pairs as { left: string; right: string }[])
    : [];
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="rounded-editorial border border-ivory-border bg-white p-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] text-ink-muted">
            LATIHAN PENCOCOKAN
          </p>
          <h3 className="mt-1 font-display text-base font-bold text-ink">
            {block.title || "Cocokkan Konteks & Gestur"}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setRevealed((v) => !v)}
          className="rounded-sharp border border-ivory-border bg-ivory px-3 py-1.5 text-xs font-semibold text-ink hover:border-cobalt hover:text-cobalt"
        >
          {revealed ? "Sembunyikan Pasangan" : "Tampilkan Pasangan"}
        </button>
      </div>

      <div className="mt-4 space-y-2.5">
        {pairs.map((pair, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 gap-2 rounded-sharp border border-ivory-border bg-ivory/60 p-3 text-xs sm:grid-cols-2"
          >
            <span className="font-semibold text-ink">{pair.left}</span>
            <span
              className={cn(
                "text-ink-secondary transition-opacity",
                revealed ? "opacity-100 text-cobalt font-medium" : "opacity-35"
              )}
            >
              {revealed ? `→ ${pair.right}` : "Klik 'Tampilkan Pasangan' untuk memeriksa"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContentBlockRenderer({ blocks }: ContentBlockRendererProps) {
  if (!blocks || blocks.length === 0) return null;

  return (
    <div className="mt-6 space-y-5">
      {blocks.map((block) => {
        switch (block.content_type) {
          case "text":
            return (
              <div
                key={block.id}
                className="rounded-editorial border border-ivory-border bg-white p-6"
              >
                <p className="font-mono text-[11px] text-ink-muted">
                  MATERI BACAAN
                </p>
                {block.title && (
                  <h3 className="mt-1 font-display text-base font-bold text-ink">
                    {block.title}
                  </h3>
                )}
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {String(block.payload.body ?? "")}
                </p>
              </div>
            );

          case "gesture_3d": {
            const poseId = String(block.payload.poseId ?? "halo");
            return (
              <div
                key={block.id}
                className="overflow-hidden rounded-editorial border border-ivory-border bg-white"
              >
                <div className="border-b border-ivory-border px-5 py-3">
                  <p className="font-display text-sm font-bold text-ink">
                    {block.title || "Demonstrasi 3D Tambahan"}
                  </p>
                </div>
                <div className="h-[300px] w-full bg-ivory/60">
                  <HandScene pose={getHandPose(poseId)} interactive={true} />
                </div>
              </div>
            );
          }

          case "true_false":
            return <TrueFalseBlock key={block.id} block={block} />;

          case "practice":
            return <PracticeChecklistBlock key={block.id} block={block} />;

          case "matching":
            return <MatchingBlock key={block.id} block={block} />;

          case "video_embed":
            return (
              <div
                key={block.id}
                className="rounded-editorial border border-ivory-border bg-white p-6"
              >
                <p className="font-mono text-[11px] text-ink-muted">
                  VIDEO REFERENSI
                </p>
                <h3 className="mt-1 font-display text-base font-bold text-ink">
                  {block.title}
                </h3>
                <p className="mt-2 text-xs text-ink-secondary">
                  {String(
                    block.payload.caption ??
                      "Slot video terverifikasi BISINDO siap disematkan di blok ini."
                  )}
                </p>
              </div>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
