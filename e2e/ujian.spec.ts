import { expect, test } from "@playwright/test";
import { APP_SAVED } from "../playwright.config";
import { button } from "./helpers";
import { READY_FOR_EXAM } from "./supabase";

test.use({ baseURL: APP_SAVED, viewport: { width: 360, height: 740 } });

test("the numbers exam runs by itself, is judged on the server and completes the course", async ({ page }) => {
  test.setTimeout(120_000);
  // A webcam that shows a still from the team's video of whichever number the test asks for.
  await page.addInitScript(() => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 1280, height: 720 });
    const video = Object.assign(document.createElement("video"), { muted: true });
    setInterval(() => {
      const context = canvas.getContext("2d")!;
      const scale = Math.min(1280 / (video.videoWidth || 1), 720 / (video.videoHeight || 1));
      const [w, h] = [video.videoWidth * scale, video.videoHeight * scale];
      context.fillRect(0, 0, 1280, 720);
      if (video.readyState >= 2) context.drawImage(video, (1280 - w) / 2, (720 - h) / 2, w, h);
    }, 33);
    Object.assign(window, {
      show: (n: number) => {
        video.src = `/videos/angka_${n}.mp4`;
        video.currentTime = 0.8;
      },
    });
    navigator.mediaDevices.getUserMedia = async () => canvas.captureStream(30);
  });
  const show = (n: number) => page.evaluate((n) => (window as unknown as { show: (n: number) => void }).show(n), n);

  await page.goto("/masuk?redirect=/ujian/ejaan-jari-dan-hitungan");
  await page.getByLabel("Email").fill(READY_FOR_EXAM);
  await page.getByLabel("Kata sandi", { exact: true }).fill("Password123");
  await button(page, /^Masuk$/).click();
  await button(page, "Mulai ujian").click();
  await show(5);
  await button(page, "Nyalakan kamera").click();

  // The wrong number is corrected, not accepted.
  await expect(page.locator("[data-status=wrong]")).toBeVisible({ timeout: 30_000 });
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/ujian-wrong.png` });
  await expect(page.getByText("1 dari 5")).toBeVisible();

  for (const n of [1, 2, 3, 4, 5]) {
    await expect(page.getByRole("heading", { name: `Peragakan Angka ${n}` })).toBeVisible({ timeout: 15_000 });
    await show(n);
  }
  await expect(page.getByRole("heading", { name: "Kamu lulus" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Nilaimu 100%.")).toBeVisible();
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/ujian-lulus.png` });
  await page.getByRole("link", { name: "Kembali ke kursus" }).click();
  await page.goto("/ujian/ejaan-jari-dan-hitungan");
  await expect(page.getByText("Kursus ini selesai dan sertifikatnya tercatat di akunmu.")).toBeVisible();
});
