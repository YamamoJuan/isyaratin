import { expect, test, type Page } from "@playwright/test";
import { APP, APP_SAVED } from "../playwright.config";
import { answerQuestion, button, takeLesson } from "./helpers";

const lessonLink = (page: Page, name: string) => page.getByRole("link", { name: new RegExp(`^${name}`) });

test.describe("demo mode", () => {
  test.use({ baseURL: APP });

  test("a new visitor goes from the front page through a lesson, and progress survives a reload", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Mulai belajar" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Halo" })).toBeVisible();
    await expect(page.getByText("0 dari 4 pelajaran selesai")).toBeVisible();
    await expect(page.getByText(/XP|beruntun|Nadia/)).toHaveCount(0);

    await page.getByRole("link", { name: "Mulai", exact: true }).click();
    await takeLesson(page);
    await expect(page.getByText(/XP/)).toHaveCount(0);
    await page.getByRole("link", { name: "Lanjut: Terima kasih" }).click();
    await expect(page).toHaveURL(/terima-kasih/);

    await page.goto("/dashboard");
    await page.reload();
    await expect(page.getByText("1 dari 4 pelajaran selesai")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Terima kasih" })).toBeVisible();
  });

  test("a locked lesson says what opens it, in the list and by address", async ({ page }) => {
    await page.goto("/kursus/dasar-dasar-bisindo");
    await expect(page.getByText(/^Terbuka setelah/)).toBeVisible();
    await expect(lessonLink(page, "Belajar 5")).toHaveCount(0);
    await page.goto("/belajar/kosakata-belajar");
    await expect(page.getByRole("heading", { name: "Pelajaran ini masih terkunci" })).toBeVisible();
  });

  test("a quiz never receives the key before an answer, and shows mistakes at the end", async ({ page }) => {
    const bodies: string[] = [];
    page.on("response", async (r) => {
      if (r.url().includes("/api/quiz") && r.request().method() === "GET") bodies.push(await r.text());
    });
    await page.goto("/kuis");
    await page.getByRole("link", { name: "Mulai kuis campuran" }).click();
    await expect(page.getByRole("radio")).toHaveCount(4);
    expect(bodies.join()).not.toMatch(/correct|explanation/);
    await expect(button(page, "Periksa")).toBeDisabled();

    let right = 0;
    let asked = 0;
    for (; !(await page.getByRole("heading", { name: /benar$/ }).isVisible()); asked++) {
      if (await answerQuestion(page, asked % 4)) right++;
      await button(page, /Lanjut|Lihat hasil/).click();
      await page.waitForTimeout(300);
    }
    await expect(page.getByRole("heading", { name: `${right} dari ${asked} benar` })).toBeVisible();
    await expect(page.getByText("Jawaban benar", { exact: true })).toHaveCount(asked - right);
    await page.getByRole("link", { name: "Selesai" }).click();
    await expect(page.getByText(`Terakhir ${right} dari ${asked} benar`)).toBeVisible();
  });

  test("a quiz works with the keyboard alone", async ({ page }) => {
    await page.goto("/kuis/sapaan-halo");
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page.getByText(/^(Benar|Belum tepat)$/)).toBeVisible();
    await button(page, "Lihat hasil").press("Enter");
    await expect(page.getByRole("heading", { name: /dari 1 benar/ })).toBeFocused();
  });

  test("a lost connection during a quiz can be retried without losing the place", async ({ page }) => {
    await page.goto("/kuis/sapaan-halo");
    await page.locator("label").first().click();
    await page.route("**/api/quiz/demo", (route) => route.abort());
    await button(page, "Periksa").click();
    await expect(page.getByText(/Belum terkirim/)).toBeVisible();
    await page.unroute("**/api/quiz/demo");
    await button(page, "Periksa").click();
    await expect(page.getByText(/^(Benar|Belum tepat)$/)).toBeVisible();
  });

  test("wrong addresses explain themselves", async ({ page }) => {
    for (const [path, title] of [
      ["/belajar/tidak-ada", "Pelajaran tidak ditemukan"],
      ["/kursus/tidak-ada", "Kursus tidak ditemukan"],
      ["/kuis/tidak-ada", "Kuis tidak ditemukan"],
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    }
  });
});

