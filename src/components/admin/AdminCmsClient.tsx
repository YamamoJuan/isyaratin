"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Message, Notice } from "@/components/ui/feedback";
import { useAuth } from "@/lib/context/AuthContext";
import { lessonsOf } from "@/lib/learning";
import { fetchLearningPaths, isSchemaError } from "@/lib/lms/repository";
import { createClient } from "@/lib/supabase/client";
import type { LmsCourse, LmsLearningPath } from "@/types/lms";

const FIELD = "mt-1.5 min-h-12 w-full rounded-xl border border-line bg-card px-4";

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function CreateCourse({ paths, onCreated }: { paths: LmsLearningPath[]; onCreated: () => Promise<void> }) {
  const [saving, setSaving] = useState(false);
  const [outcome, setOutcome] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const value = (name: string) => String(new FormData(form).get(name)).trim();
    const title = value("title");
    const slug = slugify(value("slug") || title);
    if (!title || !slug) {
      setOutcome({ tone: "bad", text: "Isi judul dengan huruf atau angka." });
      return;
    }
    setOutcome(null);
    setSaving(true);
    const { error } = await createClient()!.from("courses").insert({
      learning_path_id: value("path"),
      title,
      slug,
      description: value("description"),
      difficulty: value("difficulty"),
      is_published: false,
      is_illustrative_placeholder: true,
    });
    if (!error) {
      form.reset();
      await onCreated();
    }
    setSaving(false);
    setOutcome(
      error
        ? {
            tone: "bad",
            // 23505: unique violation
            text: error.code === "23505" ? "Alamat itu sudah dipakai." : `Kursus belum tersimpan: ${error.message}`,
          }
        : { tone: "good", text: "Kursus tersimpan sebagai draf." }
    );
  };

  return (
    <form onSubmit={create} className="flex flex-col gap-4">
      <label className="font-semibold">
        Judul
        <input name="title" required className={`${FIELD} font-normal`} />
      </label>
      <label className="font-semibold">
        Alamat
        <input name="slug" placeholder="Otomatis dari judul" className={`${FIELD} font-normal placeholder:text-ink-soft`} />
      </label>
      <label className="font-semibold">
        Jalur belajar
        <select name="path" className={`${FIELD} font-normal`}>
          {paths.map((path) => (
            <option key={path.id} value={path.id}>
              {path.title}
            </option>
          ))}
        </select>
      </label>
      <label className="font-semibold">
        Tingkat
        <select name="difficulty" className={`${FIELD} font-normal`}>
          <option>Pemula</option>
          <option>Dasar</option>
          <option>Menengah</option>
        </select>
      </label>
      <label className="font-semibold">
        Deskripsi
        <textarea name="description" rows={3} className={`${FIELD} py-3 font-normal`} />
      </label>
      <div role="status">{outcome && <Notice tone={outcome.tone}>{outcome.text}</Notice>}</div>
      <Button type="submit" busy={saving}>
        Simpan draf
      </Button>
    </form>
  );
}

function CourseRow({ course, onChanged }: { course: LmsCourse; onChanged: () => Promise<void> }) {
  const { notify } = useAuth();
  const [saving, setSaving] = useState(false);

  const togglePublished = async () => {
    setSaving(true);
    const { error } = await createClient()!
      .from("courses")
      .update({ is_published: !course.is_published })
      .eq("id", course.id);
    if (error) notify({ title: "Status belum berubah", description: error.message, tone: "error" });
    else await onChanged();
    setSaving(false);
  };

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
      <div className="min-w-0">
        <p className="font-semibold">{course.title}</p>
        <p className="break-words text-sm text-ink-soft">
          {course.is_published ? "Publik" : "Draf"}, {course.modules.length} modul, {lessonsOf(course).length} pelajaran
        </p>
      </div>
      <Button
        variant="secondary"
        busy={saving}
        onClick={togglePublished}
        aria-label={`${course.is_published ? "Jadikan draf" : "Publikasikan"}: ${course.title}`}
      >
        {course.is_published ? "Jadikan draf" : "Publikasikan"}
      </Button>
    </li>
  );
}

export function AdminCmsClient() {
  const [paths, setPaths] = useState<LmsLearningPath[] | "loading" | "error" | "schema">("loading");

  const load = useCallback(async () => {
    try {
      setPaths(await fetchLearningPaths());
    } catch (error) {
      console.error("Courses could not be loaded:", error);
      setPaths(isSchemaError(error) ? "schema" : "error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (paths === "loading") {
    return (
      <p role="status" className="py-20 text-center text-ink-soft">
        Memuat…
      </p>
    );
  }
  if (paths === "schema") {
    return (
      <Message title="Database belum diperbarui" text="Terapkan migration sampai 009. Langkahnya ada di SUPABASE_SETUP.md.">
        <Button onClick={load}>Muat ulang</Button>
      </Message>
    );
  }
  if (paths === "error" || paths.length === 0) {
    return (
      <Message
        title={paths === "error" ? "Kursus gagal dimuat" : "Belum ada jalur belajar"}
        text={paths === "error" ? "Periksa koneksimu, lalu coba lagi." : "Kursus baru membutuhkan jalur belajar di database."}
      >
        <Button onClick={load}>Muat ulang</Button>
      </Message>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:py-12">
      <h1 className="text-title">Kelola kursus</h1>
      <div className="mt-8 grid gap-12 md:grid-cols-[1fr_20rem] md:gap-16">
        <div className="flex min-w-0 flex-col gap-12">
          {paths.map((path) => (
            <section key={path.id}>
              <h2 className="text-heading">{path.title}</h2>
              {path.courses.length === 0 ? (
                <p className="mt-2 text-ink-soft">Belum ada kursus.</p>
              ) : (
                <ul className="mt-2 divide-y divide-line">
                  {path.courses.map((course) => (
                    <CourseRow key={course.id} course={course} onChanged={load} />
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
        <section>
          <h2 className="mb-4 text-heading">Kursus baru</h2>
          <CreateCourse paths={paths} onCreated={load} />
        </section>
      </div>
    </div>
  );
}
