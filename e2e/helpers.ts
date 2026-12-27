import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });

/** Below the question: a true/false question has an option "Benar" too. */
export const verdict = (page: Page) => page.getByRole("contentinfo").getByText(/^(Benar|Belum tepat)$/);

/** Fills in any kind of question. The key is on the server, so whether it was right comes from the verdict. */
export async function answerQuestion(page: Page, option = 0) {
  const question = page.locator("fieldset[data-kind]");
  const kind = await question.getAttribute("data-kind");
  if (kind === "fill_blank") {
    await question.getByRole("textbox").fill("dua");
  } else if (kind === "matching") {
    const labels = question.getByRole("group", { name: "Pilihan pasangan" }).getByRole("button");
    for (let i = 0; i < (await labels.count()); i++) await labels.nth(i).click();
  } else if (kind === "ordering") {
    const items = question.getByRole("button");
    for (let i = 0; i < (await items.count()); i++) await items.nth(i).click();
  } else {
    const options = question.locator("label");
    await options.nth(option % (await options.count())).click();
  }
  await button(page, "Periksa").click();
  await expect(verdict(page)).toBeVisible();
  return (await verdict(page).textContent()) === "Benar";
}

/** Answers every question up to the result. */
export async function takeQuiz(page: Page) {
  let right = 0;
  let asked = 0;
  for (let last = false; !last; asked++) {
    if (await answerQuestion(page, asked)) right++;
    last = await button(page, "Lihat hasil").isVisible();
    await button(page, /^(Lanjut|Lihat hasil)$/).click();
    if (!last) await expect(button(page, "Periksa")).toBeVisible();
  }
  return { right, asked };
}

/** Goes through every step, card and question of an opened lesson, up to the finish screen. */
export async function takeLesson(page: Page) {
  const finished = page.getByRole("heading", { level: 1, name: /selesai$/ });
  const next = button(page, /^Lanjut$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (let i = 0; i < 30 && !(await page.locator("fieldset[data-kind]").isVisible()); i++) {
    // Nothing in the lessons is verified yet, and every step has to say so.
    await expect(page.getByText(/belum diverifikasi sebagai BISINDO/)).toBeVisible();
    if (await button(page, "Balik kartu").isVisible()) {
      await button(page, "Balik kartu").click();
      await button(page, "Sudah paham").click();
    } else {
      if (await button(page, "Salah").isVisible()) await button(page, "Salah").click();
      // Matching inside a lesson: try the options that are still open.
      while (await next.isDisabled()) await page.locator("main button:enabled").first().click();
      await next.click();
    }
    await page.waitForTimeout(100);
    await expect(page.getByText(/^(Memuat|Menyimpan)…$/)).toBeHidden({ timeout: 15_000 });
  }
  const score = await takeQuiz(page);
  await expect(finished).toBeVisible();
  return score;
}
