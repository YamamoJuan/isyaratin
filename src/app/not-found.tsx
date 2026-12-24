import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { Message } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <main>
      <Message title="Halaman tidak ditemukan" text="Alamatnya mungkin salah atau halamannya sudah dipindah.">
        <ButtonLink href="/dashboard">Ke halaman belajar</ButtonLink>
      </Message>
    </main>
  );
}
