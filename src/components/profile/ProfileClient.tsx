"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { Avatar } from "@/components/profile/Avatar";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Message, Notice, ProgressBar } from "@/components/ui/feedback";
import { useAuth } from "@/lib/context/AuthContext";
import { useLearning } from "@/lib/context/LearningContext";
import { getLevelInfo } from "@/lib/gamification";
import { fetchAchievements } from "@/lib/lms/repository";
import type { Achievement } from "@/types/lms";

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
  const [list, setList] = useState<Achievement[] | "loading" | "error">("loading");
  const load = useCallback(() => {
    setList("loading");
    fetchAchievements().then(setList, (error) => {
      console.error("Achievements could not be loaded:", error);
      setList("error");
    });
  }, []);
  useEffect(load, [load]);

  if (list === "loading") return <Loading />;
  if (list === "error") return <LoadFailed text="Pencapaian gagal dimuat." retry={load} />;

  const isEarned = ({ code }: Achievement) => earned.includes(code);
  const todo = list.filter((item) => !isEarned(item));
  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-semibold">Pencapaian</h3>
      <ul className="flex flex-col gap-3">
        {list.filter(isEarned).map((item) => (
          <li key={item.code} className="flex gap-3">
            <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-good" aria-hidden="true" />
            <span>{item.title}</span>
          </li>
        ))}
      </ul>
      {todo.length > 0 && (
        <div className="text-sm text-ink-soft">
          <p>Belum diraih:</p>
          <ul className="mt-2 flex flex-col gap-2">
            {todo.map((item) => (
              <li key={item.code}>{item.description}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function LearningProgress() {
  const { status, progress, reload } = useLearning();
  if (status === "loading") return <Loading />;
  if (status === "error") return <LoadFailed text="Progres gagal dimuat." retry={reload} />;

  const { level, name, progressPercent, xpToNext } = getLevelInfo(progress.xp);
  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="font-semibold">
          Level {level}, {name}
        </p>
        <ProgressBar value={progressPercent} label={`Kemajuan level ${level}`} className="my-2" />
        <p className="text-sm text-ink-soft">
          {progress.xp} XP{xpToNext > 0 && `, ${xpToNext} lagi ke level ${level + 1}`}
        </p>
      </div>
      <div>
        <p className="font-semibold">Runtun {progress.streak} hari</p>
        <p className="mt-1 text-sm text-ink-soft">
          {progress.streak === 0 ? "Belajar hari ini untuk memulai." : `Terpanjang ${progress.longestStreak} hari.`}
        </p>
      </div>
      <Achievements earned={progress.achievementCodes} />
    </div>
  );
}

function DemoProfile() {
  const { status, progress, reload } = useLearning();
  if (status === "loading") return <Loading />;
  if (status === "error") {
    return (
      <Message title="Profil gagal dimuat">
        <Button onClick={reload}>Muat ulang</Button>
      </Message>
    );
  }
  return (
    <Message
      title={`${progress.completedLessonIds.length} pelajaran selesai`}
      text="Mode demo tidak memakai akun. Progresmu tersimpan di browser ini saja."
    >
      <ButtonLink href="/dashboard">Lanjut belajar</ButtonLink>
    </Message>
  );
}

export function ProfileClient() {
  const { user, profile, loading, isConfigured, refreshProfile, signOut } = useAuth();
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

      <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-16">
        <section>
          <h2 className="mb-6 text-heading">Perkembangan</h2>
          <LearningProgress />
        </section>
        <section>
          <h2 className="mb-6 text-heading">Pengaturan</h2>
          <ProfileForm profile={profile} />
        </section>
      </div>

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
