"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Camera, CircleAlert, CircleCheck, Hand, Loader2, PartyPopper, ScanEye, VideoOff } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/feedback";
import type { GestureFrame } from "@/lib/gesture/contract";
import { CameraError, openHandCamera, type CameraProblem } from "@/lib/gesture/handCamera";
import { judgeShape, type ShapeLabel } from "@/lib/gesture/handshape";
import { isMotionLabel, motionTracker, signTracker, toFrame, type MotionLabel, type SignView } from "@/lib/gesture/recording";
import { cn } from "@/lib/utils";

/** The pictures during which the sign was held correctly. */
export interface HeldSign {
  image_width: number;
  image_height: number;
  frames: GestureFrame[];
}

export interface SignCameraProps {
  /** The sign to make now. Changing it keeps the camera on and starts checking the new sign. No label: only a mirror. */
  target: { label: ShapeLabel | MotionLabel | null; name: string };
  /** Called once per target, when the sign was held correctly for HOLD_MS, or its movement was seen. */
  onHeld: (held: HeldSign) => void;
}

const PROBLEMS: Record<CameraProblem, string> = {
  camera_unsupported: "Browser ini tidak bisa membuka kamera. Buka halaman lewat http://localhost atau HTTPS di browser terbaru.",
  camera_denied: "Izin kamera ditolak. Klik ikon di samping alamat situs, ubah Kamera menjadi Izinkan, lalu coba lagi.",
  camera_missing: "Kamera tidak ditemukan. Sambungkan kamera, lalu coba lagi.",
  camera_busy: "Kamera tidak bisa dibuka. Tutup aplikasi lain yang memakainya, lalu coba lagi.",
  camera_lost: "Kamera terputus. Periksa sambungannya, lalu nyalakan lagi.",
  detector_failed: "Pendeteksi tangan gagal berjalan. Muat ulang halaman, lalu coba lagi.",
};

const NO_HAND: SignView = { status: "none" };

/** Reads one picture after another, by the movement for words and by the fingers for numbers and letters. */
function trackerFor(label: ShapeLabel | MotionLabel) {
  if (isMotionLabel(label)) return motionTracker(label);
  const track = signTracker();
  return (frame: GestureFrame, aspect: number) => track(frame, judgeShape(label, frame.hands, aspect));
}

const LOOKS = {
  none: { icon: Hand, panel: "bg-mist", ring: "ring-transparent" },
  unclear: { icon: ScanEye, panel: "bg-tangerine-soft", ring: "ring-tangerine" },
  wrong: { icon: CircleAlert, panel: "bg-bad-soft text-bad", ring: "ring-bad" },
  correct: { icon: CircleCheck, panel: "bg-good-soft text-good", ring: "ring-lime" },
  done: { icon: PartyPopper, panel: "bg-good text-white", ring: "ring-lime" },
};

function words(view: SignView, name: string, moves: boolean): { title: string; text?: string } {
  switch (view.status) {
    case "none":
      return { title: "Angkat tanganmu", text: `Tirukan ${name}.` };
    case "unclear":
      return { title: view.hint };
    case "wrong":
      return { title: view.fixes[0], text: view.fixes[1] && `Lalu: ${view.fixes[1]}` };
    case "correct":
      return { title: "Pas, tahan!" };
    case "done":
      return { title: "Berhasil!", text: `${moves ? "Gerakanmu" : "Bentuk jarimu"} cocok dengan ${name}.` };
  }
}

