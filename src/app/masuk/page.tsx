"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
} from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { createClient } from "@/lib/supabase/client";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getSafeRedirectPath,
  loginSchema,
  magicLinkSchema,
  translateSupabaseAuthError,
} from "@/lib/validation/auth";
import { useAuth } from "@/lib/context/AuthContext";
import { cn } from "@/lib/utils";

type LoginMode = "password" | "magic_link";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { notify } = useAuth();
  const configured = isSupabaseConfigured();

  const redirectTo = getSafeRedirectPath(searchParams.get("redirect"));
  const urlError = searchParams.get("error");

  const [mode, setMode] = useState<LoginMode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(urlError);
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setMagicLinkSent(false);

    if (!configured) {
      setErrorMsg(
        "Supabase belum dikonfigurasi di .env.local. Ikuti panduan di SUPABASE_SETUP.md untuk mengaktifkan login nyata."
      );
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    if (mode === "magic_link") {
      const parsed = magicLinkSchema.safeParse({ email });
      if (!parsed.success) {
        setErrorMsg(parsed.error.issues[0]?.message ?? "Email tidak valid.");
        return;
      }

      setSubmitting(true);
      const { error } = await supabase.auth.signInWithOtp({
        email: parsed.data.email,
        options: {
          emailRedirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(
            redirectTo
          )}`,
        },
      });
      setSubmitting(false);

      if (error) {
        setErrorMsg(translateSupabaseAuthError(error.message));
        return;
      }

      setMagicLinkSent(true);
      notify({
        title: "Tautan masuk terkirim",
        description: "Periksa kotak masuk emailmu untuk melanjutkan.",
        tone: "success",
      });
      return;
    }

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Data masuk belum valid.");
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setSubmitting(false);

    if (error) {
      setErrorMsg(translateSupabaseAuthError(error.message));
      return;
    }

    notify({
      title: "Selamat datang kembali!",
      description: "Mengarahkan ke ruang belajarmu...",
      tone: "success",
    });
    router.push(redirectTo);
    router.refresh();
  };

  return (
    <AuthShell
      eyebrow="MASUK KE ISYARATIN"
      title="Lanjutkan perjalanan belajarmu."
      subtitle="Masuk dengan kata sandi atau tautan email sekali klik (Magic Link) untuk menyinkronkan progres BISINDO lintas perangkat."
    >
      {/* Mode Switcher */}
      <div
        className="inline-flex w-full rounded-sharp border border-ivory-border bg-ivory p-1"
        role="tablist"
        aria-label="Metode masuk"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "password"}
          onClick={() => {
            setMode("password");
            setErrorMsg(null);
            setMagicLinkSent(false);
          }}
          className={cn(
            "flex-1 rounded-sharp px-3 py-2 text-xs font-semibold transition-colors",
            mode === "password"
              ? "bg-white text-ink shadow-sm"
              : "text-ink-secondary hover:text-ink"
          )}
        >
          Email & Kata Sandi
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "magic_link"}
          onClick={() => {
            setMode("magic_link");
            setErrorMsg(null);
            setMagicLinkSent(false);
          }}
          className={cn(
            "flex-1 rounded-sharp px-3 py-2 text-xs font-semibold transition-colors",
            mode === "magic_link"
              ? "bg-white text-ink shadow-sm"
              : "text-ink-secondary hover:text-ink"
          )}
        >
          Magic Link (Email)
        </button>
      </div>

      {!configured && (
        <div className="mt-5 rounded-sharp border border-tangerine bg-tangerine-soft p-3.5 text-xs text-ink">
          <p className="font-semibold">Mode Pratinjau Lokal (Supabase belum dihubungkan)</p>
          <p className="mt-1 text-ink-secondary">
            Isi <code className="font-mono">.env.local</code> dari{" "}
            <code className="font-mono">.env.example</code> untuk mengaktifkan
            autentikasi nyata. Kamu tetap dapat meninjau{" "}
            <Link href="/dashboard" className="font-semibold text-cobalt underline">
              Dasbor
            </Link>
            .
          </p>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-sharp border border-tangerine bg-tangerine-soft p-3.5 text-xs text-ink"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C24518]" />
          <span>{errorMsg}</span>
        </div>
      )}

      {magicLinkSent && (
        <div
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-sharp border border-[#8AB525] bg-lime-soft p-4 text-xs text-ink"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4E6B0E]" />
          <div>
            <p className="font-semibold">Tautan masuk sudah dikirim ke {email}</p>
            <p className="mt-1 text-ink-secondary">
              Buka emailmu dan klik tautan Magic Link untuk langsung masuk ke
              IsyaratIN tanpa kata sandi.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
        <div>
          <label
            htmlFor="login-email"
            className="block text-xs font-semibold text-ink"
          >
            Alamat Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="mt-1.5 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-cobalt focus:bg-white focus:outline-none"
          />
        </div>

        {mode === "password" && (
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-ink"
              >
                Kata Sandi
              </label>
              <Link
                href="/lupa-password"
                className="text-xs font-semibold text-cobalt hover:underline"
              >
                Lupa kata sandi?
              </Link>
            </div>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3.5 py-2.5 pr-10 text-sm text-ink placeholder:text-ink-muted focus:border-cobalt focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                aria-label={
                  showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                }
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-sharp bg-cobalt px-5 py-3 text-sm font-semibold text-white shadow-tactile-cobalt transition-all hover:bg-cobalt-electric disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memproses...
            </>
          ) : mode === "magic_link" ? (
            <>
              <Mail className="h-4 w-4" />
              Kirim Tautan Magic Link
            </>
          ) : (
            <>
              Masuk ke Ruang Belajar
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-7 border-t border-ivory-border pt-5 text-center text-xs text-ink-secondary">
        Belum punya akun IsyaratIN?{" "}
        <Link
          href="/daftar"
          className="font-semibold text-cobalt hover:underline"
        >
          Daftar sekarang
        </Link>
      </p>
    </AuthShell>
  );
}

export default function MasukPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-ivory text-sm text-ink-secondary">
          Memuat halaman masuk...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
