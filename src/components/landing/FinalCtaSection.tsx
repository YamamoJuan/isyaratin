import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/Container";

export function FinalCtaSection() {
  return (
    <section className="bg-cobalt py-20 text-white lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <span className="inline-block rounded-sharp bg-white/15 px-3 py-1 font-mono text-xs text-sky-soft">
              SIAP MEMULAI?
            </span>
            <h2 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl">
              Mulai dari satu gerakan.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              Setiap gerakan adalah langkah kecil menuju komunikasi yang lebih
              inklusif. Mulai sesi pertamamu sekarang — gratis dan langsung di
              peramban.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 lg:col-span-4 lg:justify-end">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-sharp bg-lime px-6 py-4 text-sm font-bold text-ink shadow-tactile transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              Mulai Belajar
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/alfabet"
              className="inline-flex items-center rounded-sharp border border-white/30 px-5 py-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Jelajahi Alfabet
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
