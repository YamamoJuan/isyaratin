"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, CircleStop, CloudOff, Loader2, Play, RotateCcw, VideoOff, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/feedback";
import { HandImage, Stage } from "@/components/ui/Stage";
import { MAX_FRAMES, MAX_GESTURE_MS, type GestureFrame, type Recognition } from "@/lib/gesture/contract";
import { CameraError, openHandCamera, type CameraProblem } from "@/lib/gesture/handCamera";
import { framing, sendGesture, toFrame, trimEmptyEnds, type Framing, type SendProblem } from "@/lib/gesture/recording";
import { cn } from "@/lib/utils";

/** Shapes seen in the experimental recordings. Not verified as BISINDO. */
const TARGETS = [
  { label: "ANGKA_1", name: "Angka 1", poseId: "angka_satu" },
  { label: "ANGKA_2", name: "Angka 2", poseId: "angka_dua" },
];

const COUNTDOWN_S = 3;

/** Shorter than this and the service answers too_short. */
const ENOUGH_MS = 1200;

type Phase = "off" | "asking" | "opening" | "ready" | "countdown" | "recording" | "sending" | "done";

const PROBLEMS: Record<CameraProblem | SendProblem, string> = {
  camera_unsupported: "Browser ini tidak bisa membuka kamera. Buka halaman lewat http://localhost atau HTTPS di browser terbaru.",
  camera_denied: "Izin kamera ditolak. Klik ikon di samping alamat situs, ubah Kamera menjadi Izinkan, lalu coba lagi.",
  camera_missing: "Kamera tidak ditemukan. Sambungkan kamera, lalu coba lagi.",
  camera_busy: "Kamera tidak bisa dibuka. Tutup aplikasi lain yang memakainya, lalu coba lagi.",
  camera_lost: "Kamera terputus. Periksa sambungannya, lalu nyalakan lagi.",
  detector_failed: "Pendeteksi tangan gagal berjalan. Muat ulang halaman, lalu coba lagi.",
  unauthorized: "Sesi masukmu sudah berakhir. Masuk lagi untuk mengirim rekaman.",
  too_large: "Rekaman terlalu besar. Rekam gerakan yang lebih singkat.",
  invalid_request: "Rekaman tidak bisa dibaca. Coba rekam ulang.",
  ml_unavailable:
    "Pengenalan gerakan sedang offline, jadi gerakanmu tidak diperiksa. Kamera dan deteksi tangan tetap bisa kamu pakai untuk berlatih.",
  ml_timeout: "Layanan pengenalan gerakan terlalu lama menjawab. Coba lagi.",
  ml_error: "Layanan pengenalan gerakan mengalami masalah. Coba lagi nanti.",
  backend_unavailable: "Server aplikasi tidak bisa dihubungi. Periksa koneksi, lalu coba lagi.",
};

const REASONS = {
  too_short: "Rekaman terlalu pendek. Tahan bentuk tangan setidaknya satu detik sebelum menekan Berhenti.",
  too_few_frames: "Kamera terlalu lambat untuk dibaca. Tutup aplikasi lain, lalu coba lagi.",
  hand_not_visible: "Tangan tidak cukup terlihat. Pastikan seluruh tangan ada di dalam gambar selama merekam.",
};

const FRAMING: Record<Framing, string> = {
  none: "Angkat tanganmu",
  cut: "Geser ke tengah",
  far: "Dekatkan tangan",
  good: "Posisi pas",
};

