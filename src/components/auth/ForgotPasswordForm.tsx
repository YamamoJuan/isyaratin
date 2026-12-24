"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { getSiteUrl } from "@/lib/supabase/config";
import { magicLinkSchema } from "@/lib/validation/auth";
import { AuthLink } from "./AuthPage";
import { EmailSent } from "./EmailSent";
import { Field } from "./Field";
import { FormError } from "./FormError";
import { formValues, useAuthForm } from "./useAuthForm";

const sendReset = (email: string) =>
  createClient()!.auth.resetPasswordForEmail(email, {
    redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
  });

export function ForgotPasswordForm() {
  const { errors, failure, busy, submit } = useAuthForm();
  const [sentTo, setSentTo] = useState<string>();

  return (
    <>
      {sentTo ? (
        <EmailSent
          text={
            <>
              Jika <strong className="text-ink">{sentTo}</strong> terdaftar, tautan untuk membuat kata sandi baru sudah
              dikirim.
            </>
          }
          resend={() => sendReset(sentTo)}
        />
      ) : (
        <form
          method="post"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            submit(form, magicLinkSchema.safeParse(formValues(form)), async ({ email }) => {
              const result = await sendReset(email);
              if (!result.error) setSentTo(email);
              return result;
            });
          }}
          className="space-y-5"
        >
          <FormError>{failure}</FormError>
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            hint="Kami kirim tautan untuk membuat kata sandi baru."
            error={errors.email?.[0]}
          />
          <Button type="submit" busy={busy} className="w-full">
            Kirim tautan
          </Button>
        </form>
      )}
      <AuthLink href="/masuk">Kembali ke halaman masuk</AuthLink>
    </>
  );
}
