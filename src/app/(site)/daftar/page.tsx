"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { createClient } from "@/lib/supabase/client";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  registerSchema,
  translateSupabaseAuthError,
} from "@/lib/validation/auth";
import { useAuth } from "@/lib/context/AuthContext";

export default function DaftarPage() {
  const router = useRouter();
  const { notify } = useAuth();
  const configured = isSupabaseConfigured();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [registered, setRegistered] = useState(false);

  const hasMinLen = password.length >= 8;
  const hasLetterAndDigit = /[A-Za-z]/.test(password) && /[0-9]/.test(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = registerSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
      acceptedTerms,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Periksa kembali data pendaftaran."
      );
      return;
    }

    if (!configured) {
      setErrorMsg(
        "Supabase belum dikonfigurasi di .env.local. Tambahkan kredensial proyek Supabase terlebih dahulu."
      );
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/dashboard`,
        data: {
          full_name: parsed.data.fullName,
        },
      },
    });
    setSubmitting(false);

    if (error) {
      setErrorMsg(translateSupabaseAuthError(error.message));
      return;
    }

    if (data.session) {
      notify({
        title: "Akun berhasil dibuat!",
        description: "Mengarahkan ke ruang belajarmu...",
        tone: "success",
      });
      router.push("/dashboard");
      router.refresh();
      return;
    }

    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setErrorMsg(
        "Email ini sudah terdaftar. Silakan masuk atau gunakan fitur lupa kata sandi."
      );
      return;
    }

    setRegistered(true);
    notify({
      title: "Pendaftaran berhasil!",
      description: "Silakan cek email untuk verifikasi akunmu.",
      tone: "success",
    });
  };

  return (
    <AuthShell
      eyebrow="BUAT AKUN BARU"
      title="Mulai langkah pertamamu di BISINDO."
      subtitle="Daftar gratis untuk menyimpan progres kursus, mengoleksi XP, dan membangun kebiasaan belajar isyarat yang konsisten."
    >
      {registered ? (
        <div className="space-y-5 py-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-sharp bg-lime text-ink">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-ink">
            Cek emailmu untuk verifikasi
          </h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Kami telah mengirimkan tautan verifikasi ke{" "}
            <strong className="text-ink">{email}</strong>. Klik tautan tersebut
            untuk mengaktifkan akun dan langsung masuk ke dasbor IsyaratIN.
          </p>
          <div className="pt-2">
            <Link
              href="/masuk"
              className="inline-flex items-center gap-2 rounded-sharp bg-cobalt px-5 py-3 text-sm font-semibold text-white"
            >
              Ke Halaman Masuk
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <>
          {errorMsg && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-sharp border border-tangerine bg-tangerine-soft p-3.5 text-xs text-ink"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C24518]" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-semibold text-ink"
              >
                Nama Lengkap
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Nadia Pratama"
                className="mt-1.5 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-cobalt focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold text-ink"
              >
                Alamat Email
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="mt-1.5 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-cobalt focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold text-ink"
              >
                Kata Sandi
              </label>
              <div className="relative mt-1.5">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter (huruf & angka)"
                  className="w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 pr-10 text-sm text-ink placeholder:text-ink-muted focus:border-cobalt focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
                <span
                  className={
                    hasMinLen ? "font-semibold text-[#4E6B0E]" : "text-ink-muted"
                  }
                >
                  {hasMinLen ? "✓" : "○"} Min. 8 karakter
                </span>
                <span
                  className={
                    hasLetterAndDigit
                      ? "font-semibold text-[#4E6B0E]"
                      : "text-ink-muted"
                  }
                >
                  {hasLetterAndDigit ? "✓" : "○"} Kombinasi huruf & angka
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-confirm"
                className="block text-xs font-semibold text-ink"
              >
                Konfirmasi Kata Sandi
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi"
                className="mt-1.5 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-cobalt focus:bg-white focus:outline-none"
              />
            </div>

            <label className="flex items-start gap-2.5 pt-1 text-xs text-ink-secondary">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-ivory-border text-cobalt focus:ring-cobalt"
              />
              <span>
                Saya menyetujui ketentuan penggunaan dan kebijakan privasi
                pembelajaran IsyaratIN.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-sharp bg-cobalt px-5 py-3 text-sm font-semibold text-white shadow-tactile-cobalt transition-all hover:bg-cobalt-electric disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mendaftarkan Akun...
                </>
              ) : (
                <>
                  Buat Akun IsyaratIN
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 border-t border-ivory-border pt-5 text-center text-xs text-ink-secondary">
            Sudah punya akun?{" "}
            <Link
              href="/masuk"
              className="font-semibold text-cobalt hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
