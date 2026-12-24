import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Buat akun" };

export default function DaftarPage() {
  return (
    <AuthPage title="Buat akun">
      <RegisterForm />
    </AuthPage>
  );
}
