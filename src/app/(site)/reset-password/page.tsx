"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { createClient } from "@/lib/supabase/client";
import {
  resetPasswordSchema,
  translateSupabaseAuthError,
} from "@/lib/validation/auth";
import { useAuth } from "@/lib/context/AuthContext";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { notify } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Kata sandi tidak valid.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setErrorMsg("Supabase belum dikonfigurasi di .env.local.");
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });
    setSubmitting(false);

    if (error) {
      setErrorMsg(translateSupabaseAuthError(error.message));
      return;
    }

    setDone(true);
    notify({
      title: "Kata sandi diperbarui",
      description: "Kamu dapat langsung melanjutkan ke dasbor.",
      tone: "success",
    });
    setTimeout(() => router.push("/dashboard"), 1500);
  };

  return (
    <AuthShell
      eyebrow="KATA SANDI BARU"
      title="Buat kata sandi baru."
      subtitle="Gunakan kombinasi minimal 8 karakter yang memuat huruf dan angka untuk menjaga keamanan akun belajarmu."
    >
      {done ? (
        <div className="space-y-3 py-4">
          <CheckCircle2 className="h-10 w-10 text-[#4E6B0E]" />
          <h2 className="font-display text-xl font-bold text-ink">
            Kata sandi berhasil diperbarui
          </h2>
          <p className="text-sm text-ink-secondary">
            Mengarahkanmu ke dasbor belajar...
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-sharp border border-tangerine bg-tangerine-soft p-3.5 text-xs text-ink"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C24518]" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="new-password"
              className="block text-xs font-semibold text-ink"
            >
              Kata Sandi Baru
            </label>
            <input
              id="new-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter (huruf & angka)"
              className="mt-1.5 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 text-sm text-ink focus:border-cobalt focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-new-password"
              className="block text-xs font-semibold text-ink"
            >
              Konfirmasi Kata Sandi Baru
            </label>
            <input
              id="confirm-new-password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi baru"
              className="mt-1.5 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 text-sm text-ink focus:border-cobalt focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-sharp bg-cobalt px-5 py-3 text-sm font-semibold text-white shadow-tactile-cobalt hover:bg-cobalt-electric disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              "Simpan Kata Sandi Baru"
            )}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
