import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Container } from "@/components/layout/Container";
import { AdminCmsClient } from "@/components/admin/AdminCmsClient";

export const metadata = {
  title: "Admin CMS — IsyaratIN",
  description: "Kelola jalur pembelajaran, kursus, modul, dan pelajaran IsyaratIN.",
};

export default async function AdminPage() {
  const configured = isSupabaseConfigured();

  if (configured) {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

    if (!user) {
      return (
        <div className="bg-ivory py-16">
          <Container size="narrow">
            <div className="rounded-editorial border border-ivory-border bg-white p-8 text-center">
              <ShieldAlert className="mx-auto h-10 w-10 text-tangerine" />
              <h1 className="mt-4 font-display text-2xl font-bold text-ink">
                Autentikasi Diperlukan
              </h1>
              <p className="mt-2 text-sm text-ink-secondary">
                Silakan masuk dengan akun administrator untuk mengakses CMS.
              </p>
              <Link
                href="/masuk?redirect=/admin"
                className="mt-6 inline-flex rounded-sharp bg-cobalt px-5 py-2.5 text-sm font-semibold text-white"
              >
                Masuk
              </Link>
            </div>
          </Container>
        </div>
      );
    }

    const { data: profile } = await supabase!
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return (
        <div className="bg-ivory py-16">
          <Container size="narrow">
            <div className="rounded-editorial border border-ivory-border bg-white p-8 text-center">
              <ShieldAlert className="mx-auto h-10 w-10 text-tangerine" />
              <h1 className="mt-4 font-display text-2xl font-bold text-ink">
                Akses Terbatas (Khusus Admin)
              </h1>
              <p className="mt-2 text-sm text-ink-secondary">
                Akunmu saat ini memiliki peran{" "}
                <code className="font-mono font-semibold text-ink">learner</code>.
                Hanya administrator yang diizinkan mengelola kurikulum dan status
                publikasi.
              </p>
              <Link
                href="/dashboard"
                className="mt-6 inline-flex rounded-sharp bg-ink px-5 py-2.5 text-sm font-semibold text-white"
              >
                Kembali ke Dasbor
              </Link>
            </div>
          </Container>
        </div>
      );
    }
  }

  return <AdminCmsClient isSupabaseReady={configured} />;
}