/** Camera that checks by itself: no start or stop button, live corrections per finger. */
export function SignCamera({
  target,
  onHeld,
  attempt = 0,
  detect = true,
}: SignCameraProps & {
  /** False when none of the signs to come can be checked, so the hand detector need not load. */
  detect?: boolean;
  /** Another number checks the same sign again. */
  attempt?: number;
}) {
  const [phase, setPhase] = useState<"off" | "asking" | "opening" | "on">("off");
  const [problem, setProblem] = useState<CameraProblem | null>(null);
  const [view, setView] = useState(NO_HAND);
  const [aspect, setAspect] = useState(16 / 9);
  const [spoken, setSpoken] = useState("");

  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<AbortController | null>(null);
  const trackerRef = useRef<ReturnType<typeof trackerFor> | null>(null);
  const shownRef = useRef(NO_HAND);
  const propsRef = useRef({ target, onHeld });

  useLayoutEffect(() => {
    propsRef.current = { target, onHeld };
  });

  const show = (next: SignView) => {
    if (JSON.stringify(next) === JSON.stringify(shownRef.current)) return;
    shownRef.current = next;
    setView(next);
  };

  const startOver = () => {
    const { label } = propsRef.current.target;
    trackerRef.current = label && trackerFor(label);
    show(NO_HAND);
  };

  useLayoutEffect(startOver, [target.label, attempt]);

  useEffect(() => () => cameraRef.current?.abort(), []);

  // On a phone the feedback can be below the edge of the screen.
  useEffect(() => {
    if (phase === "on" || problem) boxRef.current?.scrollIntoView({ block: "nearest" });
  }, [phase, problem, target.label, attempt]);

  const checked = target.label !== null;
  const moves = checked && isMotionLabel(target.label!);
  const { title, text } = words(view, target.name, moves);

  // Screen readers get only what stays for a moment.
  useEffect(() => {
    const timer = setTimeout(() => setSpoken(phase === "on" && checked ? [title, text].filter(Boolean).join(". ") : ""), 700);
    return () => clearTimeout(timer);
  }, [phase, checked, title, text]);

  const closeCamera = (reason: CameraProblem | null) => {
    cameraRef.current?.abort();
    cameraRef.current = null;
    setProblem(reason);
    setPhase("off");
    if (shownRef.current.status !== "done") startOver();
  };

  const openCamera = async () => {
    const controller = new AbortController();
    cameraRef.current = controller;
    setProblem(null);
    setPhase("asking");
    try {
      await openHandCamera({
        video: videoRef.current!,
        canvas: canvasRef.current!,
        signal: controller.signal,
        onStream: () => setPhase("opening"),
        onLost: closeCamera,
        onHands: detect ? (result, time) => {
          const { videoWidth, videoHeight } = videoRef.current!;
          const { onHeld } = propsRef.current;
          setAspect(videoWidth / videoHeight);
          if (!trackerRef.current) return;
          const frame = toFrame(result, time);
          const { view, held } = trackerRef.current(frame, videoWidth / videoHeight);
          show(view);
          if (held) onHeld({ image_width: videoWidth, image_height: videoHeight, frames: held });
        } : undefined,
      });
      if (!controller.signal.aborted) setPhase("on");
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Camera could not start:", error);
      closeCamera(error instanceof CameraError ? error.problem : "detector_failed");
    }
  };

  const on = phase === "on";
  const starting = phase === "asking" || phase === "opening";
  const { icon: Icon, panel, ring } = LOOKS[view.status];

  return (
    <div ref={boxRef} className="flex scroll-mb-20 scroll-mt-3 flex-col gap-3">
      <div
        // The box has the shape of the picture, which is upright on a phone.
        style={{ aspectRatio: aspect, width: `min(100%, ${(checked ? 55 : 40) * aspect}svh)` }}
        className={cn(
          "relative mx-auto overflow-hidden rounded-3xl bg-ink text-white ring-4 transition-shadow duration-300",
          on && checked ? ring : "ring-transparent"
        )}
      >
        {/* Mirrored for the viewer only. MediaPipe reads the unmirrored picture. */}
        <div className={cn("absolute inset-0 -scale-x-100", !on && "invisible")}>
          <video
            ref={videoRef}
            muted
            playsInline
            onLoadedMetadata={({ currentTarget: { videoWidth, videoHeight } }) => setAspect(videoWidth / videoHeight)}
            className="h-full w-full object-contain"
            aria-label="Gambar kameramu"
          />
          <canvas ref={canvasRef} hidden={!checked} className="absolute inset-0 h-full w-full object-contain" aria-hidden="true" />
        </div>
        {on ? (
          <button
            type="button"
            aria-label="Matikan kamera"
            title="Matikan kamera"
            onClick={() => closeCamera(null)}
            className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-xl bg-ink/80 hover:bg-ink"
          >
            <VideoOff className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-sm">
            {starting ? (
              <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
            ) : (
              <VideoOff className="h-8 w-8" aria-hidden="true" />
            )}
            <p className="font-semibold">
              {phase === "asking" ? "Pilih Izinkan di browser" : phase === "opening" ? (detect ? "Menyiapkan pendeteksi tangan" : "Membuka kamera") : "Kamera mati"}
            </p>
            <p>{checked ? `${moves ? "Gerakanmu" : "Jarimu"} diperiksa otomatis.` : "Kamera ini hanya cermin."} Video tetap di perangkatmu.</p>
          </div>
        )}
      </div>

      {on && checked && (
        <div data-status={view.status} className={cn("flex min-h-28 items-center gap-4 rounded-3xl px-5 py-3", panel)}>
          <Icon key={view.status} className="h-10 w-10 shrink-0 animate-pop" aria-hidden="true" />
          <div className="min-w-0 grow">
            <p className="text-title">{title}</p>
            {text && <p className="font-semibold">{text}</p>}
            {view.status === "correct" && (
              <div aria-hidden="true" className="mt-2 h-3 overflow-hidden rounded-full bg-card">
                <div
                  className="h-full rounded-full bg-good transition-[width] duration-150 ease-linear"
                  style={{ width: `${view.progress * 100}%` }}
                />
              </div>
            )}
          </div>
        </div>
      )}
      <p role="status" className="sr-only">
        {spoken}
      </p>

      <div role="alert">
        {problem && (
          <Notice tone="bad" className="text-base" data-problem={problem}>
            {PROBLEMS[problem]}
          </Notice>
        )}
      </div>
      {phase === "off" && (
        <Button variant={checked ? "primary" : "secondary"} onClick={openCamera} className="self-stretch sm:self-center">
          <Camera className="h-5 w-5" aria-hidden="true" />
          Nyalakan kamera
        </Button>
      )}
      {starting && (
        <Button variant="secondary" onClick={() => closeCamera(null)} className="self-stretch sm:self-center">
          Batalkan
        </Button>
      )}
    </div>
  );
}