const STEPS = [
  "Duduk menghadap cahaya, dengan latar yang polos.",
  "Nyalakan kamera dan izinkan aksesnya.",
  "Tirukan bentuk target dengan satu tangan, di dalam bingkai.",
  "Tekan Mulai, tahan 1 sampai 2 detik, lalu tekan Berhenti.",
];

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
  const [position, setPosition] = useState<Framing>("none");
  /** Whether the recording is long enough to be judged. */
  const [enough, setEnough] = useState(false);
  /** The service that judges recordings does not run, as far as known. */
  const [offline, setOffline] = useState(false);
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

  useEffect(() => {
    fetch("/api/gesture/recognize")
      .then((response) => response.json())
      .then(({ online }) => setOffline(online === false))
      .catch((error) => console.error("Recognition status unknown:", error));
  }, []);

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
    setPhase("asking");
    try {
      await openHandCamera({
        video: videoRef.current!,
        canvas: canvasRef.current!,
        signal: controller.signal,
        onStream: () => setPhase("opening"),
        onLost: closeCamera,
        onHands: (hands, timestamp) => {
          setHandCount(hands.landmarks.length);
          setPosition(framing(hands.landmarks));
          const frames = framesRef.current;
          if (!frames) return;
          if (frames.length === MAX_FRAMES || (frames.length > 0 && timestamp - frames[0].timestamp > MAX_GESTURE_MS)) {
            void finishRecording();
          } else {
            frames.push(toFrame(hands, timestamp));
            const seen = trimEmptyEnds(frames);
            setEnough(seen[0].hands.length > 0 && seen[seen.length - 1].timestamp - seen[0].timestamp >= ENOUGH_MS);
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
    setEnough(false);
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
    setOffline("problem" in answer && answer.problem === "ml_unavailable");
    if ("recognition" in answer) {
      setResult(answer.recognition);
      setPhase("done");
    } else {
      setProblem(answer.problem);
      setPhase("ready");
    }
  };

  const cameraOn = phase !== "off" && phase !== "asking" && phase !== "opening";
  const starting = phase === "asking" || phase === "opening";
  const busy = phase === "countdown" || phase === "recording" || phase === "sending";
  const answer = result && describe(result, target);

  const main = {
    off: { text: "Nyalakan kamera", icon: Camera, action: openCamera },
    asking: { text: "Menunggu izin…", icon: Loader2, action: undefined },
    opening: { text: "Menyiapkan kamera…", icon: Loader2, action: undefined },
    ready: { text: "Mulai", icon: Play, action: startCountdown },
    countdown: { text: "Batal", icon: X, action: () => setPhase("ready") },
    recording: { text: "Berhenti", icon: CircleStop, action: finishRecording },
    sending: { text: "Memeriksa…", icon: Loader2, action: undefined },
    done: { text: "Ulangi praktik", icon: RotateCcw, action: startCountdown },
  }[phase];

  const hint = {
    off: "",
    asking: "",
    opening: "",
    ready: "Tekan Mulai, lalu angkat satu tangan.",
    countdown: "Angkat satu tangan dan bentuk targetnya.",
    recording: enough ? "Sudah cukup. Tekan Berhenti dengan tangan lain." : "Tahan bentuknya…",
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
          <div
            className={cn(
              "relative aspect-video overflow-hidden rounded-3xl bg-ink text-sm text-white ring-4 ring-transparent transition-shadow duration-300",
              cameraOn && position === "good" && "ring-lime",
              cameraOn && (position === "cut" || position === "far") && "ring-tangerine"
            )}
          >
            {/* Mirrored for the viewer only. MediaPipe reads the unmirrored picture. */}
            <div className={cn("absolute inset-0 -scale-x-100", !cameraOn && "invisible")}>
              <video ref={videoRef} muted playsInline className="h-full w-full object-contain" aria-label="Gambar kameramu" />
              <canvas ref={canvasRef} className="absolute inset-0 h-full w-full object-contain" aria-hidden="true" />
            </div>
            {!cameraOn && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
                {starting ? (
                  <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
                ) : (
                  <VideoOff className="h-8 w-8" aria-hidden="true" />
                )}
                <p className="font-semibold">
                  {phase === "asking" ? "Pilih Izinkan di browser" : phase === "opening" ? "Menyiapkan pendeteksi tangan" : "Kamera mati"}
                </p>
                <p>Video tetap di perangkatmu. Hanya titik koordinat tangan yang dikirim.</p>
              </div>
            )}
            {phase === "countdown" && (
              <p className="absolute inset-0 flex items-center justify-center bg-ink/50 text-[6rem] font-extrabold">
                <span key={countdown} className="animate-pop">
                  {countdown}
                </span>
              </p>
            )}
            {cameraOn && (
              <p className="absolute left-3 top-3 rounded-lg bg-ink/80 px-3 py-1.5 font-semibold">
                {handCount === 0 ? "Tangan belum terlihat" : `${handCount} tangan terlihat`}
              </p>
            )}
            {cameraOn && phase !== "countdown" && (
              <p
                className={cn(
                  "absolute bottom-3 right-3 rounded-lg px-3 py-1.5 font-semibold text-ink",
                  position === "good" ? "bg-lime" : "bg-tangerine"
                )}
              >
                {FRAMING[position]}
              </p>
            )}
            {phase === "recording" && (
              <p className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-paper px-3 py-1.5 font-semibold text-ink">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-bad" aria-hidden="true" />
                Merekam
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={main.action} disabled={!main.action} className="grow sm:grow-0">
              <main.icon className={cn("h-5 w-5", !main.action && "animate-spin")} aria-hidden="true" />
              {main.text}
            </Button>
            {phase !== "off" && (
              <Button variant="secondary" onClick={() => closeCamera(null)} className="grow sm:grow-0">
                {starting ? "Batalkan" : "Matikan kamera"}
              </Button>
            )}
          </div>
          {offline && phase !== "sending" && problem !== "ml_unavailable" && (
            <p className="flex items-center gap-2 text-sm text-ink-soft">
              <CloudOff className="h-5 w-5 shrink-0" aria-hidden="true" />
              Pengenalan gerakan sedang offline. Kamu tetap bisa berlatih dengan kamera, tanpa hasil pemeriksaan.
            </p>
          )}
          {phase === "off" && !problem && (
            <ol className="grid gap-3 sm:grid-cols-2">
              {STEPS.map((text, i) => (
                <li key={text} className="flex gap-3 rounded-2xl bg-card p-4 shadow-card">
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lavender text-sm font-bold"
                  >
                    {i + 1}
                  </span>
                  {text}
                </li>
              ))}
            </ol>
          )}
          {hint && (
            <p aria-live="polite" className="text-ink-soft">
              {hint}
            </p>
          )}
          <div ref={feedbackRef} className="scroll-mb-24">
            <div role="status">
              {answer && result && (
                <div data-status={result.status} className="animate-rise rounded-3xl bg-mist p-5">
                  <h2 className="text-heading">{answer.title}</h2>
                  <p className="mt-1">{answer.text}</p>
                  {result.status !== "insufficient_data" && (
                    <div aria-hidden="true" className="relative mt-4 h-3 rounded-full bg-card">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${Math.min(1, Math.max(0, result.similarity)) * 100}%` }}
                      />
                      <span className="absolute -inset-y-1 left-1/2 w-0.5 bg-ink" />
                    </div>
                  )}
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
                <Notice tone={problem === "ml_unavailable" ? "info" : "bad"} className="text-base" data-problem={problem}>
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
