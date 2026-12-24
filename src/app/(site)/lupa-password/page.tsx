import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Lupa kata sandi" };

export default function LupaPasswordPage() {
  return (
    <AuthPage title="Lupa kata sandi">
      <ForgotPasswordForm />
    </AuthPage>
  );
}
