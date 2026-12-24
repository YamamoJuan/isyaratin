import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Buat kata sandi baru" };

export default function ResetPasswordPage() {
  return (
    <AuthPage title="Buat kata sandi baru">
      <ResetPasswordForm />
    </AuthPage>
  );
}
