"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, CircleStop, Loader2, Play, RotateCcw, VideoOff, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/feedback";
import { HandImage, Stage } from "@/components/ui/Stage";
import { MAX_FRAMES, MAX_GESTURE_MS, type GestureFrame, type Recognition } from "@/lib/gesture/contract";
import { CameraError, openHandCamera, type CameraProblem } from "@/lib/gesture/handCamera";
import { sendGesture, toFrame, trimEmptyEnds, type SendProblem } from "@/lib/gesture/recording";
import { cn } from "@/lib/utils";

/** Shapes seen in the experimental recordings. Not verified as BISINDO. */
const TARGETS = [
  { label: "ANGKA_1", name: "Angka 1", poseId: "angka_satu" },
  { label: "ANGKA_2", name: "Angka 2", poseId: "angka_dua" },
];

const COUNTDOWN_S = 3;

type Phase = "off" | "opening" | "ready" | "countdown" | "recording" | "sending" | "done";

const PROBLEMS: Record<CameraProblem | SendProblem, string> = {
  camera_unsupported: "Browser ini tidak bisa membuka kamera. Buka halaman lewat http://localhost atau HTTPS di browser terbaru.",
  camera_denied: "Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser, lalu coba lagi.",
  camera_missing: "Kamera tidak ditemukan. Sambungkan kamera, lalu coba lagi.",
  camera_busy: "Kamera tidak bisa dibuka. Tutup aplikasi lain yang memakainya, lalu coba lagi.",
  camera_lost: "Kamera terputus. Periksa sambungannya, lalu nyalakan lagi.",
  detector_failed: "Pendeteksi tangan gagal berjalan. Muat ulang halaman, lalu coba lagi.",
  unauthorized: "Sesi masukmu sudah berakhir. Masuk lagi untuk mengirim rekaman.",
  too_large: "Rekaman terlalu besar. Rekam gerakan yang lebih singkat.",
  invalid_request: "Rekaman tidak bisa dibaca. Coba rekam ulang.",
  ml_unavailable: "Layanan pengenalan gerakan sedang tidak berjalan. Coba lagi nanti.",
  ml_timeout: "Layanan pengenalan gerakan terlalu lama menjawab. Coba lagi.",
  ml_error: "Layanan pengenalan gerakan mengalami masalah. Coba lagi nanti.",
  backend_unavailable: "Server aplikasi tidak bisa dihubungi. Periksa koneksi, lalu coba lagi.",
};

const REASONS = {
  too_short: "Rekaman terlalu pendek. Tahan bentuk tangan setidaknya satu detik sebelum menekan Berhenti.",
  too_few_frames: "Kamera terlalu lambat untuk dibaca. Tutup aplikasi lain, lalu coba lagi.",
  hand_not_visible: "Tangan tidak cukup terlihat. Pastikan seluruh tangan ada di dalam gambar selama merekam.",
};

const readable = (label: string) => TARGETS.find((t) => t.label === label)?.name ?? label.replaceAll("_", " ").toLowerCase();

function describe(result: Recognition, target: (typeof TARGETS)[number]): { title: string; text: string } {
  if (result.status === "insufficient_data") return { title: "Data belum cukup", text: REASONS[result.reason] };
  if (result.status === "unknown") {
    return { title: "Gerakan tidak dikenali", text: "Rekamanmu tidak cukup mirip dengan contoh mana pun di model." };
  }
  return result.predicted_label === target.label
    ? { title: `Paling mirip ${target.name}`, text: "Sama dengan target yang kamu pilih." }
    : { title: `Paling mirip ${readable(result.predicted_label)}`, text: `Berbeda dari target ${target.name}.` };
}