test.describe("signed in, on the real migrations", () => {
  test.use({ baseURL: APP_SAVED });

  async function signIn(page: Page, email: string) {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/masuk\?redirect=%2Fdashboard/);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Kata sandi", { exact: true }).fill("Password123");
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  }

  test("a lesson is saved with XP once, on every device", async ({ page, browser }) => {
    await signIn(page, "satu@example.com");
    await page.getByRole("link", { name: "Mulai", exact: true }).click();
    await takeLesson(page);
    const earned = await page.getByText(/^\+\d+ XP$/).textContent();
    expect(parseInt(earned!)).toBeGreaterThanOrEqual(40);

    await page.goto("/belajar/sapaan-halo");
    await takeLesson(page);
    // The exercise may have been wrong the first time and right now, which pays once; the lesson itself does not pay again.
    const again = page.getByText(/^\+\d+ XP$/);
    if (await again.count()) expect(parseInt((await again.textContent())!)).toBeLessThan(40);

    const other = await (await browser.newContext({ baseURL: APP_SAVED })).newPage();
    await signIn(other, "satu@example.com");
    await expect(other.getByText("1 dari 4 pelajaran selesai")).toBeVisible();
  });

  test("a quiz score is saved", async ({ page }) => {
    await signIn(page, "dua@example.com");
    await page.goto("/kuis/angka-dasar");
    for (let i = 0; i < 5; i++) {
      await answerQuestion(page, i % 4);
      if (i === 4) await page.route("**/rest/v1/learning_paths**", (route) => route.abort());
      await button(page, /Lanjut|Lihat hasil/).click();
      if (i < 4) await expect(button(page, "Periksa")).toBeVisible();
    }
    // The refresh after it fails, which must not take the result away.
    await page.waitForEvent("console", (message) => message.text().startsWith("Courses could not be loaded"));
    await expect(page.getByRole("heading", { name: /dari 5 benar/ })).toBeVisible();
    await page.unroute("**/rest/v1/learning_paths**");
    await page.goto("/kuis");
    await expect(page.getByText(/Terakhir \d dari 5 benar/)).toBeVisible();
  });

  test("a failed database says so instead of showing sample courses, and recovers", async ({ page }) => {
    await signIn(page, "tiga@example.com");
    await page.route("**/rest/v1/learning_paths**", (route) => route.abort());
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Pelajaran belum bisa dimuat" })).toBeVisible({ timeout: 20_000 });
    await page.unroute("**/rest/v1/learning_paths**");
    await button(page, "Coba lagi").click();
    await expect(page.getByRole("heading", { level: 1, name: "Halo" })).toBeVisible();
  });

  test("the profile keeps changes, and signing out closes the app", async ({ page }) => {
    await signIn(page, "empat@example.com");
    await page.goto("/profil");
    await page.getByLabel("Nama").fill("Sari");
    await page.getByRole("button", { name: /^Simpan/ }).click();
    await page.reload();
    await expect(page.getByLabel("Nama")).toHaveValue("Sari");
    await page.route("**/auth/v1/logout**", (route) => route.abort());
    await page.getByRole("button", { name: "Keluar" }).click();
    await expect(page.getByText(/Kamu belum keluar/)).toBeVisible({ timeout: 20_000 });
    await page.unroute("**/auth/v1/logout**");
    await page.getByRole("button", { name: "Keluar" }).click();
    await expect(page.getByText("Kamu sudah keluar")).toBeVisible();
    await page.goto("/kursus");
    await expect(page).toHaveURL(/masuk/);
  });

  test("learners cannot open the admin page", async ({ page }) => {
    await signIn(page, "lima@example.com");
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Khusus admin" })).toBeVisible();
  });
});
