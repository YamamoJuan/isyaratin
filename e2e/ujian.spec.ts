import { expect, test } from "@playwright/test";
import { APP_SAVED } from "../playwright.config";
import { button, fakeWebcam } from "./helpers";
import { READY_FOR_EXAM } from "./supabase";

test.use({ baseURL: APP_SAVED, viewport: { width: 360, height: 740 } });

test("the numbers exam runs by itself, is judged on the server and completes the course", async ({ page }) => {
  test.setTimeout(120_000);
  const webcam = await fakeWebcam(page);
  const show = (n: number) => webcam(`angka_${n}`);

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
