"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { getSiteUrl } from "@/lib/supabase/config";
import { registerSchema } from "@/lib/validation/auth";
import { AuthLink } from "./AuthPage";
import { EmailSent } from "./EmailSent";
import { Field } from "./Field";
import { FormError } from "./FormError";
import { formValues, useAuthForm } from "./useAuthForm";

export function RegisterForm() {
  const router = useRouter();
  const { errors, failure, busy, submit } = useAuthForm();
  const [sentTo, setSentTo] = useState<string>();
  const emailRedirectTo = () => `${getSiteUrl()}/auth/callback?next=/dashboard`;

  async function register(form: HTMLFormElement) {
    const values = formValues(form);
    const parsed = registerSchema.safeParse({ ...values, acceptedTerms: "acceptedTerms" in values });
    await submit(form, parsed, async ({ email, password, fullName }) => {
      const { data, error } = await createClient()!.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: emailRedirectTo(), data: { full_name: fullName } },
      });
      if (error) return { error };
      // Supabase hides a taken address: it answers with a user that has no identities.
      if (data.user?.identities?.length === 0) return { error: { message: "User already registered" } };

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setSentTo(email);
      }
      return { error: null };
    });
  }

  if (sentTo) {
    return (
      <>
        <EmailSent
          text={
            <>
              Buka tautan verifikasi yang kami kirim ke <strong className="text-ink">{sentTo}</strong>.
            </>
          }
          resend={() =>
            createClient()!.auth.resend({
              type: "signup",
              email: sentTo,
              options: { emailRedirectTo: emailRedirectTo() },
            })
          }
        />
        <AuthLink href="/masuk">Kembali ke halaman masuk</AuthLink>
      </>
    );
  }

  const termsError = errors.acceptedTerms?.[0];

  return (
    <>
      <form
        method="post"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          register(event.currentTarget);
        }}
        className="space-y-5"
      >
        <FormError>{failure}</FormError>
        <Field label="Nama lengkap" name="fullName" autoComplete="name" error={errors.fullName?.[0]} />
        <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email?.[0]} />
        <Field
          label="Kata sandi"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="Minimal 8 karakter, ada huruf dan angka."
          error={errors.password?.[0]}
        />
        <Field
          label="Ulangi kata sandi"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.[0]}
        />
        <div>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="acceptedTerms"
              aria-invalid={termsError ? true : undefined}
              aria-describedby={termsError ? "terms-error" : undefined}
              className="h-5 w-5 shrink-0 accent-primary"
            />
            Saya menyetujui ketentuan penggunaan dan kebijakan privasi.
          </label>
          {termsError && (
            <p id="terms-error" className="mt-1.5 text-sm text-bad">
              {termsError}
            </p>
          )}
        </div>
        <Button type="submit" busy={busy} className="w-full">
          Buat akun
        </Button>
      </form>
      <AuthLink text="Sudah punya akun?" href="/masuk">
        Masuk
      </AuthLink>
    </>
  );
}
