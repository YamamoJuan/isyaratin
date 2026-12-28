"use client";

import { useEffect, useState } from "react";
import { SignCamera, type HeldSign } from "@/components/practice/SignCamera";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Confetti, Rewards } from "@/components/ui/Celebration";
import { Notice, ProgressBar } from "@/components/ui/feedback";
import { StepHeading } from "@/components/ui/StepHeading";
import type { ExamRequest, ExamResult } from "@/lib/assessment/contract";
import { judgeHold } from "@/lib/assessment/judge";
import { useLearning } from "@/lib/context/LearningContext";
import { isShapeLabel } from "@/lib/gesture/handshape";
import { rpc } from "@/lib/lms/repository";
import type { LmsCourse, PracticalAssessment } from "@/types/lms";

/** Shown whenever this exam cannot be taken, whatever the reason. */
export function ExamUnavailable() {
  return (
    <Notice className="mt-4">
      <strong>Status: menunggu ujian praktik.</strong> Penilaian lewat kamera belum tersedia, jadi ujian belum bisa diambil dan
      kursus belum selesai. Progresmu tetap tersimpan.
    </Notice>
  );
}

/** The start button, once the server says that it can record results. */
export function StartExam({ courseId, onStart }: { courseId: string; onStart: (attemptId: string) => void }) {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [starting, setStarting] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/api/assessment")
      .then((response) => response.json())
      .then((answer) => setAvailable(answer.available === true))
      // Offline, not closed: starting then reports the connection.
      .catch(() => setAvailable(true));
  }, []);

  const start = async () => {
    setStarting(true);
    setFailed(false);
    try {
      onStart(await rpc<string>("start_assessment_secure", { p_course_id: courseId }));
    } catch (error) {
      console.error("The exam could not start:", error);
      setFailed(true);
      setStarting(false);
    }
  };

  if (available === false) return <ExamUnavailable />;
  return (
    <div className="mt-4">
      <Button onClick={start} busy={starting || available === null} className="w-full sm:w-auto">
        Mulai ujian
      </Button>
      {failed && (
        <Notice tone="bad" role="alert" className="mt-3">
          Ujian belum bisa dimulai. Periksa koneksi internetmu, lalu coba lagi.
        </Notice>
      )}
    </div>
  );
}

type Sending = "sending" | "retry" | "closed";

/** Sending the same pictures again cannot help with these: the attempt or the pictures were refused. */
const REFUSED = [404, 409, 413, 422];

/** One attempt: a sign at a time until all were held or skipped, then the result. */
export function PracticalExam({
  attemptId,
  course,
  tasks,
  onRestart,
}: {
  attemptId: string;
  course: LmsCourse;
  tasks: PracticalAssessment["tasks"];
  onRestart: () => void;
}) {
  const { reload, progress } = useLearning();
  /** One entry per finished sign, null when skipped. */
  const [signs, setSigns] = useState<(HeldSign | null)[]>([]);
  /** Holds the camera accepted but the server would not. */
  const [rejected, setRejected] = useState(0);
  const [sending, setSending] = useState<Sending>("sending");
  const [result, setResult] = useState<ExamResult | null>(null);

  const send = async (all: (HeldSign | null)[]) => {
    setSending("sending");
    const request: ExamRequest = { attempt_id: attemptId, signs: {} };
    tasks.forEach(({ label }, i) => {
      const held = all[i];
      if (held) request.signs[label] = held;
    });
    try {
      const response = await fetch("/api/assessment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      if (!response.ok) {
        setSending(REFUSED.includes(response.status) ? "closed" : "retry");
        return;
      }
      const answer: ExamResult = await response.json();
      await reload(); // first, so the streak next to the XP is today's
      setResult(answer);
    } catch {
      setSending("retry");
    }
  };

  const finishSign = (held: HeldSign | null) => {
    const all = [...signs, held];
    setSigns(all);
    if (all.length === tasks.length) void send(all);
  };

  if (result) {
    const { passed, score, failed, reward } = result;
    return (
      <>
        {passed && <Confetti />}
        <StepHeading key="result" className="text-display">
          {passed ? "Kamu lulus" : "Belum lulus"}
        </StepHeading>
        <p className="mt-2 text-lg">
          Nilaimu {score}%. {passed ? "Kursus ini selesai." : `Nilai lulus ${course.assessment?.pass_score}%.`}
        </p>
        {passed && reward && <Rewards rewards={[{ ...reward, current_streak: progress.streak }]} />}
        {!passed &&
          reward?.newly_unlocked_achievements.map(({ code, title }) => (
            <Notice key={code} tone="good" className="mt-4">
              Pencapaian baru: <strong>{title}</strong>
            </Notice>
          ))}
        {failed.length > 0 && (
          <section className="mt-6">
            <h2 className="text-heading">Yang belum tepat</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {tasks
                .filter(({ label }) => failed.includes(label))
                .map(({ label, title }) => (
                  <li key={label} className="rounded-xl bg-mist px-3 py-2 font-semibold">
                    {title}
                  </li>
                ))}
            </ul>
          </section>
        )}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {!passed && <Button onClick={onRestart}>Coba lagi</Button>}
          <ButtonLink href={`/kursus/${course.slug}`} variant={passed ? "primary" : "secondary"}>
            Kembali ke kursus
          </ButtonLink>
        </div>
      </>
    );
  }

  const task = tasks[signs.length];
  if (task) {
    // The page offers only exams whose signs can all be checked.
    const { label, title } = task;
    if (!isShapeLabel(label)) return <ExamUnavailable />;
    return (
      <>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          {/* No key: focus on every new sign would scroll the camera's feedback off a phone's screen. */}
          <StepHeading className="text-title">Peragakan {title}</StepHeading>
          <p className="font-semibold">
            {signs.length + 1} dari {tasks.length}
          </p>
        </div>
        <ProgressBar value={Math.round((signs.length / tasks.length) * 100)} label="Progres ujian" className="mb-4 mt-2" />
        <SignCamera
          target={{ label, name: title }}
          attempt={rejected}
          onHeld={(held) => (judgeHold(label, held).verified ? finishSign(held) : setRejected(rejected + 1))}
        />
        <Button variant="quiet" onClick={() => finishSign(null)} className="mt-3 w-full sm:w-auto">
          Lewati isyarat ini
        </Button>
      </>
    );
  }

  return (
    <>
      <StepHeading key="sending" className="text-title">
        {sending === "sending" ? "Memeriksa hasil…" : "Hasil belum tersimpan"}
      </StepHeading>
      {sending === "retry" && (
        <>
          <Notice tone="bad" role="alert" className="mt-4">
            Hasil belum terkirim. Periksa koneksi internetmu dan jangan tutup halaman ini. Kamu tidak perlu mengulang isyaratnya.
          </Notice>
          <Button onClick={() => send(signs)} className="mt-4 w-full sm:w-auto">
            Kirim lagi
          </Button>
        </>
      )}
      {sending === "closed" && (
        <>
          <Notice tone="bad" role="alert" className="mt-4">
            Percobaan ini tidak bisa dinilai lagi. Mungkin ujian dimulai di tab lain.
          </Notice>
          <Button onClick={onRestart} className="mt-4 w-full sm:w-auto">
            Ulangi ujian
          </Button>
        </>
      )}
    </>
  );
}
