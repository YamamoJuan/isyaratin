"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { getSiteUrl } from "@/lib/supabase/config";
import { loginSchema, magicLinkSchema } from "@/lib/validation/auth";
import { AuthLink } from "./AuthPage";
import { EmailSent } from "./EmailSent";
import { Field } from "./Field";
import { FormError } from "./FormError";
import { formValues, useAuthForm } from "./useAuthForm";

const callbackUrl = (next: string) => `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}`;

const sendLink = (email: string, next: string) =>
  createClient()!.auth.signInWithOtp({ email, options: { emailRedirectTo: callbackUrl(next) } });

const sendVerification = (email: string, next: string) =>
  createClient()!.auth.resend({ type: "signup", email, options: { emailRedirectTo: callbackUrl(next) } });

export function LoginForm({ redirectTo, linkFailed }: { redirectTo: string; linkFailed: boolean }) {
  const router = useRouter();
  const { errors, failure, setFailure, busy, submit } = useAuthForm();
  const [action, setAction] = useState<"password" | "link">("password");
  const [inbox, setInbox] = useState<{ email: string; reason: "link" | "unverified" }>();

  async function signIn(form: HTMLFormElement) {
    setAction("password");
    const done = await submit(form, loginSchema.safeParse(formValues(form)), async (values) => {
      const result = await createClient()!.auth.signInWithPassword(values);
      if (result.error?.code === "email_not_confirmed") setInbox({ email: values.email, reason: "unverified" });
      return result;
    });
    if (!done) return;
    router.push(redirectTo);
    router.refresh();
  }

  async function requestLink(form: HTMLFormElement) {
    setAction("link");
    await submit(form, magicLinkSchema.safeParse(formValues(form)), async ({ email }) => {
      const result = await sendLink(email, redirectTo);
      if (!result.error) setInbox({ email, reason: "link" });
      return result;
    });
  }

  if (inbox) {
    const { email, reason } = inbox;
    return (
      <>
        <EmailSent
          text={
            reason === "link" ? (
              <>
                Buka tautan masuk yang kami kirim ke <strong className="text-ink">{email}</strong>.
              </>
            ) : (
              <>
                <strong className="text-ink">{email}</strong> belum diverifikasi. Buka tautan verifikasi yang kami
                kirim saat kamu mendaftar.
              </>
            )
          }
          resend={() => (reason === "link" ? sendLink : sendVerification)(email, redirectTo)}
        />
        <Button
          variant="quiet"
          className="mt-3 w-full"
          onClick={() => {
            setInbox(undefined);
            setFailure(undefined);
          }}
        >
          Kembali
        </Button>
      </>
    );
  }

  const problem = failure ?? (linkFailed ? "Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru." : undefined);

  return (
    <>
      {/* Without a method, a submit before hydration would put the password in the address bar. */}
      <form
        method="post"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          signIn(event.currentTarget);
        }}
        className="space-y-5"
      >
        <FormError>{problem}</FormError>
        <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email?.[0]} />
        <Field
          label="Kata sandi"
          name="password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.[0]}
        />
        <div className="space-y-3">
          <Button type="submit" busy={busy && action === "password"} disabled={busy} className="w-full">
            Masuk
          </Button>
          <Button
            variant="secondary"
            busy={busy && action === "link"}
            disabled={busy}
            onClick={(event) => requestLink(event.currentTarget.form!)}
            className="w-full"
          >
            Kirim tautan masuk ke email
          </Button>
        </div>
      </form>
      <AuthLink href="/lupa-password">Lupa kata sandi?</AuthLink>
      <AuthLink text="Belum punya akun?" href="/daftar">
        Daftar
      </AuthLink>
    </>
  );
}
