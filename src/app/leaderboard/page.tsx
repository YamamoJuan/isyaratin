"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Flame, ShieldCheck, Trophy } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { fetchLeaderboard } from "@/lib/lms/repository";
import { getLevelInfo } from "@/lib/gamification";
import { useAuth } from "@/lib/context/AuthContext";
import type { LeaderboardEntry } from "@/types/lms";
import { cn } from "@/lib/utils";

const AVATAR_BG: Record<string, string> = {
  cobalt: "bg-cobalt text-white",
  tangerine: "bg-tangerine text-white",
  lime: "bg-lime text-ink",
  lavender: "bg-lavender text-ink",
  ink: "bg-ink text-white",
};

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [period, setPeriod] = useState<"weekly" | "all_time">("weekly");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isPersisted, setIsPersisted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchLeaderboard(period).then((res) => {
      if (!active) return;
      setEntries(res.entries);
      setIsPersisted(res.isPersisted);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [period]);

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <Container size="narrow">
        <div className="flex flex-col justify-between gap-4 border-b border-ivory-border pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs text-ink-muted">
              KOMUNITAS PEMELAJAR · OPSIONAL & PRIVASI TERJAGA
            </p>
            <h1 className="mt-2 flex items-center gap-2.5 font-display text-3xl font-extrabold text-ink">
              <Trophy className="h-7 w-7 text-cobalt" />
              Papan Peringkat
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Apresiasi konsistensi belajar bersama. Hanya pengguna yang
              mengaktifkan visibilitas di profil yang tampil di sini.
            </p>
          </div>

          <div className="inline-flex rounded-sharp border border-ivory-border bg-white p-1 self-start">
            <button
              type="button"
              onClick={() => setPeriod("weekly")}
              className={cn(
                "rounded-sharp px-3.5 py-1.5 text-xs font-semibold transition-colors",
                period === "weekly"
                  ? "bg-cobalt text-white"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              7 Hari Terakhir
            </button>
            <button
              type="button"
              onClick={() => setPeriod("all_time")}
              className={cn(
                "rounded-sharp px-3.5 py-1.5 text-xs font-semibold transition-colors",
                period === "all_time"
                  ? "bg-cobalt text-white"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              Sepanjang Waktu
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 rounded-sharp border border-ivory-border bg-white px-4 py-3 text-xs text-ink-secondary">
          <ShieldCheck className="h-4 w-4 shrink-0 text-cobalt" />
          <span>
            Email dan data pribadi tidak pernah ditampilkan. Kamu dapat mengatur
            opt-in/opt-out kapan saja melalui halaman{" "}
            <Link href="/profil" className="font-semibold text-cobalt underline">
              Profil
            </Link>
            .
          </span>
        </div>

        <div className="mt-6 overflow-hidden rounded-editorial border border-ivory-border bg-white shadow-subtle">
          {loading ? (
            <div className="p-8 text-center text-sm text-ink-secondary">
              Memuat papan peringkat...
            </div>
          ) : !isPersisted || entries.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-display text-lg font-bold text-ink">
                Belum ada peringkat yang tercatat
              </p>
              <p className="mt-1.5 text-sm text-ink-secondary">
                {isPersisted
                  ? "Selesaikan pelajaran atau kuis pertama untuk muncul di papan peringkat."
                  : "Hubungkan proyek Supabase di .env.local untuk mengaktifkan papan peringkat komunitas secara nyata."}
              </p>
              <Link
                href="/kursus"
                className="mt-5 inline-flex rounded-sharp bg-cobalt px-5 py-2.5 text-sm font-semibold text-white"
              >
                Mulai Belajar
              </Link>
            </div>
          ) : (
            <ol className="divide-y divide-ivory-border">
              {entries.map((entry) => {
                const isMe = user?.id === entry.user_id;
                const level = getLevelInfo(entry.total_xp);
                return (
                  <li
                    key={entry.user_id}
                    className={cn(
                      "flex items-center justify-between gap-4 px-5 py-4",
                      isMe && "bg-cobalt-soft/50"
                    )}
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="w-7 font-mono text-sm font-bold text-ink-muted">
                        #{entry.rank_position}
                      </span>
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-sharp font-display text-sm font-bold",
                          AVATAR_BG[entry.avatar_seed] ?? AVATAR_BG.cobalt
                        )}
                      >
                        {entry.full_name.slice(0, 1).toUpperCase()}
                      </span>
                      <div>
                        <p className="font-display text-sm font-bold text-ink">
                          {entry.full_name}
                          {isMe && (
                            <span className="ml-2 rounded-sharp bg-cobalt px-1.5 py-0.5 font-mono text-[10px] text-white">
                              Kamu
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          Level {level.level} · {level.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="hidden items-center gap-1 text-xs font-medium text-ink-secondary sm:inline-flex">
                        <Flame className="h-3.5 w-3.5 text-tangerine" />
                        {entry.current_streak} hr
                      </span>
                      <span className="font-mono text-sm font-bold text-cobalt">
                        {entry.total_xp} XP
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </Container>
    </div>
  );
}
