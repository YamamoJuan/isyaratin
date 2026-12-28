import { expect, test, type Page } from "@playwright/test";
import { APP } from "../playwright.config";
import type { QuizQuestion } from "../src/lib/quiz/client";
import { blockYouTube, button, fakeWebcam, verdict } from "./helpers";

test.use({ baseURL: APP });

/** When the finished sign is in the recording, in seconds. */
const HELD_AT = { A: 1.1, B: 1.6, C: 1.1, D: 0.8, E: 1.1 };

const feedback = (page: Page) => page.locator("[data-status]");
const stage = (page: Page) => page.locator("li[aria-current=step]");
const letterOf = (url: string | null) => url!.match(/huruf_(\w)/)![1].toUpperCase();
const shot = async (page: Page, name: string) => {
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/${name}-${page.viewportSize()!.width}.png`, animations: "disabled" });
};

async function takeCards(page: Page, count = 5) {
  for (let i = 1; i <= count; i++) {
    await expect(page.getByRole("heading", { name: `Kartu ${i} dari ${count}` })).toBeVisible();
    await button(page, "Balik kartu").click();
    await button(page, "Sudah paham").click();
  }
}

/** Answers every question of a package correctly, from what the videos show. */
async function takeQuizRight(page: Page, questions: QuizQuestion[]) {
  for (const [i, question] of questions.entries()) {
    const field = page.locator("fieldset[data-kind]");
    await expect(page.getByText(`Soal ${i + 1} dari ${questions.length}`)).toBeVisible();
    if (question.kind === "fill_blank") {
      await field.getByRole("textbox").fill(letterOf(question.video_url).toLowerCase());
    } else if (question.kind === "sign_choice") {
      const wanted = question.prompt.match(/huruf (\w)\?/)![1];
      await field.locator("label").nth(question.options.findIndex((o) => letterOf(o.video_url) === wanted)).click();
    } else {
      await field.getByText(`Huruf ${letterOf(question.video_url)}`, { exact: true }).click();
    }
    if (question.kind === "sign_choice") await shot(page, "kuis-pilih-video");
    await button(page, "Periksa").click();
    await expect(verdict(page)).toHaveText("Benar");
    await button(page, /^(Lanjut|Lihat hasil)$/).click();
  }
}

for (const viewport of [{ width: 360, height: 740 }, { width: 1280, height: 800 }]) {
  test(`package 1 goes from cards through gestures to its quiz at ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize(viewport);
    const webcam = await fakeWebcam(page);
    const show = (letter: keyof typeof HELD_AT) => webcam(`huruf_${letter.toLowerCase()}`, HELD_AT[letter]);
    const lanjut = (letter: string) => button(page, `Lanjut ke Huruf ${letter}`);

    await page.goto("/kursus/abjad");
    await expect(page.getByText("0 dari 5 pelajaran selesai")).toBeVisible();
    await shot(page, "kursus-abjad");
    await page.getByRole("link", { name: "Mulai", exact: true }).click();
    await expect(stage(page)).toHaveText("Kartu");
    await expect(page.getByRole("listitem").filter({ hasText: /^(Materi|Kartu|Gerakan|Latihan)$/ })).toHaveText(["Kartu", "Gerakan", "Latihan"]);
    await shot(page, "kartu");
    await takeCards(page);

    await expect(stage(page)).toHaveText(/Gerakan$/);
    await expect(page.getByText("Gerakan 1 dari 5")).toBeVisible();
    await shot(page, "gerakan-mati");
    const saved = () => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));
    const before = await saved();
    const requests: string[] = [];
    page.on("request", (r) => (r.method() !== "GET" || r.url().includes("/api/")) && requests.push(r.url()));

    await show("B");
    await button(page, "Nyalakan kamera").click();
    await expect(feedback(page)).toHaveAttribute("data-status", "wrong", { timeout: 30_000 });
    await expect(feedback(page)).toBeInViewport({ ratio: 1 });
    await shot(page, "gerakan-salah");
    await expect(button(page, /^Lanjut ke/)).toHaveCount(0);

    // The example grows and shrinks next to the running camera.
    await button(page, "Besarkan contoh").click();
    await expect(button(page, "Lambat")).toBeVisible();
    await shot(page, "gerakan-contoh");
    await button(page, "Kecilkan contoh").click();
    await expect(feedback(page)).toBeVisible();

    await show("A");
    await expect(feedback(page)).toHaveAttribute("data-status", "done", { timeout: 20_000 });
    await expect(lanjut("B")).toBeInViewport({ ratio: 1 });
    await shot(page, "gerakan-berhasil");
    await lanjut("B").click();

    await expect(page.getByText("Gerakan 2 dari 5")).toBeVisible();
    await button(page, "Lewati").first().click();
    for (const [letter, next] of [["C", "D"], ["D", "E"], ["E", "B"]] as const) {
      await expect(page.getByRole("heading", { name: `Tirukan Huruf ${letter}` })).toBeVisible();
      await show(letter);
      await lanjut(next).click({ timeout: 20_000 });
    }
    // The skipped one is back, once.
    await expect(page.getByText("Sekali lagi, 1 dari 1")).toBeVisible();
    await show("B");
    await expect(feedback(page)).toHaveAttribute("data-status", "done", { timeout: 20_000 });
    expect(requests).toEqual([]);
    expect(await saved()).toBe(before);
    const quiz = page.waitForResponse((r) => r.url().includes("/api/quiz/demo"));
    await button(page, "Selesai, lanjut").click();

    await expect(stage(page)).toHaveText("Latihan");
    await takeQuizRight(page, (await (await quiz).json()).questions);
    await expect(page.getByRole("heading", { name: "“Paket 1: A–E” selesai" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Lanjut: Paket 2: F–J" })).toBeVisible();

    await page.goto("/kuis");
    const group = page.locator("details").filter({ has: page.getByRole("heading", { name: "Abjad A sampai Z" }) });
    await expect(group.getByText("1 dari 6 kuis lulus")).toBeVisible();
    await expect(group.getByRole("link")).toHaveCount(2);
    await expect(group.getByRole("link", { name: /Paket 1: A–E/ })).toContainText("Lulus. Terakhir 7 dari 7 benar");
    await expect(group.getByText("Terkunci. Selesaikan “Paket 2: F–J” dulu.").first()).toBeVisible();
    if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/kuis-${viewport.width}.png`, fullPage: true, animations: "disabled" });
  });
}

for (const viewport of [{ width: 360, height: 740 }, { width: 1280, height: 800 }]) {
  test(`words are checked by their movement, or compared by the learner, at ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    const webcam = await fakeWebcam(page);
    // The first two packages are done, otherwise the third is locked.
    const curriculum = (await import("../src/lib/data/curriculum.json", { with: { type: "json" } })).default;
    const done = curriculum.find((c) => c.slug === "kosakata-dasar")!.modules[0].lessons.slice(0, 2).map((l) => l.id);
    await page.addInitScript((ids) => {
      localStorage["isyaratin-demo-progress"] ??= JSON.stringify({ completedLessonIds: ids, passedQuizIds: ids });
    }, done);
    await page.goto("/belajar/kata-sopan-santun");
    await shot(page, "kata-kartu");
    await takeCards(page, 4);

    await expect(page.getByRole("heading", { name: "Tirukan Maaf" })).toBeVisible();
    await expect(page.getByText("Tidak diperiksa otomatis, bandingkan sendiri.")).toBeVisible();
    // Another word than the one to come: a still of it is no movement.
    await webcam("kata_hai", 1.5);
    await button(page, "Nyalakan kamera").click();
    await expect(button(page, "Matikan kamera")).toBeVisible({ timeout: 30_000 });
    await expect(feedback(page)).toHaveCount(0);
    await button(page, "Sudah mirip").click();

    await expect(page.getByRole("heading", { name: "Tirukan Tolong" })).toBeVisible();
    await expect(feedback(page)).toHaveAttribute("data-status", "wrong", { timeout: 20_000 });
    await shot(page, "kata-salah");
    await webcam("kata_tolong", 0, true);
    await expect(feedback(page)).toHaveAttribute("data-status", "done", { timeout: 20_000 });
    await expect(page.getByText("Gerakanmu cocok dengan Tolong.").first()).toBeVisible();
    await shot(page, "kata-berhasil");
    await button(page, "Lanjut ke Terima kasih").click();
    await webcam("kata_terima_kasih", 0, true);
    await expect(feedback(page)).toHaveAttribute("data-status", "done", { timeout: 20_000 });
    await button(page, "Lanjut ke Sama-sama").click();
    const quiz = page.waitForResponse((r) => r.url().includes("/api/quiz/demo"));
    await button(page, "Sudah mirip").click();

    const wordOf = (url?: string | null) => url!.match(/kata_(\w+)/)![1];
    const slug = (word: string) => word.toLowerCase().replace(/[ -]/g, "_");
    const { questions } = (await (await quiz).json()) as { questions: QuizQuestion[] };
    expect(questions).toHaveLength(6);
    for (const question of questions) {
      const wanted = question.kind === "sign_choice" ? slug(question.prompt.match(/“(.+)”/)![1]) : wordOf(question.video_url);
      const right = question.options.findIndex((o) => (question.kind === "sign_choice" ? wordOf(o.video_url) : slug(o.label!)) === wanted);
      await page.locator("fieldset[data-kind] label").nth(right).click();
      await button(page, "Periksa").click();
      await expect(verdict(page)).toHaveText("Benar");
      await button(page, /^(Lanjut|Lihat hasil)$/).click();
    }
    await expect(page.getByRole("heading", { name: "“Paket 3: Sopan santun” selesai" })).toBeVisible();
    await page.goto("/kuis");
    const group = page.locator("details").filter({ has: page.getByRole("heading", { name: "Kosakata dasar" }) });
    await expect(group).toBeVisible();
  });
}

