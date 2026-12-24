"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Loader2, Save } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { useAuth } from "@/lib/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { profileUpdateSchema } from "@/lib/validation/auth";
import { cn } from "@/lib/utils";

const AVATAR_OPTIONS = [
  { id: "cobalt", label: "Cobalt", className: "bg-cobalt text-white" },
  { id: "tangerine", label: "Tangerine", className: "bg-tangerine text-white" },
  { id: "lime", label: "Lime", className: "bg-lime text-ink" },
  { id: "lavender", label: "Lavender", className: "bg-lavender text-ink" },
  { id: "ink", label: "Ink", className: "bg-ink text-white" },
] as const;

const TIMEZONES = [
  { value: "Asia/Jakarta", label: "WIB — Asia/Jakarta (UTC+7)" },
  { value: "Asia/Makassar", label: "WITA — Asia/Makassar (UTC+8)" },
  { value: "Asia/Jayapura", label: "WIT — Asia/Jayapura (UTC+9)" },
];

export default function ProfilPage() {
  const { user, profile, refreshProfile, notify, isConfigured } = useAuth();
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [dailyGoal, setDailyGoal] = useState(10);
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [avatarSeed, setAvatarSeed] = useState<
    "cobalt" | "tangerine" | "lime" | "lavender" | "ink"
  >("cobalt");
  const [showOnLeaderboard, setShowOnLeaderboard] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? "");
      setBio(profile.bio ?? "");
      setDailyGoal(profile.daily_goal_minutes ?? 10);
      setTimezone(profile.timezone || "Asia/Jakarta");
      setAvatarSeed(profile.avatar_seed || "cobalt");
      setShowOnLeaderboard(Boolean(profile.show_on_leaderboard));
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaved(false);

    const parsed = profileUpdateSchema.safeParse({
      full_name: fullName,
      bio,
      daily_goal_minutes: dailyGoal,
      timezone,
      avatar_seed: avatarSeed,
      show_on_leaderboard: showOnLeaderboard,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Data profil tidak valid.");
      return;
    }

    if (!user || !isConfigured) {
      setErrorMsg("Masuk ke akun Supabase untuk menyimpan perubahan profil.");
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update(parsed.data)
      .eq("id", user.id);
    setSaving(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    await refreshProfile();
    setSaved(true);
    notify({
      title: "Profil berhasil disimpan",
      description: "Preferensi belajar dan privasimu telah diperbarui.",
      tone: "success",
    });
  };

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <Container size="narrow">
        <div className="border-b border-ivory-border pb-6">
          <p className="font-mono text-xs text-ink-muted">PENGATURAN AKUN</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-ink">
            Profil & Preferensi Belajar
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Atur identitas belajarmu, zona waktu untuk perhitungan streak yang
            akurat, serta visibilitas papan peringkat.
          </p>
        </div>

        {!user ? (
          <div className="mt-8 rounded-editorial border border-ivory-border bg-white p-8 text-center">
            <p className="font-display text-lg font-bold text-ink">
              Kamu belum masuk ke akun
            </p>
            <p className="mt-1 text-sm text-ink-secondary">
              Masuk atau daftar untuk mengelola profil belajarmu.
            </p>
            <Link
              href="/masuk"
              className="mt-5 inline-flex rounded-sharp bg-cobalt px-5 py-2.5 text-sm font-semibold text-white"
            >
              Masuk Sekarang
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="mt-8 space-y-6 rounded-editorial border border-ivory-border bg-white p-6 shadow-subtle sm:p-8"
          >
            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-sharp border border-tangerine bg-tangerine-soft p-3.5 text-xs text-ink"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C24518]" />
                <span>{errorMsg}</span>
              </div>
            )}

            {saved && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-sharp border border-[#8AB525] bg-lime-soft p-3.5 text-xs font-semibold text-[#4E6B0E]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Perubahan profil tersimpan.
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-ink">
                Warna Avatar
              </label>
              <div className="mt-2 flex flex-wrap gap-2.5">
                {AVATAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAvatarSeed(opt.id)}
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-sharp font-display text-sm font-bold transition-transform",
                      opt.className,
                      avatarSeed === opt.id
                        ? "ring-2 ring-ink ring-offset-2 scale-105"
                        : "opacity-75 hover:opacity-100"
                    )}
                    aria-label={`Pilih warna avatar ${opt.label}`}
                  >
                    {(fullName || "I").slice(0, 1).toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="prof-name"
                  className="block text-xs font-semibold text-ink"
                >
                  Nama Lengkap
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 text-sm text-ink focus:border-cobalt focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="prof-goal"
                  className="block text-xs font-semibold text-ink"
                >
                  Target Harian (menit)
                </label>
                <input
                  id="prof-goal"
                  type="number"
                  min={5}
                  max={120}
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 text-sm text-ink focus:border-cobalt focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="prof-tz"
                className="block text-xs font-semibold text-ink"
              >
                Zona Waktu (untuk akurasi runtun harian)
              </label>
              <select
                id="prof-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1.5 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 text-sm text-ink focus:border-cobalt focus:bg-white focus:outline-none"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="prof-bio"
                className="block text-xs font-semibold text-ink"
              >
                Bio Singkat (Opsional)
              </label>
              <textarea
                id="prof-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ceritakan alasanmu belajar BISINDO..."
                className="mt-1.5 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 text-sm text-ink focus:border-cobalt focus:bg-white focus:outline-none"
              />
            </div>

            <label className="flex items-start gap-3 rounded-sharp border border-ivory-border bg-ivory/60 p-4 text-xs text-ink">
              <input
                type="checkbox"
                checked={showOnLeaderboard}
                onChange={(e) => setShowOnLeaderboard(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-ivory-border text-cobalt focus:ring-cobalt"
              />
              <div>
                <p className="font-semibold">Tampilkan saya di Papan Peringkat</p>
                <p className="mt-0.5 text-ink-secondary">
                  Hanya nama tampilan, avatar, XP, dan runtun harian yang
                  terlihat. Alamat email tidak pernah dibagikan.
                </p>
              </div>
            </label>

            <div className="flex items-center justify-between border-t border-ivory-border pt-5">
              <span className="font-mono text-xs text-ink-muted">
                Peran akun: {profile?.role ?? "learner"}
              </span>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-sharp bg-cobalt px-5 py-2.5 text-sm font-semibold text-white shadow-tactile-cobalt hover:bg-cobalt-electric disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Simpan Perubahan
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </Container>
    </div>
  );
}
