import type { Metadata } from "next";
import { AdminCmsClient } from "@/components/admin/AdminCmsClient";
import { ButtonLink } from "@/components/ui/Button";
import { Message } from "@/components/ui/feedback";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return (
      <Message title="Admin tidak tersedia" text="Mode demo berjalan tanpa database, jadi tidak ada yang bisa diubah.">
        <ButtonLink href="/dashboard">Kembali belajar</ButtonLink>
      </Message>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return (
      <Message title="Masuk dulu" text="Halaman ini hanya untuk admin.">
        <ButtonLink href="/masuk?redirect=/admin">Masuk</ButtonLink>
      </Message>
    );
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") {
    return (
      <Message title="Khusus admin" text="Akunmu tidak punya akses ke halaman ini.">
        <ButtonLink href="/dashboard">Kembali belajar</ButtonLink>
      </Message>
    );
  }

  return <AdminCmsClient />;
}