test("without a camera a package can still be finished", async ({ page }) => {
  await page.goto("/belajar/abjad-a-e");
  await takeCards(page);
  // One by one: all five, then each once more.
  for (const line of [...[1, 2, 3, 4, 5].map((n) => `Gerakan ${n} dari 5`), ...[1, 2, 3, 4, 5].map((n) => `Sekali lagi, ${n} dari 5`)]) {
    await expect(page.getByText(line)).toBeVisible();
    await page.getByRole("button", { name: "Lewati", exact: true }).click();
  }
  await expect(stage(page)).toHaveText("Latihan");

  await page.goto("/belajar/angka-dasar");
  await takeCards(page);
  await button(page, "Lewati semua").click();
  await expect(stage(page)).toHaveText("Latihan");
});

test("the alphabet course ends without an exam, and leads on", async ({ page }) => {
  await page.goto("/kursus/abjad");
  await expect(page.getByText("Ujian praktik")).toHaveCount(0);
  const curriculum = (await import("../src/lib/data/curriculum.json", { with: { type: "json" } })).default;
  const course = curriculum.find((c) => c.slug === "abjad")!;
  const ids = course.modules[0].lessons.map((l) => l.id);
  const learned = (passedQuizIds: string[]) =>
    page.evaluate((p) => localStorage.setItem("isyaratin-demo-progress", JSON.stringify(p)), { completedLessonIds: ids, passedQuizIds });
  await learned(ids.slice(1));
  await page.reload();
  await page.getByRole("link", { name: "Mulai kuis akhir" }).click();
  await expect(page.getByText("Soal 1 dari 12")).toBeVisible();
  await learned([...ids.slice(1), course.id]);
  await page.goto("/kursus/abjad");
  await expect(page.getByRole("link", { name: "Ulangi latihan: Paket 1: A–E" })).toBeVisible();
  await learned([...ids, course.id]);
  await page.reload();
  await expect(page.getByText("Kamu menyelesaikan kursus ini")).toBeVisible();
  await page.getByRole("link", { name: "Pilih kursus lain" }).click();
  await expect(page).toHaveURL(/\/kursus$/);
});

