import React from "react";
import Link from "next/link";
import { Container } from "@/components/layout/Container";

interface AuthShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
}: AuthShellProps) {
  return (
    <div className="bg-ivory py-12 sm:py-16 editorial-grid-bg">
      <Container>
        <div className="mx-auto grid max-w-5xl grid-cols-1 overflow-hidden rounded-editorial border border-ivory-border bg-white shadow-subtle lg:grid-cols-12">
          {/* Left Editorial Identity Panel */}
          <div className="flex flex-col justify-between bg-cobalt p-8 text-white sm:p-10 lg:col-span-5">
            <div>
              <span className="inline-block rounded-sharp bg-white/15 px-2.5 py-1 font-mono text-[11px] text-sky-soft">
                {eyebrow}
              </span>
              <h1 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-[-0.025em]">
                {title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-white/85">
                {subtitle}
              </p>
            </div>

            <div className="mt-10 space-y-3 border-t border-white/20 pt-6 text-xs text-sky-soft">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-lime" />
                <span>Progres pelajaran & kuis tersimpan lintas perangkat</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-tangerine" />
                <span>Runtun harian, XP tervalidasi, dan pencapaian nyata</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-white" />
                <span>
                  Akses penuh katalog kursus & studio 3D BISINDO ·{" "}
                  <Link href="/" className="underline underline-offset-4">
                    Beranda
                  </Link>
                </span>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-8 sm:p-10 lg:col-span-7">{children}</div>
        </div>
      </Container>
    </div>
  );
}
