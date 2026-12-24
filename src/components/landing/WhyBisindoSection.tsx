"use client";

import React from "react";
import { motion } from "framer-motion";
import { Container } from "@/components/layout/Container";

export function WhyBisindoSection() {
  return (
    <section
      id="tentang"
      className="border-b border-ivory-border bg-white py-20 lg:py-28"
    >
      <Container>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Narrative Anchor */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-5"
          >
            <div className="flex items-center gap-3">
              <span className="h-5 w-1.5 bg-tangerine" aria-hidden="true" />
              <span className="font-mono text-xs tracking-wider text-ink-muted">
                MENGAPA BISINDO PENTING
              </span>
            </div>

            <h2 className="mt-5 font-display text-3xl font-bold leading-[1.12] tracking-[-0.025em] text-ink sm:text-4xl lg:text-[2.65rem]">
              Komunikasi adalah hak semua orang.
            </h2>

            <p className="mt-6 text-base leading-relaxed text-ink-secondary">
              Di Indonesia, jutaan teman Tuli berkomunikasi sehari-hari
              menggunakan <strong className="font-semibold text-ink">BISINDO</strong>{" "}
              (Bahasa Isyarat Indonesia) — bahasa alami yang tumbuh dan hidup di
              tengah komunitas, kaya akan ekspresi wajah, ritme tangan, dan
              kedekatan manusia.
            </p>

            <p className="mt-4 text-base leading-relaxed text-ink-secondary">
              Namun bagi banyak pemula, belajar bahasa isyarat sering terasa
              sulit dimulai karena materi gambar datar sulit menunjukkan sudut
              jari dan ruang gerak yang sebenarnya. IsyaratIN hadir menjembatani
              langkah pertama itu.
            </p>
          </motion.div>

          {/* Right Asymmetric Editorial Composition */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 lg:col-span-7">
            {/* Primary Cobalt Editorial Block */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="flex flex-col justify-between rounded-editorial bg-cobalt p-7 text-white sm:col-span-7 sm:p-8"
            >
              <div>
                <span className="font-mono text-xs text-sky-soft">
                  KONTEKS BAHASA
                </span>
                <h3 className="mt-3 font-display text-2xl font-bold leading-snug">
                  BISINDO bukan sekadar terjemahan huruf.
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/85">
                  Berbeda dengan SIBI yang disusun mengikuti struktur Bahasa
                  Indonesia lisan secara baku, BISINDO lahir alami dari
                  komunitas Tuli Indonesia — menggunakan kedua tangan, arah
                  pandang, dan mimik wajah sebagai satu kesatuan makna.
                </p>
              </div>
              <div className="mt-8 flex items-center gap-3 border-t border-white/20 pt-5 text-xs text-sky-soft">
                <span className="h-2 w-2 rounded-full bg-lime" />
                <span>Menghormati variasi daerah dan budaya Tuli Indonesia</span>
              </div>
            </motion.div>

            {/* Stacked Editorial Notes */}
            <div className="flex flex-col gap-6 sm:col-span-5">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.5, delay: 0.18 }}
                className="rounded-editorial border border-ivory-border bg-ivory p-6"
              >
                <p className="font-mono text-xs text-ink-muted">
                  KENAPA VISUAL 3D?
                </p>
                <p className="mt-3 font-display text-lg font-bold leading-snug text-ink">
                  Lihat sudut jari dari depan, samping, hingga atas.
                </p>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  Satu sudut foto sering menyembunyikan posisi ibu jari. Model 3D
                  membuat setiap lengkungan dapat diamati utuh.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.5, delay: 0.24 }}
                className="rounded-editorial bg-lime p-6 text-ink"
              >
                <p className="font-mono text-xs text-ink/70">
                  LANGKAH KECIL, DAMPAK BESAR
                </p>
                <p className="mt-2 font-display text-base font-bold leading-snug">
                  Menyapa dengan satu isyarat sederhana sudah cukup membuka ruang
                  yang lebih ramah dan setara.
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
