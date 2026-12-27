"use client";

import { useState } from "react";
import Link from "next/link";
import { AVATARS } from "@/components/profile/Avatar";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/feedback";
import { useAuth } from "@/lib/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { profileUpdateSchema } from "@/lib/validation/auth";
import type { UserProfile } from "@/types/lms";

const GOALS = [
  { value: "xp", label: "XP" },
  { value: "lessons", label: "Pelajaran" },
  { value: "questions", label: "Soal kuis" },
];

const FIELD = "mt-1.5 h-12 w-full rounded-xl border border-line bg-card px-4";

export function ProfileForm({ profile }: { profile: UserProfile }) {
  const { refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [outcome, setOutcome] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = profileUpdateSchema.safeParse({
      full_name: form.get("full_name"),
      daily_goal_kind: form.get("daily_goal_kind"),
      daily_goal_target: form.get("daily_goal_target"),
      avatar_seed: form.get("avatar_seed"),
      show_on_leaderboard: form.has("show_on_leaderboard"),
    });
    if (!parsed.success) {
      setOutcome({ tone: "bad", text: parsed.error.issues[0].message });
      return;
    }
    setOutcome(null);
    setSaving(true);
    // Selecting the row makes an update that reached no row, for example after a lost session, an error.
    const { error } = await createClient()!
      .from("profiles")
      .update(parsed.data)
      .eq("id", profile.id)
      .select("id")
      .single();
    if (error) console.error("Profile could not be saved:", error);
    else await refreshProfile();
    setSaving(false);
    setOutcome(
      error ? { tone: "bad", text: "Perubahan belum tersimpan. Coba lagi." } : { tone: "good", text: "Tersimpan." }
    );
  };

  return (
    <form onSubmit={save} onChange={() => setOutcome(null)} className="flex flex-col gap-6">
      <div>
        <label htmlFor="full_name" className="font-semibold">
          Nama
        </label>
        <input id="full_name" name="full_name" autoComplete="name" defaultValue={profile.full_name} className={FIELD} />
      </div>

      <fieldset>
        <legend className="font-semibold">Warna avatar</legend>
        <div className="mt-2 flex gap-3">
          {Object.entries(AVATARS).map(([seed, { label, look }]) => (
            <input
              key={seed}
              type="radio"
              name="avatar_seed"
              value={seed}
              aria-label={label}
              defaultChecked={seed === profile.avatar_seed}
              className={cn(
                "h-11 w-11 cursor-pointer appearance-none rounded-full border border-ink/10 checked:ring-2 checked:ring-ink checked:ring-offset-2",
                look
              )}
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-semibold">Target harian</legend>
        <div className="grid grid-cols-[6rem_1fr] gap-3">
          <input
            type="number"
            name="daily_goal_target"
            aria-label="Jumlah"
            min={1}
            max={500}
            required
            defaultValue={profile.daily_goal_target}
            className={FIELD}
          />
          <select name="daily_goal_kind" aria-label="Yang dihitung" defaultValue={profile.daily_goal_kind} className={FIELD}>
            {GOALS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-1.5 text-sm text-ink-soft">Hari baru dimulai pukul 00.00 WIB.</p>
      </fieldset>

      <div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input
            type="checkbox"
            name="show_on_leaderboard"
            defaultChecked={profile.show_on_leaderboard}
            className="h-5 w-5 shrink-0 accent-primary"
          />
          Tampilkan saya di peringkat
        </label>
        <p className="text-sm text-ink-soft">
          Pengguna lain bisa melihat nama, XP, dan runtunmu.{" "}
          <Link href="/leaderboard" className="font-semibold text-primary underline">
            Lihat peringkat
          </Link>
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <div role="status">{outcome && <Notice tone={outcome.tone}>{outcome.text}</Notice>}</div>
        <Button type="submit" busy={saving} className="sm:self-start">
          Simpan
        </Button>
      </div>
    </form>
  );
}