for (const viewport of [{ width: 360, height: 740 }, { width: 1280, height: 800 }]) {
  test(`sentences are compared by the learner, also without YouTube, at ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize(viewport);
    await blockYouTube(page);
    const webcam = await fakeWebcam(page);
    const detector: string[] = [];
    page.on("request", (r) => /mediapipe|hand_landmarker/.test(r.url()) && detector.push(r.url()));

    await page.goto("/kursus/kosakata-interaksi-harian");
    await expect(page.getByRole("link", { name: "Mulai", exact: true })).toBeVisible();
    await shot(page, "kursus-kalimat");
    await page.getByRole("link", { name: "Mulai", exact: true }).click();
    const player = page.locator("iframe");
    const terms = ["Halo, apa kabar?", "Perkenalkan, nama aku …", "Nama kamu siapa?", "Salam kenal"];
    for (const [i, term] of terms.entries()) {
      await expect(page.getByRole("heading", { name: `Kartu ${i + 1} dari 4` })).toBeVisible();
      await expect(page.getByText(term, { exact: true }).first()).toBeVisible();
      await expect(player).toHaveAttribute("title", term);
      await expect(page.getByText("oleh Dan Hyuk, YouTube")).toBeVisible();
      if (i === 0) {
        await expect(player).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/NaafQwd0XEY?start=12&end=45&rel=0&playsinline=1");
        await expect(page.getByRole("link", { name: "Kalimat Sehari-hari dalam BISINDO part 1" })).toHaveAttribute("href", "https://www.youtube.com/watch?v=NaafQwd0XEY&t=12s");
        await shot(page, "kalimat-kartu");
      }
      await button(page, "Lihat artinya").click();
      if (i === 0) await shot(page, "kalimat-arti");
      await button(page, "Sudah paham").click();
    }

    await expect(stage(page)).toHaveText(/Gerakan$/);
    await expect(page.getByText("Tidak diperiksa otomatis, bandingkan sendiri.")).toBeVisible();
    await shot(page, "kalimat-gerakan-mati");
    await webcam("huruf_a");
    await button(page, "Nyalakan kamera").click();
    await expect(button(page, "Matikan kamera")).toBeVisible();
    await button(page, "Putar lagi").click();
    await expect(player).toHaveAttribute("src", /&autoplay=1$/);
    await page.waitForTimeout(500);
    await shot(page, "kalimat-gerakan");
    await expect(feedback(page)).toHaveCount(0);
    expect(detector).toEqual([]);

    await button(page, "Ulangi nanti").click();
    for (const term of terms.slice(1)) {
      await expect(page.getByRole("heading", { name: `Tirukan “${term}”` })).toBeVisible();
      await button(page, "Sudah mirip").click();
    }
    await expect(page.getByText("Sekali lagi, 1 dari 1")).toBeVisible();
    const quiz = page.waitForResponse((r) => r.url().includes("/api/quiz/demo"));
    await button(page, "Sudah mirip").click();

    const bank = (await import("../src/lib/server/quiz-bank.json", { with: { type: "json" } })).default;
    const { questions } = (await (await quiz).json()) as { questions: QuizQuestion[] };
    for (const [i, question] of questions.entries()) {
      const field = page.locator("fieldset[data-kind]");
      await expect(page.getByText(`Soal ${i + 1} dari ${questions.length}`)).toBeVisible();
      const key = bank.find((q) => q.id === question.id)!.options;
      if (question.kind === "meaning_choice") {
        await field.getByText(key.find((o) => o.is_correct)!.label, { exact: true }).click();
      } else if (question.kind === "ordering") {
        for (const { label } of key) await field.getByRole("button", { name: `${label} Belum dipilih`, exact: true }).click();
      } else {
        const labels = field.getByRole("group", { name: "Pilihan pasangan" });
        for (const { id } of question.options) await labels.getByRole("button", { name: key.find((o) => o.id === id)!.label, exact: true }).click();
        await shot(page, "kalimat-pasangkan");
      }
      await button(page, "Periksa").click();
      await expect(verdict(page)).toHaveText("Benar");
      if (question.kind === "ordering") await shot(page, "kalimat-urutkan");
      await button(page, /^(Lanjut|Lihat hasil)$/).click();
    }
    await expect(page.getByRole("heading", { name: "“Paket 1: Kenalan” selesai" })).toBeVisible();
  });
}

test("sentences can be learned without a camera", async ({ page }) => {
  await blockYouTube(page);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("", "NotFoundError");
    };
  });
  await page.goto("/belajar/kalimat-kabar-dan-perasaan");
  for (let i = 0; i < 3; i++) {
    await button(page, "Lihat artinya").click();
    await button(page, "Sudah paham").click();
  }
  await button(page, "Nyalakan kamera").click();
  await expect(page.getByText("Kamera tidak ditemukan.")).toBeVisible();
  for (let i = 0; i < 3; i++) await button(page, "Sudah mirip").click();
  await expect(stage(page)).toHaveText("Latihan");
});
