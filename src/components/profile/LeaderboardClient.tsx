"use client";

import { useCallback, useEffect, useState } from "react";
import { Flame, Trophy } from "lucide-react";
import { Avatar } from "@/components/profile/Avatar";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Message, Notice } from "@/components/ui/feedback";
import { useAuth } from "@/lib/context/AuthContext";
import { fetchLeaderboard } from "@/lib/lms/repository";
import { cn } from "@/lib/utils";
import type { LeaderboardEntry } from "@/types/lms";

const PERIODS = [
  { id: "weekly", label: "7 hari terakhir" },
  { id: "all_time", label: "Sepanjang waktu" },
] as const;

/** The first three places. */
const PLACES = ["bg-lime", "bg-lavender", "bg-tangerine"];

export function LeaderboardClient() {
  const { user, isConfigured } = useAuth();
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["id"]>("weekly");
  const [entries, setEntries] = useState<LeaderboardEntry[] | "loading" | "error">("loading");

  /** Returns a function that ignores the answer, for when another period was chosen meanwhile. */
  const load = useCallback(() => {
    let current = true;
    setEntries("loading");
    fetchLeaderboard(period).then(
      (rows) => current && setEntries(rows.filter((row) => row.total_xp > 0)),
      (error) => {
        console.error("Leaderboard could not be loaded:", error);
        if (current) setEntries("error");
      },
    );
    return () => {
      current = false;
    };
  }, [period]);

  useEffect(() => (isConfigured ? load() : undefined), [isConfigured, load]);

  if (!isConfigured) {
    return (
      <Message
        title="Belum ada peringkat"
        text="Peringkat membutuhkan akun. Di mode demo, progresmu hanya ada di browser ini."
      >
        <ButtonLink href="/dashboard">Lanjut belajar</ButtonLink>
      </Message>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:py-12">
      <div className="max-w-xl">
        <h1 className="text-title">Peringkat</h1>
        <div role="group" aria-label="Rentang waktu" className="mt-6 grid grid-cols-2 rounded-xl bg-mist p-1">
          {PERIODS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={period === id}
              onClick={() => setPeriod(id)}
              className={cn(
                "min-h-11 rounded-lg px-2 text-sm font-semibold transition-colors",
                period === id ? "bg-card text-primary shadow-card" : "text-ink-soft hover:text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {entries === "loading" ? (
            <p role="status" className="py-12 text-center text-ink-soft">
              Memuat…
            </p>
          ) : entries === "error" ? (
            <div className="flex flex-col items-start gap-4">
              <Notice tone="bad" role="alert" className="w-full">
                Peringkat gagal dimuat.
              </Notice>
              <Button variant="secondary" onClick={load}>
                Coba lagi
              </Button>
            </div>
          ) : entries.length === 0 ? (
            <div className="flex flex-col items-start gap-4 rounded-3xl bg-lavender-soft p-6">
              <Trophy className="h-10 w-10" aria-hidden="true" />
              <p>Belum ada yang mendapat XP{period === "weekly" && " dalam 7 hari terakhir"}.</p>
              <ButtonLink href="/dashboard">Lanjut belajar</ButtonLink>
            </div>
          ) : (
            <ol className="space-y-2">
              {entries.map((entry, i) => {
                const isMe = entry.user_id === user?.id;
                return (
                  <li
                    key={entry.user_id}
                    aria-current={isMe || undefined}
                    className={cn(
                      "flex animate-rise items-center gap-3 rounded-2xl border bg-card px-3 py-3",
                      isMe ? "border-primary bg-primary-soft" : "border-line/60",
                    )}
                    style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold tabular-nums",
                        PLACES[entry.rank_position - 1] ?? "text-ink-soft",
                      )}
                    >
                      {entry.rank_position}
                    </span>
                    <Avatar name={entry.full_name} seed={entry.avatar_seed} />
                    <span className="flex min-w-0 flex-1 gap-1">
                      <span className="truncate font-semibold">{entry.full_name}</span>
                      {isMe && <span className="text-ink-soft">(kamu)</span>}
                    </span>
                    {entry.current_streak > 0 && (
                      <span className="hidden shrink-0 items-center gap-1 text-sm tabular-nums text-ink-soft sm:flex">
                        <Flame className="h-4 w-4" aria-hidden="true" />
                        {entry.current_streak} hari
                      </span>
                    )}
                    <span className="shrink-0 font-bold tabular-nums">{entry.total_xp} XP</span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
