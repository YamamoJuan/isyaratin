"use client";

import { useEffect, useState } from "react";
import { Award, Flame, Star } from "lucide-react";
import type { Reward } from "@/types/lms";

const COLORS = ["bg-tangerine", "bg-lime", "bg-lavender", "bg-accent", "bg-stage"];

export function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden motion-reduce:hidden">
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          className={`absolute top-0 h-3 w-2 animate-fall rounded-sm ${COLORS[i % COLORS.length]}`}
          style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 90}ms` }}
        />
      ))}
    </div>
  );
}

function CountUp({ to }: { to: number }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const instant = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = requestAnimationFrame(function step(now) {
      const part = instant ? 1 : Math.min(1, (now - start) / 700);
      setValue(Math.round(to * part));
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return value;
}

/** What a lesson or quiz earned. Shows nothing in demo mode, which has no rewards. */
export function Rewards({ rewards }: { rewards: Reward[] }) {
  if (rewards.length === 0) return null;
  const xp = rewards.reduce((sum, reward) => sum + reward.xp_awarded, 0);
  const streak = rewards[rewards.length - 1].current_streak;
  const unlocked = rewards.flatMap((reward) => reward.newly_unlocked_achievements);
  return (
    <div className="mt-6 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="animate-pop rounded-2xl bg-lime px-4 py-3">
          <Star className="h-6 w-6" aria-hidden="true" />
          <p className="mt-1 text-title tabular-nums">
            <span className="sr-only">+{xp} XP</span>
            <span aria-hidden="true">
              +<CountUp to={xp} /> XP
            </span>
          </p>
        </div>
        <div className="animate-pop rounded-2xl bg-tangerine px-4 py-3 [animation-delay:120ms]">
          <Flame className="h-6 w-6" aria-hidden="true" />
          <p className="mt-1 text-title tabular-nums">{streak} hari</p>
        </div>
      </div>
      {xp === 0 && <p className="text-sm text-ink-soft">XP untuk kegiatan ini sudah pernah kamu dapat.</p>}
      {unlocked.map((achievement) => (
        <div
          key={achievement.code}
          className="flex animate-pop items-center gap-3 rounded-2xl bg-lavender px-4 py-3 [animation-delay:240ms]"
        >
          <Award className="h-7 w-7 shrink-0" aria-hidden="true" />
          <p>
            Pencapaian baru: <strong>{achievement.title}</strong>
          </p>
        </div>
      ))}
    </div>
  );
}
