import Link from "next/link";
import { Award, BookOpen, Camera, ChartNoAxesColumn, ChevronRight, Hand, Layers, Puzzle, Trophy } from "lucide-react";
import { HeroHand } from "@/components/landing/HeroHand";
import { TryQuiz } from "@/components/landing/TryQuiz";
import { ButtonLink } from "@/components/ui/Button";
import { LessonPicture } from "@/components/ui/SignMedia";
import { Stage } from "@/components/ui/Stage";
import curriculum from "@/lib/data/curriculum.json";
import { lessonsOf } from "@/lib/learning";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { LmsCourse } from "@/types/lms";

const STEPS = [
  {
    icon: BookOpen,
    look: "bg-tangerine",
    title: "Belajar",
    text: "Satu gagasan per layar, dengan tangan yang bisa kamu putar.",
  },
  { icon: Layers, look: "bg-lime", title: "Latihan", text: "Balik kartu, tirukan angka dan huruf di depan kamera, lalu ulang yang belum hafal." },
  { icon: Puzzle, look: "bg-lavender", title: "Tantangan", text: "Pasangkan, urutkan, dan tebak dalam kuis singkat." },
  {
    icon: Award,
    look: "bg-stage",
    title: "Kuasai",
    text: "Lulus kuis akhir, lalu ujian praktik di kursus yang memilikinya.",
  },
];

const STORY_LOOKS = ["bg-tangerine-soft", "bg-lavender-soft", "bg-lime-soft", "bg-accent-soft"];

const FEATURES = [
  { icon: Hand, title: "Visual lebih dulu", text: "Bentuk tangan tampil besar dan bisa dilihat dari segala sisi." },
  { icon: Puzzle, title: "Enam jenis soal", text: "Jawabanmu langsung diperiksa, lengkap dengan penjelasannya." },
  {
    icon: Trophy,
    title: "XP, level, dan runtun",
    text: "Didapat dari belajar dan jawaban benar, bukan dari menekan tombol.",
  },
  {
    icon: ChartNoAxesColumn,
    title: "Progres yang jelas",
    text: "Kamu selalu tahu pelajaran berikutnya dan sejauh apa kamu melangkah.",
  },
];

/** Told with the lessons themselves, so every claim keeps its source. */
const STORY = (curriculum as unknown as LmsCourse[])
  .flatMap(lessonsOf)
  .filter((lesson) => ["apa-itu-bisindo", "komunikasi-visual"].includes(lesson.slug))
  .flatMap((lesson) => lesson.contents)
  .filter((step) => step.payload.source)
  .slice(0, 4)
  .map(({ id, title, payload }) => ({
    id,
    title,
    ...(payload as { body: string; source: { url: string; label: string } }),
  }));

