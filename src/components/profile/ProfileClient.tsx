"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Lock } from "lucide-react";
import { DemoStats } from "@/components/dashboard/DemoStats";
import { Avatar } from "@/components/profile/Avatar";
import { useAchievements } from "@/components/profile/useAchievements";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, Message, Notice, ProgressBar } from "@/components/ui/feedback";
import { useAuth } from "@/lib/context/AuthContext";
import { useLearning } from "@/lib/context/LearningContext";
import { getLevelInfo } from "@/lib/gamification";
import { courseProgress, lessonsOf } from "@/lib/learning";
import { cn } from "@/lib/utils";

const Loading = () => (
  <p role="status" className="py-20 text-center text-ink-soft">
    Memuat…
  </p>
);

function LoadFailed({ text, retry }: { text: string; retry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Notice tone="bad" role="alert" className="w-full">
        {text}
      </Notice>
      <Button variant="secondary" onClick={retry}>
        Muat ulang
      </Button>
    </div>
  );
}

function Achievements({ earned }: { earned: string[] }) {
  const { list, load } = useAchievements();
  if (list === "loading") return <Loading />;
  if (list === "error") return <LoadFailed text="Pencapaian gagal dimuat." retry={load} />;

  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((item) => {
        const has = earned.includes(item.code);
        const Icon = has ? Award : Lock;
        return (
          <li
            key={item.code}
            className={cn("flex items-start gap-3 rounded-2xl p-4", has ? "bg-lavender" : "border border-line bg-card")}
          >
            <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="font-bold">
                {item.title}
                <span className="sr-only">{has ? ", sudah diraih" : ", belum diraih"}</span>
              </h3>
              <p className="text-sm">{item.description}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function LearningProgress() {
  const { status, progress, reload } = useLearning();
  if (status === "loading") return <Loading />;
  if (status === "error") return <LoadFailed text="Progres gagal dimuat." retry={reload} />;

  const { level, name, progressPercent, xpToNext } = getLevelInfo(progress.xp);
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl bg-lime-soft p-4">
        <p className="font-semibold">
          Level {level}, {name}
        </p>
        <ProgressBar value={progressPercent} label={`Kemajuan level ${level}`} className="my-2 bg-card" />
        <p className="text-sm text-ink-soft">
          {progress.xp} XP{xpToNext > 0 && `, ${xpToNext} lagi ke level ${level + 1}`}
        </p>
      </div>
      <div className="rounded-2xl bg-tangerine-soft p-4">
        <p className="font-semibold">Runtun {progress.streak} hari</p>
        <p className="mt-1 text-sm text-ink-soft">
          {progress.streak === 0 ? "Belajar hari ini untuk memulai." : `Terpanjang ${progress.longestStreak} hari.`}
        </p>
      </div>
      <div className="rounded-2xl bg-lavender-soft p-4">
        <p className="font-semibold">{progress.completedLessonIds.length} pelajaran selesai</p>
        {progress.stats && progress.stats.answered > 0 && (
          <p className="mt-1 text-sm text-ink-soft">
            {progress.stats.correct} dari {progress.stats.answered} jawaban kuis benar
          </p>
        )}
      </div>
    </div>
  );
}

function DemoProfile() {
  const { status, courses, progress, reload } = useLearning();
  if (status === "loading") return <Loading />;
  if (status === "error") {
    return (
      <Message title="Profil gagal dimuat">
        <Button onClick={reload}>Muat ulang</Button>
      </Message>
    );
  }
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-5 py-8 sm:py-12">
      <h1 className="text-title">Progresmu</h1>
      <DemoStats progress={progress} />
      <Card>
        <h2 className="text-heading">Kursus</h2>
        <ul className="mt-4 space-y-5">
          {courses
            .filter((course) => lessonsOf(course).length > 0)
            .map((course) => {
              const { done, total, percent } = courseProgress(course, progress.completedLessonIds);
              return (
                <li key={course.id}>
                  <Link href={`/kursus/${course.slug}`} className="group block">
                    <span className="flex justify-between gap-3">
                      <span className="font-semibold group-hover:text-primary">{course.title}</span>
                      <span className="shrink-0 text-sm tabular-nums text-ink-soft">
                        {done}/{total}
                      </span>
                    </span>
                    <ProgressBar value={percent} label={`Progres ${course.title}`} className="mt-2" />
                  </Link>
                </li>
              );
            })}
        </ul>
      </Card>
      <Notice>
        Mode demo tidak memakai akun. Progresmu tersimpan di browser ini saja. XP, runtun, dan pencapaian membutuhkan
        akun.
      </Notice>
      <ButtonLink href="/dashboard" className="w-full sm:w-auto sm:px-10">
        Lanjut belajar
      </ButtonLink>
    </div>
  );
}

export function ProfileClient() {
  const { user, profile, loading, isConfigured, refreshProfile, signOut } = useAuth();
  const { progress } = useLearning();
  const router = useRouter();

  if (!isConfigured) return <DemoProfile />;
  if (loading) return <Loading />;
  if (!user) {
    return (
      <Message title="Kamu belum masuk">
        <ButtonLink href="/masuk?redirect=/profil">Masuk</ButtonLink>
      </Message>
    );
  }

  const logOut = async () => {
    if (await signOut()) router.push("/");
  };

  if (!profile) {
    return (
      <Message title="Profil gagal dimuat" text="Periksa koneksimu, lalu coba lagi.">
        <Button onClick={refreshProfile}>Muat ulang</Button>
        <Button variant="secondary" onClick={logOut}>
          Keluar
        </Button>
      </Message>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:py-12">
      <div className="flex items-center gap-4">
        <Avatar name={profile.full_name} seed={profile.avatar_seed} className="h-16 w-16 text-title" />
        <h1 className="min-w-0 break-words text-title">{profile.full_name}</h1>
      </div>

      <div className="mt-8 grid items-start gap-6 md:grid-cols-2">
        <Card>
          <h2 className="mb-6 text-heading">Perkembangan</h2>
          <LearningProgress />
        </Card>
        <Card>
          <h2 className="mb-6 text-heading">Pengaturan</h2>
          <ProfileForm profile={profile} />
        </Card>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 text-heading">Pencapaian</h2>
        <Achievements earned={progress.achievementCodes} />
      </section>

      <div className="mt-12 flex flex-wrap gap-3 border-t border-line pt-6">
        <Button variant="secondary" onClick={logOut}>
          Keluar
        </Button>
        {profile.role === "admin" && (
          <ButtonLink href="/admin" variant="quiet">
            Kelola kursus
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
