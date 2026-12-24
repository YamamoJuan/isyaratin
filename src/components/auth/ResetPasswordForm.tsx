"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { AuthLink } from "./AuthPage";
import { Field } from "./Field";
import { FormError } from "./FormError";
import { formValues, useAuthForm } from "./useAuthForm";

export function ResetPasswordForm() {
  const router = useRouter();
  const { notify } = useAuth();
  const { errors, failure, busy, submit } = useAuthForm();

  async function save(form: HTMLFormElement) {
    const done = await submit(form, resetPasswordSchema.safeParse(formValues(form)), ({ password }) =>
      createClient()!.auth.updateUser({ password })
    );
    if (!done) return;
    notify({ title: "Kata sandi diperbarui", tone: "success" });
    router.push("/dashboard");
  }

  return (
    <>
      <form
        method="post"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save(event.currentTarget);
        }}
        className="space-y-5"
      >
        <FormError>{failure}</FormError>
        <Field
          label="Kata sandi baru"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="Minimal 8 karakter, ada huruf dan angka."
          error={errors.password?.[0]}
        />
        <Field
          label="Ulangi kata sandi baru"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.[0]}
        />
        <Button type="submit" busy={busy} className="w-full">
          Simpan
        </Button>
      </form>
      <AuthLink href="/lupa-password">Minta tautan baru</AuthLink>
    </>
  );
}
