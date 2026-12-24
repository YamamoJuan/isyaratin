import React from "react";
import Link from "next/link";
import { Container } from "./Container";

export function Footer() {
  return (
    <footer className="border-t border-ivory-border bg-white">
      <Container className="py-14 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand column */}
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-sharp bg-cobalt text-white">
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 11V6a2 2 0 0 0-4 0" />
                  <path d="M14 10V4a2 2 0 0 0-4 0v6" />
                  <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
                  <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
                </svg>
              </span>
              <span className="font-display text-lg font-bold tracking-tight text-ink">
                Isyarat<span className="text-cobalt">IN</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-secondary">
              Ruang belajar Bahasa Isyarat Indonesia (BISINDO) berbasis visual
              3D interaktif. Dirancang agar komunikasi inklusif terasa lebih
              dekat, hangat, dan mudah dimulai oleh siapa saja.
            </p>
            <p className="mt-4 text-xs leading-relaxed text-ink-muted">
              Catatan kurasi: Pose 3D pada prototipe ini bersifat ilustratif dan
              dipersiapkan untuk integrasi referensi BISINDO terverifikasi
              bersama komunitas Tuli Indonesia.
            </p>
          </div>

          {/* Navigation */}
          <div className="md:col-span-2 md:col-start-7">
            <h3 className="font-display text-xs font-semibold tracking-wider text-ink-muted">
              Eksplorasi
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-secondary">
              <li>
                <Link href="/" className="transition-colors hover:text-cobalt">
                  Beranda
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="transition-colors hover:text-cobalt"
                >
                  Dasbor Belajar
                </Link>
              </li>
              <li>
                <Link
                  href="/belajar/sapaan-halo"
                  className="transition-colors hover:text-cobalt"
                >
                  Sesi Pelajaran
                </Link>
              </li>
              <li>
                <Link
                  href="/alfabet"
                  className="transition-colors hover:text-cobalt"
                >
                  Alfabet A–Z
                </Link>
              </li>
              <li>
                <Link
                  href="/kuis"
                  className="transition-colors hover:text-cobalt"
                >
                  Kuis Interaktif
                </Link>
              </li>
            </ul>
          </div>

          {/* About */}
          <div className="md:col-span-2">
            <h3 className="font-display text-xs font-semibold tracking-wider text-ink-muted">
              Tentang
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-secondary">
              <li>
                <Link
                  href="/#tentang"
                  className="transition-colors hover:text-cobalt"
                >
                  Mengapa BISINDO
                </Link>
              </li>
              <li>
                <Link
                  href="/#cara-kerja"
                  className="transition-colors hover:text-cobalt"
                >
                  Cara Kerja
                </Link>
              </li>
              <li>
                <Link
                  href="/#kamera"
                  className="transition-colors hover:text-cobalt"
                >
                  Visi Kamera AI
                </Link>
              </li>
            </ul>
          </div>

          {/* Social placeholders */}
          <div className="md:col-span-2">
            <h3 className="font-display text-xs font-semibold tracking-wider text-ink-muted">
              Komunitas
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-secondary">
              <li>
                <span className="cursor-default text-ink-secondary">
                  Instagram · @isyaratin.id
                </span>
              </li>
              <li>
                <span className="cursor-default text-ink-secondary">
                  YouTube · IsyaratIN Studio
                </span>
              </li>
              <li>
                <span className="cursor-default text-ink-secondary">
                  GitHub · Proyek Terbuka
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-ivory-border pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} IsyaratIN. Prototipe Edukasi BISINDO.</p>
          <p className="font-mono text-[11px]">
            Dibangun untuk komunikasi yang setara.
          </p>
        </div>
      </Container>
    </footer>
  );
}
