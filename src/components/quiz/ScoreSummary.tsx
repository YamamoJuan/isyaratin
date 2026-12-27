"use client";

import { useEffect, useState } from "react";
import { Flame } from "lucide-react";
import { PASS_SCORE } from "@/lib/learning";
import type { QuizResult } from "@/lib/quiz/client";
import { cn } from "@/lib/utils";
import { bestRun } from "./score";

/** One part per answer, in the order they were given. The numbers next to it say the same in words. */
export function AnswerTrack({ results, total = results.length, className }: { results: boolean[]; total?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex gap-1", className)}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-2 flex-1 rounded-full transition-colors duration-300",
            i >= results.length ? "bg-mist" : results[i] ? "bg-good" : "bg-tangerine"
          )}
        />
      ))}
    </div>
  );
}

/** The score as a ring with the pass mark on it, and the longest run of right answers. */
export function ScoreSummary({ result, results }: { result: QuizResult; results: boolean[] }) {
  const percent = Math.round((result.correct_count / result.total_questions) * 100);
  const passed = result.correct_count * 100 >= PASS_SCORE * result.total_questions;
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(percent));
    return () => cancelAnimationFrame(frame);
  }, [percent]);
  const run = bestRun(results);
  const ring = { cx: 60, cy: 60, r: 50, fill: "none", strokeWidth: 12, pathLength: 100 };
  return (
    <div className="mt-6 flex animate-rise items-center gap-5 rounded-3xl border border-line/60 bg-card p-5 shadow-card">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 120 120" className="-rotate-90" aria-hidden="true">
          <circle {...ring} className="stroke-mist" />
          <circle
            {...ring}
            strokeDasharray={`${drawn} 100`}
            className={cn("transition-[stroke-dasharray] duration-700 ease-out", passed ? "stroke-good" : "stroke-tangerine")}
          />
          <line x1="103" x2="117" y1="60" y2="60" strokeWidth="3" className="stroke-ink" transform={`rotate(${PASS_SCORE * 3.6} 60 60)`} />
        </svg>
        <p className="absolute inset-0 flex items-center justify-center text-heading tabular-nums">{percent}%</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{passed ? "Di atas batas lulus" : "Belum sampai batas lulus"}</p>
        <p className="text-sm text-ink-soft">Garis pada lingkaran: batas {PASS_SCORE}%</p>
        <AnswerTrack results={results} className="mt-3" />
        {run >= 2 && (
          <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold">
            <Flame className="h-5 w-5 shrink-0 fill-tangerine" aria-hidden="true" />
            Terbaik: {run} jawaban tepat beruntun
          </p>
        )}
      </div>
    </div>
  );
}