export function PracticeClient() {
  const [target, setTarget] = useState(TARGETS[0]);
  const [phase, setPhase] = useState<Phase>("off");
  const [countdown, setCountdown] = useState(COUNTDOWN_S);
  const [handCount, setHandCount] = useState(0);
  const [problem, setProblem] = useState<CameraProblem | SendProblem | null>(null);
  const [result, setResult] = useState<Recognition | null>(null);

  const feedbackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<AbortController | null>(null);
  /** The frames so far while recording, otherwise null. */
  const framesRef = useRef<GestureFrame[] | null>(null);

  const closeCamera = (reason: CameraProblem | null) => {
    cameraRef.current?.abort();
    cameraRef.current = null;
    framesRef.current = null;
    setHandCount(0);
    setProblem(reason);
    setPhase("off");
  };

  useEffect(() => () => cameraRef.current?.abort(), []);

  // On a phone the answer appears below the picture, out of view.
  useEffect(() => {
    if (result || problem) feedbackRef.current?.scrollIntoView({ block: "nearest" });
  }, [result, problem]);

  useEffect(() => {
    if (phase !== "countdown") return;
    if (countdown === 0) {
      framesRef.current = [];
      setPhase("recording");
      return;
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, countdown]);

  const openCamera = async () => {
    const controller = new AbortController();
    cameraRef.current = controller;
    setProblem(null);
    setResult(null);
    setPhase("opening");
    try {
      await openHandCamera({
        video: videoRef.current!,
        canvas: canvasRef.current!,
        signal: controller.signal,
        onLost: closeCamera,
        onHands: (hands, timestamp) => {
          setHandCount(hands.landmarks.length);
          const frames = framesRef.current;
          if (!frames) return;
          if (frames.length === MAX_FRAMES || (frames.length > 0 && timestamp - frames[0].timestamp > MAX_GESTURE_MS)) {
            void finishRecording();
          } else {
            frames.push(toFrame(hands, timestamp));
          }
        },
      });
      if (!controller.signal.aborted) setPhase("ready");
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Camera could not start:", error);
      closeCamera(error instanceof CameraError ? error.problem : "detector_failed");
    }
  };

  const startCountdown = () => {
    setProblem(null);
    setResult(null);
    setCountdown(COUNTDOWN_S);
    setPhase("countdown");
  };

  const finishRecording = async () => {
    const frames = framesRef.current;
    const camera = cameraRef.current;
    if (!frames || !camera) return;
    framesRef.current = null;
    setPhase("sending");
    const { videoWidth, videoHeight } = videoRef.current!;
    const answer = await sendGesture({ image_width: videoWidth, image_height: videoHeight, frames: trimEmptyEnds(frames) });
    if (camera.signal.aborted) return;
    if ("recognition" in answer) {
      setResult(answer.recognition);
      setPhase("done");
    } else {
      setProblem(answer.problem);
      setPhase("ready");
    }
  };

  const cameraOn = phase !== "off" && phase !== "opening";
  const busy = phase === "countdown" || phase === "recording" || phase === "sending";
  const answer = result && describe(result, target);

  const main = {
    off: { text: "Nyalakan kamera", icon: Camera, action: openCamera },
    opening: { text: "Menyiapkan kamera…", icon: Loader2, action: undefined },
    ready: { text: "Mulai", icon: Play, action: startCountdown },
    countdown: { text: "Batal", icon: X, action: () => setPhase("ready") },
    recording: { text: "Berhenti", icon: CircleStop, action: finishRecording },
    sending: { text: "Memeriksa…", icon: Loader2, action: undefined },
    done: { text: "Ulangi praktik", icon: RotateCcw, action: startCountdown },
  }[phase];

  const hint = {
    off: "",
    opening: "",
    ready: "Tekan Mulai, lalu angkat satu tangan.",
    countdown: "Angkat satu tangan dan bentuk targetnya.",
    recording: "Tahan 1 sampai 2 detik. Tekan Berhenti dengan tangan lain.",
    sending: "",
    done: "",
  }[phase];

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:py-12">
      <h1 className="text-title">Praktik kamera</h1>
      <Notice role="note" className="mt-4">
        <strong>Model eksperimental.</strong> Belum diverifikasi sebagai BISINDO, bisa keliru, dan tidak memberi XP.
      </Notice>

      <div className="mt-6 grid gap-6 md:grid-cols-[14rem_1fr] md:gap-10">
        <fieldset disabled={busy}>
          <legend className="font-semibold">Target</legend>
          <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-1">
            {TARGETS.map((option) => (
              <label
                key={option.label}
                className={cn(
                  "relative flex cursor-pointer items-center gap-3 rounded-xl border p-2 pr-3 font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary",
                  option === target ? "border-primary bg-primary-soft" : "border-line hover:bg-mist has-[:disabled]:opacity-50"
                )}
              >
                <Stage className="h-14 w-14 shrink-0 rounded-lg md:h-24 md:w-24">
                  <HandImage poseId={option.poseId} className="scale-100" />
                </Stage>
                {option.name}
                <input
                  type="radio"
                  name="target"
                  aria-label={option.name}
                  className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
                  checked={option === target}
                  onChange={() => {
                    setTarget(option);
                    setResult(null);
                    if (phase === "done") setPhase("ready");
                  }}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="relative aspect-video overflow-hidden rounded-3xl bg-ink text-sm text-white">
            {/* Mirrored for the viewer only. MediaPipe reads the unmirrored picture. */}
            <div className={cn("absolute inset-0 -scale-x-100", !cameraOn && "invisible")}>
              <video ref={videoRef} muted playsInline className="h-full w-full object-contain" aria-label="Gambar kameramu" />
              <canvas ref={canvasRef} className="absolute inset-0 h-full w-full object-contain" aria-hidden="true" />
            </div>
            {!cameraOn && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
                {phase === "opening" ? (
                  <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
                ) : (
                  <VideoOff className="h-8 w-8" aria-hidden="true" />
                )}
                <p className="font-semibold">{phase === "opening" ? "Menyiapkan pendeteksi tangan" : "Kamera mati"}</p>
                <p>Video tetap di perangkatmu. Hanya titik koordinat tangan yang dikirim.</p>
              </div>
            )}
            {phase === "countdown" && (
              <p className="absolute inset-0 flex items-center justify-center bg-ink/50 text-[6rem] font-extrabold">
                {countdown}
              </p>
            )}
            {cameraOn && (
              <p className="absolute left-3 top-3 rounded-lg bg-ink/80 px-3 py-1.5 font-semibold">
                {handCount === 0 ? "Tangan belum terlihat" : `${handCount} tangan terlihat`}
              </p>
            )}
            {phase === "recording" && (
              <p className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-paper px-3 py-1.5 font-semibold text-ink">
                <span className="h-2.5 w-2.5 rounded-full bg-bad" aria-hidden="true" />
                Merekam
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={main.action} disabled={!main.action} className="grow sm:grow-0">
              <main.icon className={cn("h-5 w-5", !main.action && "animate-spin")} aria-hidden="true" />
              {main.text}
            </Button>
            {cameraOn && (
              <Button variant="secondary" onClick={() => closeCamera(null)} className="grow sm:grow-0">
                Matikan kamera
              </Button>
            )}
          </div>
          {hint && (
            <p aria-live="polite" className="text-ink-soft">
              {hint}
            </p>
          )}
          <div ref={feedbackRef} className="scroll-mb-24">
            <div role="status">
              {answer && result && (
                <div data-status={result.status} className="rounded-xl bg-mist p-5">
                  <h2 className="text-heading">{answer.title}</h2>
                  <p className="mt-1">{answer.text}</p>
                  {result.status !== "insufficient_data" && (
                    <p className="mt-3 text-sm text-ink-soft">
                      Skor kemiripan{" "}
                      {result.similarity.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} dari
                      1. Ini bukan probabilitas atau persentase benar. Di bawah 0,5 dianggap tidak dikenali.
                    </p>
                  )}
                </div>
              )}
            </div>
            <div role="alert">
              {problem && (
                <Notice tone="bad" data-problem={problem}>
                  {PROBLEMS[problem]}{" "}
                  {problem === "unauthorized" && (
                    <Link href="/masuk?redirect=/praktik" className="font-semibold underline">
                      Masuk
                    </Link>
                  )}
                </Notice>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
