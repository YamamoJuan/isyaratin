"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Shield,
} from "lucide-react";
import { Container } from "@/components/layout/Container";
import { createClient } from "@/lib/supabase/client";
import { fetchLearningPaths } from "@/lib/lms/repository";
import { useAuth } from "@/lib/context/AuthContext";
import type { LmsLearningPath } from "@/types/lms";
import { cn } from "@/lib/utils";

export function AdminCmsClient({
  isSupabaseReady,
}: {
  isSupabaseReady: boolean;
}) {
  const { notify } = useAuth();
  const [paths, setPaths] = useState<LmsLearningPath[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Create Course form state
  const [selectedPathId, setSelectedPathId] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [courseSlug, setCourseSlug] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseDiff, setCourseDiff] = useState<"Pemula" | "Dasar" | "Menengah">(
    "Pemula"
  );

  const loadData = async () => {
    setLoading(true);
    const res = await fetchLearningPaths();
    setPaths(res.paths);
    if (!selectedPathId && res.paths[0]) {
      setSelectedPathId(res.paths[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim() || !courseSlug.trim() || !selectedPathId) {
      notify({
        title: "Lengkapi data kursus",
        description: "Judul, slug, dan jalur pembelajaran wajib diisi.",
        tone: "error",
      });
      return;
    }

    if (!isSupabaseReady) {
      notify({
        title: "Mode Pratinjau",
        description: "Hubungkan Supabase di .env.local untuk menyimpan ke database.",
        tone: "info",
      });
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setSaving(true);
    const { error } = await supabase.from("courses").insert({
      learning_path_id: selectedPathId,
      title: courseTitle.trim(),
      slug: courseSlug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-"),
      description: courseDesc.trim(),
      difficulty: courseDiff,
      is_published: false,
      is_illustrative_placeholder: true,
    });
    setSaving(false);

    if (error) {
      notify({
        title: "Gagal membuat kursus",
        description: error.message,
        tone: "error",
      });
      return;
    }

    setCourseTitle("");
    setCourseSlug("");
    setCourseDesc("");
    notify({
      title: "Kursus baru dibuat (Draf)",
      description: "Ubah status ke Dipublikasikan saat materi siap.",
      tone: "success",
    });
    await loadData();
  };

  const toggleCoursePublish = async (courseId: string, current: boolean) => {
    if (!isSupabaseReady) {
      notify({
        title: "Mode Pratinjau",
        description: "Perubahan status memerlukan koneksi Supabase aktif.",
        tone: "info",
      });
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("courses")
      .update({ is_published: !current })
      .eq("id", courseId);

    if (error) {
      notify({
        title: "Gagal mengubah status publikasi",
        description: error.message,
        tone: "error",
      });
      return;
    }

    notify({
      title: !current ? "Kursus dipublikasikan" : "Kursus dikembalikan ke draf",
      tone: "success",
    });
    await loadData();
  };

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <Container>
        <div className="flex flex-col justify-between gap-4 border-b border-ivory-border pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-xs text-cobalt">
              <Shield className="h-3.5 w-3.5" />
              PANEL ADMIN CMS · ROLE-BASED ACCESS
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
              Manajemen Kurikulum IsyaratIN
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Kelola jalur belajar, kursus, modul, pelajaran, serta status
              publikasi secara aman melalui RLS khusus admin.
            </p>
          </div>
          {!isSupabaseReady && (
            <span className="rounded-sharp border border-tangerine bg-tangerine-soft px-3 py-1.5 font-mono text-xs text-ink">
              Mode Pratinjau (.env.local belum diisi)
            </span>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Create Course Form */}
          <div className="lg:col-span-4">
            <form
              onSubmit={handleCreateCourse}
              className="rounded-editorial border border-ivory-border bg-white p-6 shadow-subtle lg:sticky lg:top-24"
            >
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <Plus className="h-4 w-4 text-cobalt" />
                Tambah Kursus Baru
              </h2>
              <p className="mt-1 text-xs text-ink-secondary">
                Kursus baru otomatis berstatus draf hingga dipublikasikan.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-ink">
                    Jalur Pembelajaran
                  </label>
                  <select
                    value={selectedPathId}
                    onChange={(e) => setSelectedPathId(e.target.value)}
                    className="mt-1 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3 py-2 text-sm text-ink focus:border-cobalt focus:bg-white focus:outline-none"
                  >
                    {paths.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">
                    Judul Kursus
                  </label>
                  <input
                    type="text"
                    value={courseTitle}
                    onChange={(e) => {
                      setCourseTitle(e.target.value);
                      if (!courseSlug) {
                        setCourseSlug(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/(^-|-$)/g, "")
                        );
                      }
                    }}
                    placeholder="Contoh: Percakapan di Kampus"
                    className="mt-1 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3 py-2 text-sm text-ink focus:border-cobalt focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">
                    Slug URL
                  </label>
                  <input
                    type="text"
                    value={courseSlug}
                    onChange={(e) => setCourseSlug(e.target.value)}
                    placeholder="percakapan-di-kampus"
                    className="mt-1 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3 py-2 font-mono text-xs text-ink focus:border-cobalt focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">
                    Tingkat Kesulitan
                  </label>
                  <select
                    value={courseDiff}
                    onChange={(e) =>
                      setCourseDiff(
                        e.target.value as "Pemula" | "Dasar" | "Menengah"
                      )
                    }
                    className="mt-1 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3 py-2 text-sm text-ink focus:border-cobalt focus:bg-white focus:outline-none"
                  >
                    <option value="Pemula">Pemula</option>
                    <option value="Dasar">Dasar</option>
                    <option value="Menengah">Menengah</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">
                    Deskripsi Singkat
                  </label>
                  <textarea
                    rows={3}
                    value={courseDesc}
                    onChange={(e) => setCourseDesc(e.target.value)}
                    placeholder="Ringkasan materi yang akan dipelajari..."
                    className="mt-1 w-full rounded-sharp border border-ivory-border bg-ivory/50 px-3 py-2 text-sm text-ink focus:border-cobalt focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-sharp bg-cobalt px-4 py-2.5 text-sm font-semibold text-white shadow-tactile-cobalt hover:bg-cobalt-electric disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Simpan Kursus (Draf)
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right: Structured Curriculum Overview */}
          <div className="space-y-6 lg:col-span-8">
            {loading ? (
              <div className="h-64 animate-pulse rounded-editorial border border-ivory-border bg-white" />
            ) : (
              paths.map((path) => (
                <section
                  key={path.id}
                  className="overflow-hidden rounded-editorial border border-ivory-border bg-white"
                >
                  <div className="flex items-center justify-between border-b border-ivory-border bg-ivory/70 px-6 py-4">
                    <div>
                      <p className="font-mono text-[11px] text-ink-muted">
                        LEARNING PATH · {path.slug}
                      </p>
                      <h3 className="font-display text-lg font-bold text-ink">
                        {path.title}
                      </h3>
                    </div>
                    <span className="font-mono text-xs text-ink-secondary">
                      {path.courses.length} kursus
                    </span>
                  </div>

                  <div className="divide-y divide-ivory-border">
                    {path.courses.length === 0 ? (
                      <p className="px-6 py-4 text-xs text-ink-muted">
                        Belum ada kursus pada jalur ini.
                      </p>
                    ) : (
                      path.courses.map((course) => {
                        const lessonCount = course.modules.reduce(
                          (acc, m) => acc + m.lessons.length,
                          0
                        );
                        return (
                          <div
                            key={course.id}
                            className="flex flex-col justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-display text-sm font-bold text-ink">
                                  {course.title}
                                </p>
                                <span
                                  className={cn(
                                    "rounded-sharp px-2 py-0.5 font-mono text-[10px] font-semibold",
                                    course.is_published
                                      ? "bg-lime-soft text-[#4E6B0E]"
                                      : "bg-ivory-deep text-ink-secondary"
                                  )}
                                >
                                  {course.is_published ? "Publik" : "Draf"}
                                </span>
                              </div>
                              <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                                /{course.slug} · {course.modules.length} modul ·{" "}
                                {lessonCount} pelajaran
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                toggleCoursePublish(
                                  course.id,
                                  course.is_published
                                )
                              }
                              className="inline-flex items-center gap-1.5 self-start rounded-sharp border border-ivory-border bg-ivory px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-cobalt hover:text-cobalt sm:self-center"
                            >
                              {course.is_published ? (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" />
                                  Jadikan Draf
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3.5 w-3.5" />
                                  Publikasikan
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>
              ))
            )}
          </div>
        </div>
      </Container>
    </div>
  );
}
