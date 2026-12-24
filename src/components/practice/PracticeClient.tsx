"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, CircleStop, FlaskConical, Loader2, Play, RotateCcw, TriangleAlert, VideoOff, X } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { MAX_FRAMES, MAX_GESTURE_MS, type GestureFrame, type Recognition } from "@/lib/gesture/contract";
import { CameraError, openHandCamera, type CameraProblem } from "@/lib/gesture/handCamera";
import { sendGesture, toFrame, trimEmptyEnds, type SendProblem } from "@/lib/gesture/recording";
import { cn } from "@/lib/utils";

/** Shapes seen in the experimental recordings. Not verified as BISINDO. */
const TARGETS = [
  { label: "ANGKA_1", name: "Angka 1", shape: "Telunjuk tegak, jari lain ditekuk." },
  { label: "ANGKA_2", name: "Angka 2", shape: "Telunjuk dan jari tengah tegak dan terbuka, jari lain ditekuk." },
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

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <Container>
        <div className="border-b border-ivory-border pb-6">
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Praktik kamera</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary">
            Tunjukkan bentuk tangan ke kamera dan lihat apakah model mengenalinya. Video tetap di perangkatmu; hanya
            titik koordinat tangan yang dikirim.
          </p>
        </div>

        <div role="note" className="mt-6 flex gap-3 rounded-sharp border border-tangerine bg-tangerine-soft p-4 text-sm text-ink">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Model eksperimental.</strong> Contohnya berasal dari satu orang dan belum diverifikasi sebagai
            BISINDO. Hasilnya bisa keliru, bukan penilaian benar atau salah, dan tidak memberi XP atau nilai kuis.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="relative aspect-video overflow-hidden rounded-editorial border border-ivory-border bg-ink">
              {/* Mirrored for the viewer only. MediaPipe reads the unmirrored picture. */}
              <div className={cn("absolute inset-0 -scale-x-100", !cameraOn && "invisible")}>
                <video ref={videoRef} muted playsInline className="h-full w-full object-contain" aria-label="Gambar kameramu" />
                <canvas ref={canvasRef} className="absolute inset-0 h-full w-full object-contain" aria-hidden="true" />
              </div>
              {!cameraOn && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/80">
                  {phase === "opening" ? (
                    <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
                  ) : (
                    <VideoOff className="h-8 w-8" aria-hidden="true" />
                  )}
                  <p className="text-sm">{phase === "opening" ? "Menyiapkan kamera dan pendeteksi tangan" : "Kamera mati"}</p>
                </div>
              )}
              {phase === "countdown" && (
                <p className="absolute inset-0 flex items-center justify-center bg-ink/40 font-display text-8xl font-extrabold text-white">
                  {countdown}
                </p>
              )}
              {cameraOn && (
                <p className="absolute left-4 top-4 rounded-sharp bg-ink/80 px-3 py-1.5 text-xs font-semibold text-white">
                  {handCount === 0 ? "Tangan belum terlihat" : `${handCount} tangan terlihat`}
                </p>
              )}
              {phase === "recording" && (
                <p className="absolute right-4 top-4 flex items-center gap-2 rounded-sharp bg-white px-3 py-1.5 text-xs font-semibold text-ink">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C24518]" aria-hidden="true" />
                  Merekam
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={main.action}
                disabled={!main.action}
                className="inline-flex items-center gap-2 rounded-sharp bg-cobalt px-5 py-3 text-sm font-semibold text-white shadow-tactile-cobalt transition-colors hover:bg-cobalt-electric disabled:cursor-wait disabled:opacity-70"
              >
                <main.icon className={cn("h-4 w-4", !main.action && "animate-spin")} aria-hidden="true" />
                {main.text}
              </button>
              {cameraOn && (
                <button
                  type="button"
                  onClick={() => closeCamera(null)}
                  className="inline-flex items-center gap-2 rounded-sharp border border-ivory-border bg-white px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-ink"
                >
                  <VideoOff className="h-4 w-4" aria-hidden="true" />
                  Matikan kamera
                </button>
              )}
            </div>

            <div className="mt-6">
              <div role="status">
                {answer && result && (
                  <div data-status={result.status} className="rounded-sharp border border-ivory-border bg-white p-5">
                    <h2 className="font-display text-lg font-bold text-ink">{answer.title}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-ink-secondary">{answer.text}</p>
                    {result.status !== "insufficient_data" && (
                      <p className="mt-4 border-t border-ivory-border pt-4 text-xs leading-relaxed text-ink-secondary">
                        <span className="block font-display text-2xl font-bold text-ink">
                          {result.similarity.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                        Skor kemiripan dari 0 sampai 1 dengan contoh terdekat. Ini bukan probabilitas atau persentase
                        benar; di bawah 0,5 gerakan dianggap tidak dikenali.
                      </p>
                    )}
                  </div>
                )}
              </div>
              <div role="alert">
                {problem && (
                  <div data-problem={problem} className="flex gap-3 rounded-sharp border border-tangerine bg-white p-4 text-sm text-ink">
                    <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#C24518]" aria-hidden="true" />
                    <p className="leading-relaxed">
                      {PROBLEMS[problem]}{" "}
                      {problem === "unauthorized" && (
                        <Link href="/masuk?redirect=/praktik" className="font-semibold text-cobalt underline">
                          Masuk
                        </Link>
                      )}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-4">
            <fieldset disabled={busy} className="disabled:opacity-60">
              <legend className="font-display text-base font-bold text-ink">Target</legend>
              <div className="mt-3 space-y-3">
                {TARGETS.map((option) => (
                  <label
                    key={option.label}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-sharp border bg-white p-4",
                      option === target ? "border-cobalt" : "border-ivory-border hover:border-ink"
                    )}
                  >
                    <input
                      type="radio"
                      name="target"
                      className="mt-1 accent-cobalt"
                      checked={option === target}
                      onChange={() => {
                        setTarget(option);
                        setResult(null);
                        if (phase === "done") setPhase("ready");
                      }}
                    />
                    <span>
                      <span className="block font-display text-sm font-bold text-ink">{option.name}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-ink-secondary">{option.shape}</span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
                Bentuk ini diambil dari rekaman contoh, bukan materi BISINDO terverifikasi.
              </p>
            </fieldset>

            <div>
              <h2 className="font-display text-base font-bold text-ink">Cara mencoba</h2>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-ink-secondary">
                <li>Tekan Mulai, lalu angkat satu tangan selama hitungan mundur.</li>
                <li>Tahan bentuknya satu sampai dua detik.</li>
                <li>Tekan Berhenti dengan tangan lain, di luar gambar kamera.</li>
              </ol>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
