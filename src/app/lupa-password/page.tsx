"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Loader2, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { createClient } from "@/lib/supabase/client";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  magicLinkSchema,
  translateSupabaseAuthError,
} from "@/lib/validation/auth";

export default function LupaPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = magicLinkSchema.safeParse({ email });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Email tidak valid.");
      return;
    }

    if (!isSupabaseConfigured()) {
      setErrorMsg("Supabase belum dikonfigurasi di .env.local.");
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(
      parsed.data.email,
      {
        redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
      }
    );
    setSubmitting(false);

    if (error) {
      setErrorMsg(translateSupabaseAuthError(error.message));
      return;
    }

    setSent(true);
  };

  return (
    <AuthShell
      eyebrow="PEMULIHAN AKUN"
      title="Atur ulang kata sandi."
      subtitle="Masukkan alamat email terdaftar dan kami akan mengirimkan tautan aman untuk membuat kata sandi baru."
    >
      {sent ? (
        <div className="space-y-4 py-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-sharp bg-lime text-ink">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-ink">
            Tautan pemulihan terkirim
          </h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Jika email <strong className="text-ink">{email}</strong> terdaftar,
            tautan atur ulang kata sandi sudah dikirim ke kotak masukmu.
          </p>
          <Link
            href="/masuk"
            className="inline-block text-sm font-semibold text-cobalt hover:underline"
          >
            ← Kembali ke halaman masuk
          </Link>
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
              htmlFor="forgot-email"
              className="block text-xs font-semibold text-ink"
            >
              Alamat Email
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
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
                Mengirim...
              </>
            ) : (
              <>
                <Mail className="h-4 w-4" />
                Kirim Tautan Atur Ulang
              </>
            )}
          </button>

          <p className="pt-2 text-center text-xs text-ink-secondary">
            Ingat kata sandimu?{" "}
            <Link
              href="/masuk"
              className="font-semibold text-cobalt hover:underline"
            >
              Kembali masuk
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