export default function HomePage() {
  // shortcut: the built-in courses, not what an admin changed in the database; load them there once that matters.
  const courses = (curriculum as unknown as LmsCourse[]).filter((course) => lessonsOf(course).length > 0);
  const start = isSupabaseConfigured() ? "/daftar" : "/dashboard";
  return (
    <div className="mx-auto max-w-5xl px-5 lg:px-0">
      <section className="grid items-center gap-8 pt-4 md:grid-cols-2 md:gap-12 md:pt-8">
        <div>
          <h1 className="text-balance text-[2.75rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Belajar BISINDO, satu isyarat setiap hari
          </h1>
          <p className="mt-5 max-w-md text-lg text-ink-soft">
            Pelajaran singkat, kartu, dan kuis yang membuatmu ingin kembali besok.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={start} className="sm:px-8">
              Mulai belajar
            </ButtonLink>
            <ButtonLink href="/kursus" variant="secondary" className="sm:px-8">
              Jelajahi materi
            </ButtonLink>
          </div>
        </div>
        <HeroHand />
      </section>

      <section className="mt-20">
        <h2 className="text-title">Coba dulu, tanpa akun</h2>
        <p className="mb-6 mt-2 text-ink-soft">Tiga soal singkat. Lihat jarinya, tebak angkanya.</p>
        <TryQuiz start={isSupabaseConfigured() ? "/daftar" : "/belajar/apa-itu-bisindo"} />
      </section>

      <section id="cara" className="mt-20 scroll-mt-6">
        <h2 className="text-title">Cara belajarnya</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {STEPS.map(({ icon: Icon, look, title, text }, i) => (
            <li
              key={title}
              className={`group relative rounded-3xl p-5 transition-transform hover:-translate-y-1 ${look}`}
            >
              {i > 0 && <span aria-hidden="true" className="absolute -left-4 top-11 hidden h-2 w-4 bg-line lg:block" />}
              <span className="flex items-center justify-between">
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-card text-heading"
                >
                  {i + 1}
                </span>
                <Icon
                  className="h-8 w-8 transition-transform group-hover:-rotate-12 group-hover:scale-110"
                  aria-hidden="true"
                />
              </span>
              <h3 className="mt-8 text-heading">{title}</h3>
              <p className="mt-1">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-20 grid gap-10 md:grid-cols-[2fr_3fr]">
        <div>
          <h2 className="text-balance text-title">Dibuat supaya kamu ingat, bukan hanya menonton</h2>
          <div className="mt-6 rounded-3xl bg-accent-soft p-5">
            <Camera className="h-7 w-7 text-accent" aria-hidden="true" />
            <h3 className="mt-3 font-bold">Latihan gerakan dengan kamera</h3>
            <p className="mt-1 text-sm">
              Untuk angka dan sebagian besar huruf, kamera membandingkan bentuk jarimu dengan video tim kami. Isyarat lain kamu bandingkan sendiri dengan contohnya.
            </p>
          </div>
        </div>
        <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon className="h-7 w-7 text-primary" aria-hidden="true" />
              <h3 className="mt-3 font-bold">{title}</h3>
              <p className="mt-1 text-ink-soft">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="kursus" className="mt-20 scroll-mt-6">
        <h2 className="text-title">Mulai dari sini</h2>
        <ul className="mt-6 grid gap-6 md:grid-cols-2">
          {courses.map((course) => (
            <li key={course.id}>
              <Link
                href={`/kursus/${course.slug}`}
                className="group flex h-full overflow-hidden rounded-3xl border border-line/60 bg-card shadow-card transition hover:-translate-y-1 hover:border-primary active:translate-y-0"
              >
                <Stage className="w-32 shrink-0 rounded-none sm:w-40">
                  <LessonPicture lesson={lessonsOf(course).at(-1)!} className="absolute inset-0" />
                </Stage>
                <span className="p-5">
                  <span className="flex items-center gap-1 text-heading">
                    {course.title}
                    <ChevronRight
                      className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="mt-1 block text-ink-soft">{course.description}</span>
                  <span className="mt-3 block text-sm font-semibold">
                    {course.difficulty}, {lessonsOf(course).length} pelajaran
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-20">
        <h2 className="text-title">Kenalan dengan BISINDO</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-2">
          {STORY.map(({ id, title, body, source }, i) => (
            <li key={id} className={`flex flex-col rounded-3xl p-6 ${STORY_LOOKS[i]}`}>
              <h3 className="text-heading">{title}</h3>
              <p className="mt-2 text-lg">{body}</p>
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="mt-auto inline-flex min-h-11 items-end text-sm underline underline-offset-4 hover:no-underline"
              >
                Sumber: {source.label}
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section className="my-20 rounded-3xl bg-primary px-6 py-12 text-center text-white sm:px-12">
        <h2 className="text-balance text-display">Pelajaran pertamamu selesai dalam 4 menit</h2>
        <ButtonLink href={start} variant="secondary" className="mt-7 border-transparent bg-stage px-10 hover:bg-white">
          Mulai belajar
        </ButtonLink>
        <p className="mx-auto mt-8 max-w-xl text-sm">
          Ilustrasi dan video di sini belum diverifikasi sebagai BISINDO. IsyaratIN adalah
          tempat belajar, bukan penerjemah bahasa isyarat.
        </p>
      </section>
    </div>
  );
}
