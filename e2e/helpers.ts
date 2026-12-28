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

/** A webcam that shows a still from one of the team's videos, such as "angka_1", or plays it. Call before opening the page. */
export async function fakeWebcam(page: Page) {
  await page.addInitScript(() => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 1280, height: 720 });
    const video = Object.assign(document.createElement("video"), { muted: true, loop: true });
    setInterval(() => {
      const context = canvas.getContext("2d")!;
      const scale = Math.min(1280 / (video.videoWidth || 1), 720 / (video.videoHeight || 1));
      const [w, h] = [video.videoWidth * scale, video.videoHeight * scale];
      context.fillRect(0, 0, 1280, 720);
      if (video.readyState >= 2) context.drawImage(video, (1280 - w) / 2, (720 - h) / 2, w, h);
    }, 33);
    Object.assign(window, {
      show: (name: string, at: number, moving: boolean) => {
        video.src = `/videos/${name}.mp4`;
        video.currentTime = at;
        if (moving) void video.play();
      },
    });
    navigator.mediaDevices.getUserMedia = async () => canvas.captureStream(30);
  });
  return (name: string, at = 0.8, moving = false) =>
    page.evaluate(([name, at, moving]) => (window as unknown as { show: (n: string, at: number, m: boolean) => void }).show(name, at, moving), [name, at, moving] as const);
}

/** Tests never load YouTube; the app has to work without it anyway. */
export const blockYouTube = (page: Page) => page.route(/youtube/, (route) => route.abort());
