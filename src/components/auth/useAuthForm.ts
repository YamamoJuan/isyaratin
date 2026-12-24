import { useState } from "react";
import type { SafeParseReturnType } from "zod";
import { translateSupabaseAuthError } from "@/lib/validation/auth";

type Result = Promise<{ error: { message: string } | null }>;

export const formValues = (form: HTMLFormElement) => Object.fromEntries(new FormData(form));

/** Shows errors at their fields and moves focus to the first one; otherwise sends the values. */
export function useAuthForm() {
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [failure, setFailure] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit<T>(
    form: HTMLFormElement,
    parsed: SafeParseReturnType<unknown, T>,
    send: (values: T) => Result
  ): Promise<boolean> {
    setFailure(undefined);
    setErrors(parsed.success ? {} : parsed.error.flatten().fieldErrors);
    if (!parsed.success) {
      form.querySelector<HTMLElement>(`[name="${parsed.error.issues[0].path[0]}"]`)?.focus();
      return false;
    }

    setBusy(true);
    const { error } = await send(parsed.data);
    setBusy(false);
    if (error) setFailure(translateSupabaseAuthError(error.message));
    return !error;
  }

  return { errors, failure, setFailure, busy, submit };
}
