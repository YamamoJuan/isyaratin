// Photographs every pose of the 3D model into public/poses/. Run after changing a pose or the model:
//   npm run dev, then in a second terminal: node scripts/render-poses.mjs [http://localhost:3000]
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3000";
const source = readFileSync("src/lib/data/handPoses.ts", "utf8");
const ids = [...source.matchAll(/^    id: "(\w+)"/gm)].map((match) => match[1]);

mkdirSync("public/poses", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 480, height: 480 }, reducedMotion: "reduce" });
for (const id of ids) {
  await page.goto(`${base}/dev/pose/${id}`);
  await page.addStyleTag({ content: "html, body { background: transparent !important } nextjs-portal { display: none }" });
  await page.locator("canvas").waitFor();
  await page.waitForTimeout(1200); // the fingers move into place
  await page.screenshot({ path: "pose.png", omitBackground: true });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", "pose.png", "-c:v", "libwebp", "-quality", "82", `public/poses/${id}.webp`]);
}
rmSync("pose.png", { force: true });
await browser.close();
console.log(`${ids.length} poses`);
