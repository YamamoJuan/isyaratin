import type { HandLandmarker, HandLandmarkerResult } from "@mediapipe/tasks-vision";

export type CameraProblem =
  | "camera_unsupported"
  | "camera_denied"
  | "camera_missing"
  | "camera_busy"
  | "camera_lost"
  | "detector_failed";

export class CameraError extends Error {
  constructor(readonly problem: CameraProblem, cause?: unknown) {
    super(problem, { cause });
  }
}

export function cameraProblem(error: unknown): CameraProblem {
  switch (error instanceof Error ? error.name : "") {
    case "NotAllowedError":
    case "SecurityError":
      return "camera_denied";
    case "NotFoundError":
    case "OverconstrainedError":
      return "camera_missing";
    default:
      return "camera_busy";
  }
}

interface Options {
  video: HTMLVideoElement;
  canvas: HTMLCanvasElement;
  /** Closes the camera, also while it is still opening. */
  signal: AbortSignal;
  /** Permission was given; from here on the hand detector loads. */
  onStream?: () => void;
  /** Without it the camera is only a mirror, and no detector loads. */
  onHands?: (result: HandLandmarkerResult, timestamp: number) => void;
  /** The camera or detector stopped after a successful start. */
  onLost: (problem: CameraProblem) => void;
}

/** Opens the webcam and, when asked, reports the hands in every new picture. Pictures never leave the browser. */
export async function openHandCamera({ video, canvas, signal, onStream, onHands, onLost }: Options) {
  if (!navigator.mediaDevices?.getUserMedia) throw new CameraError("camera_unsupported");

  let stream: MediaStream;
  try {
    // 16:9 like the recordings the model learned from; a 4:3 crop would cut off hands at the sides.
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
      audio: false,
    });
  } catch (error) {
    throw new CameraError(cameraProblem(error), error);
  }

  let landmarker: HandLandmarker | undefined;
  let animation = 0;
  const close = () => {
    cancelAnimationFrame(animation);
    stream.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
    landmarker?.close();
    landmarker = undefined;
  };
  if (signal.aborted) return close();
  signal.addEventListener("abort", close, { once: true });
  onStream?.();

  try {
    video.srcObject = stream;
    await video.play();
    stream.getVideoTracks()[0].addEventListener("ended", () => onLost("camera_lost"));
    if (!onHands) return;
    const { DrawingUtils, FilesetResolver, HandLandmarker: Landmarker } = await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks("/mediapipe");
    const load = (delegate: "GPU" | "CPU") =>
      Landmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: "/models/hand_landmarker.task", delegate },
        runningMode: "VIDEO",
        numHands: 2,
      });
    // The GPU reads twice as many pictures per second.
    // shortcut: on the CPU, 0.10.17 found no hands at 640x480 and below; revisit if devices without WebGL matter.
    const loaded = await load("GPU").catch(() => load("CPU"));
    if (signal.aborted) return loaded.close();
    landmarker = loaded;

    const context = canvas.getContext("2d")!;
    const draw = new DrawingUtils(context);
    let lastPicture = -1;
    let lastTime = -1;

    const step = () => {
      const now = performance.now();
      if (video.readyState >= 2 && video.currentTime !== lastPicture && now > lastTime) {
        lastPicture = video.currentTime;
        lastTime = now;
        let result: HandLandmarkerResult;
        try {
          result = loaded.detectForVideo(video, now);
        } catch (error) {
          console.error("Hand detection failed:", error);
          return onLost("detector_failed");
        }
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        for (const points of result.landmarks) {
          draw.drawConnectors(points, Landmarker.HAND_CONNECTIONS, { color: "#C8E86B", lineWidth: 5 });
          draw.drawLandmarks(points, { color: "#3155E7", fillColor: "#FFFFFF", lineWidth: 2, radius: 5 });
        }
        onHands(result, now);
      }
      if (!signal.aborted) animation = requestAnimationFrame(step);
    };
    step();
  } catch (error) {
    if (signal.aborted) return;
    close();
    throw new CameraError("detector_failed", error);
  }
}
