import { HeroHand } from "@/components/landing/HeroHand";
import { ButtonLink } from "@/components/ui/Button";
import { HandImage, Stage } from "@/components/ui/Stage";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/** The hands count the steps, so the steps need no numbers. */
const STEPS = [
  { poseId: "angka_satu", title: "Lihat", text: "Putar tangannya dan perhatikan letak tiap jari." },
  { poseId: "angka_dua", title: "Jawab", text: "Pilih gambar yang tepat. Hasilnya langsung terlihat." },
  { poseId: "angka_tiga", title: "Lanjut", text: "Buka pelajaran berikutnya, lalu ulangi lewat kuis." },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 lg:px-0">
      <section className="grid items-center gap-6 pt-2 md:grid-cols-2 md:gap-12">
        <div className="order-last md:order-first">
          <h1 className="text-balance text-display">Belajar isyarat dari bentuk tangan</h1>
          <p className="mt-3 max-w-sm text-ink-soft">
            Langkah awal mengenal bahasa isyarat, dengan tangan 3D dan latihan singkat.
          </p>
          <ButtonLink
            href={isSupabaseConfigured() ? "/daftar" : "/dashboard"}
            className="mt-6 w-full sm:w-auto"
          >
            Mulai belajar
          </ButtonLink>
        </div>
        <HeroHand />
      </section>

      <section className="mt-16 md:mt-20">
        <h2 className="text-heading">Cara belajarnya</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.title} className="flex items-center gap-4 md:block">
              <Stage className="h-28 w-28 shrink-0 md:h-64 md:w-full">
                <HandImage poseId={step.poseId} className="scale-105" />
              </Stage>
              <div className="md:mt-4">
                <h3 className="font-bold">{step.title}</h3>
                <p className="mt-1 text-ink-soft">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="my-16 grid gap-3 border-t border-line pt-8 md:my-20 md:grid-cols-3 md:gap-6">
        <h2 className="text-heading">Yang perlu kamu tahu</h2>
        <div className="max-w-xl space-y-3 md:col-span-2">
          <p>
            Bentuk tangan di sini adalah ilustrasi dan belum diverifikasi sebagai BISINDO. Modelnya memakai satu
            tangan, sedangkan alfabet BISINDO memakai dua tangan.
          </p>
          <p className="text-ink-soft">Praktik dengan kamera juga tersedia, tetapi masih eksperimental.</p>
        </div>
      </section>
    </div>
  );
}
