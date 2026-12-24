import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";
import { LoginForm } from "@/components/auth/LoginForm";
import { getSafeRedirectPath } from "@/lib/validation/auth";

export const metadata: Metadata = { title: "Masuk" };

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { redirect, error } = await searchParams;
  return (
    <AuthPage title="Masuk">
      {/* The text of ?error= is never shown: anyone can write a link. */}
      <LoginForm
        redirectTo={getSafeRedirectPath(typeof redirect === "string" ? redirect : null)}
        linkFailed={Boolean(error)}
      />
    </AuthPage>
  );
}
