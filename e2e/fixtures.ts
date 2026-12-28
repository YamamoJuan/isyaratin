import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { HAS_ML, ML_REPO } from "../playwright.config";

export const FIXTURES = path.resolve("e2e/.fixtures");

const CLIPS = {
  angka1: ["video_01", 2.3, 1.2],
  angka2: ["video_01", 3.95, 1.2],
  angka3: ["video_01", 5.55, 0.6],
  angka4: ["video_01", 6.7, 0.8],
  angka5: ["video_01", 8.3, 0.8],
  noHands: ["video_01", 37.5, 4],
  // Angka 2 as a phone held upright would see it.
  portrait: ["video_01", 3.95, 1.2, "crop=405:720:60:0,scale=720:1280"],
} as const;

/** Turns pieces of the recordings into files for Chromium's fake webcam, played forwards and backwards in a loop. */
export default function makeFixtures() {
  fs.mkdirSync(FIXTURES, { recursive: true });
  for (const [name, [video, start, seconds, size = "scale=1280:720"]] of Object.entries(CLIPS)) {
    const target = path.join(FIXTURES, `${name}.mjpeg`);
    if (fs.existsSync(target) || !HAS_ML) continue;
    execFileSync("ffmpeg", [
      "-v", "error", "-y", "-ss", String(start), "-t", String(seconds),
      "-i", path.join(ML_REPO, "dataset/processed", `${video}.mp4`),
      "-filter_complex", `${size},split[a][b];[b]reverse[r];[a][r]concat`,
      "-an", "-r", "30", "-c:v", "mjpeg", "-q:v", "3", target,
    ]);
  }
}
