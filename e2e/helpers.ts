import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });

/** The key is on the server, so tests learn an answer the way learners do: from the verdict. */
export async function answerQuestion(page: Page, option: number) {
  await page.locator("label").nth(option).click();
  await button(page, "Periksa").click();
  await expect(page.getByText(/^(Benar|Belum tepat)$/)).toBeVisible();
  return page.getByText(/^Benar$/).isVisible();
}

/** Goes through every step of an opened lesson and its exercise, up to the finish screen. */
export async function takeLesson(page: Page) {
  const finished = page.getByRole("heading", { name: /selesai$/ });
  for (let i = 0; i < 30 && !(await finished.isVisible()); i++) {
    // Nothing in the lessons is verified yet, and every step has to say so.
    await expect(page.getByText(/belum diverifikasi sebagai BISINDO/)).toBeVisible();
    if (await page.getByRole("radio").count()) {
      await answerQuestion(page, 0);
      await button(page, /Lanjut|Lihat hasil/).click();
    } else if (await button(page, "Salah").isVisible()) {
      await button(page, "Salah").click();
      await button(page, "Lanjut").click();
    } else if (await button(page, "Lanjut").isEnabled()) {
      await button(page, "Lanjut").click();
    } else {
      // Matching: try the options that are still open.
      await page.locator("main button:enabled").first().click();
    }
    await page.waitForTimeout(150);
    await expect(page.getByText(/^(Memuat|Menyimpan)…$/)).toBeHidden({ timeout: 15_000 });
  }
  await expect(finished).toBeVisible();
}
