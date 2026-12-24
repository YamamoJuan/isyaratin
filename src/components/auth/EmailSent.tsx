"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/feedback";
import { translateSupabaseAuthError } from "@/lib/validation/auth";

/** Takes the place of a form once the next step is in the inbox. */
export function EmailSent({
  text,
  resend,
}: {
  text: React.ReactNode;
  resend: () => Promise<{ error: { message: string } | null }>;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ error?: string }>();

  useEffect(() => heading.current?.focus(), []);

  async function handleResend() {
    setBusy(true);
    setResult(undefined);
    const { error } = await resend();
    setBusy(false);
    setResult({ error: error ? translateSupabaseAuthError(error.message) : undefined });
  }

  return (
    <div className="space-y-4">
      <h2 ref={heading} tabIndex={-1} className="text-heading">
        Cek emailmu
      </h2>
      <p className="break-words text-ink-soft">{text}</p>
      {result && (
        <Notice tone={result.error ? "bad" : "good"} role={result.error ? "alert" : "status"}>
          {result.error ?? "Email sudah dikirim ulang."}
        </Notice>
      )}
      <Button variant="secondary" busy={busy} onClick={handleResend} className="w-full">
        Kirim ulang
      </Button>
    </div>
  );
}
