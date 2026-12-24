"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/Container";

const STEPS = [
  {
    number: "01",
    title: "Kenali Gerakan",
    description:
      "Amati bentuk telapak, posisi ibu jari, dan arah pergelangan secara bebas melalui model tangan 3D yang bisa diputar 360°.",
    actionLabel: "Buka sesi 3D",
    href: "/belajar/sapaan-halo",
    barColor: "bg-cobalt",
  },
  {
    number: "02",
    title: "Pahami Makna",
    description:
      "Pelajari konteks pemakaian setiap kosakata, catatan ekspresi wajah, serta perbedaan nuansa komunikasi sehari-hari.",
    actionLabel: "Jelajahi alfabet",
    href: "/alfabet",
    barColor: "bg-tangerine",
  },
  {
    number: "03",
    title: "Praktikkan",
    description:
      "Uji daya ingatmu melalui kuis visual interaktif dengan umpan balik langsung dan kumpulkan XP untuk menjaga ritme belajar.",
    actionLabel: "Coba kuis singkat",
    href: "/kuis",
    barColor: "bg-lime",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="cara-kerja"
      className="border-b border-ivory-border bg-ivory py-20 lg:py-28"
    >
      <Container>
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <span className="font-mono text-xs tracking-wider text-ink-muted">
              ALUR BELAJAR TERSTRUKTUR
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-[-0.025em] text-ink sm:text-4xl">
              Tiga langkah sederhana untuk mulai berisyarat.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink-secondary">
            Dirancang bertahap dari pengamatan visual hingga praktik aktif agar
            pemula tidak merasa kewalahan.
          </p>
        </div>

        {/* Horizontal Editorial Steps with Crisp Hairlines */}
        <div className="mt-12 grid grid-cols-1 border-t border-ivory-border lg:grid-cols-3">
          {STEPS.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45, delay: index * 0.1 }}
              className="group flex flex-col justify-between border-b border-ivory-border py-8 lg:border-b-0 lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0 lg:last:pr-0"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-3xl font-medium tracking-tight text-ink">
                    {step.number}
                  </span>
                  <span
                    className={`h-2 w-12 ${step.barColor}`}
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-6 font-display text-2xl font-bold text-ink">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                  {step.description}
                </p>
              </div>

              <div className="mt-8">
                <Link
                  href={step.href}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition-colors group-hover:text-cobalt"
                >
                  {step.actionLabel}
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  );
}
