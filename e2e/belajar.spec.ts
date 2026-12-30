import fs from "fs";
import { expect, test, type Page } from "@playwright/test";
import { APP, APP_SAVED } from "../playwright.config";
import { answerQuestion, button, takeLesson, takeQuiz, verdict } from "./helpers";

const FIRST = "/belajar/apa-itu-bisindo";

test.describe("demo mode", () => {
  test.use({ baseURL: APP });

  test("a new visitor goes from the front page through a lesson, and progress survives a reload", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.goto("/");
    await page.getByRole("link", { name: "Mulai belajar" }).first().click();
    await expect(page.getByRole("heading", { level: 2, name: "Apa itu BISINDO?" })).toBeVisible();
    await expect(page.getByText("0 dari 10 pelajaran selesai")).toBeVisible();
    await expect(page.getByText("Mode demo.")).toBeVisible();

    await page.getByRole("link", { name: "Mulai", exact: true }).click();
    await takeLesson(page);
    await expect(page.getByText(/\+\d+ XP/)).toHaveCount(0);
    await page.getByRole("link", { name: "Lanjut: Komunikasi visual" }).click();
    await expect(page).toHaveURL(/komunikasi-visual/);

    await page.goto("/dashboard");
    await page.reload();
    await expect(page.getByText("1 dari 10 pelajaran selesai")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Komunikasi visual" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("locked and announced lessons cannot be opened, in the path or by address", async ({ page }) => {
    await page.goto("/kursus/dasar-dasar-bisindo");
    await expect(page.getByText("Terkunci", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /^Halo/ })).toHaveCount(0);
    for (const [path, title] of [
      ["/belajar/kosakata-belajar", "Pelajaran ini masih terkunci"],
      ["/belajar/kata-ganti-orang", "Kata ganti orang"],
      ["/kuis/kosakata-belajar", "Kuis ini masih terkunci"],
      ["/kuis/akhir-dasar-dasar-bisindo", "Kuis akhir masih terkunci"],
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    }
  });

  test("the practical assessment is locked and says what is missing", async ({ page }) => {
    await page.goto("/ujian/dasar-dasar-bisindo");
    await expect(page.getByRole("heading", { name: "Masih terkunci" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Belum" })).toHaveCount(3);
    await expect(button(page, /ujian|kamera/i)).toHaveCount(0);
  });

  test("a course with everything but the assessment waits, and is not completed", async ({ page }) => {
    await page.goto("/kursus/ejaan-jari-dan-hitungan");
    await page.evaluate(() => {
      const lesson = "44444444-4444-4444-8444-000000000005";
      const course = "22222222-2222-4222-8222-000000000002";
      localStorage.setItem(
        "isyaratin-demo-progress",
        JSON.stringify({ completedLessonIds: [lesson], passedQuizIds: [lesson, course] })
      );
    });
    await page.reload();
    await expect(page.getByText("Menunggu ujian praktik")).toBeVisible();
    await page.getByRole("link", { name: "Lihat ujian praktik" }).click();
    await expect(page.getByRole("heading", { name: "Semua syarat terpenuhi" })).toBeVisible();
    await expect(page.getByText(/ujian belum\s+bisa diambil dan kursus belum selesai/)).toBeVisible();
  });

  test("the catalogue can be searched and filtered", async ({ page }) => {
    await page.goto("/kursus");
    await expect(page.getByRole("status").filter({ hasText: "6 kursus" })).toBeVisible();
    await page.getByRole("searchbox").fill("etika");
    await expect(page.getByRole("status").filter({ hasText: "1 kursus" })).toBeVisible();
    await page.getByLabel("Tingkat").selectOption("Menengah");
    await expect(page.getByText("Tidak ada kursus yang cocok.")).toBeVisible();
    await button(page, "Hapus saringan").click();
    await expect(page.getByRole("status").filter({ hasText: "6 kursus" })).toBeVisible();
  });

  test("a quiz never receives the key before an answer, and shows mistakes at the end", async ({ page }) => {
    const bodies: string[] = [];
    page.on("response", async (r) => {
      if (r.url().includes("/api/quiz") && r.request().method() === "GET") bodies.push(await r.text());
    });
    await page.goto("/kuis");
    await page.getByRole("link", { name: /Kuis campuran/ }).click();
    await expect(page.locator("fieldset[data-kind]")).toBeVisible();
    expect(bodies.join()).not.toMatch(/correct|explanation/);
    await expect(button(page, "Periksa")).toBeDisabled();

    const { right, asked } = await takeQuiz(page);
    expect(asked).toBe(10);
    await expect(page.getByRole("heading", { name: `${right} dari 10 benar` })).toBeVisible();
    await expect(page.getByText("Jawaban benar", { exact: true })).toHaveCount(asked - right);
    await page.getByRole("link", { name: "Selesai" }).click();
    await expect(page.getByText(`Terakhir ${right} dari 10 benar`)).toBeVisible();
  });

  test("leaving a started quiz asks first", async ({ page }) => {
    await page.goto("/kuis/apa-itu-bisindo");
    await answerQuestion(page);
    await page.getByRole("link", { name: "Tutup kuis" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await button(page, "Lanjut belajar").click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await page.getByRole("link", { name: "Tutup kuis" }).click();
    await button(page, "Keluar").click();
    await expect(page).toHaveURL(/\/kuis$/);
  });

  test("a quiz works with the keyboard alone", async ({ page }) => {
    await page.goto("/kuis/apa-itu-bisindo");
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(verdict(page)).toBeVisible();
    await button(page, "Lanjut").press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  });

  test("a lost connection during a quiz can be retried without losing the place", async ({ page }) => {
    await page.goto("/kuis/apa-itu-bisindo");
    await page.locator("label").first().click();
    await page.route("**/api/quiz/demo", (route) => route.abort());
    await button(page, "Periksa").click();
    await expect(page.getByText(/Belum terkirim/)).toBeVisible();
    await page.unroute("**/api/quiz/demo");
    await button(page, "Periksa").click();
    await expect(verdict(page)).toBeVisible();
  });

  test("the numbers cards play the team's videos, and fall back to the illustration without them", async ({ page }) => {
    test.skip(!fs.existsSync("public/videos/angka_1.mp4"), "the videos are not in public/videos");
    await page.goto("/belajar/angka-dasar");
    const video = page.locator("video");
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.2);
    await button(page, "Balik kartu").click();
    await button(page, "Sudah paham").click();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentSrc)).toContain("/videos/angka_2");

    await page.route("**/videos/**", (route) => route.abort());
    await page.reload();
    await expect(page.locator("main img")).toBeVisible();
    await expect(video).toHaveCount(0);
  });

  test("the alphabet page plays a letter, also slowly, and leads to the packages", async ({ page }) => {
    await page.goto("/alfabet");
    const video = page.locator("video");
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.2);
    await button(page, "Lambat").click();
    expect(await video.evaluate((v: HTMLVideoElement) => v.playbackRate)).toBe(0.5);
    await button(page, "Berikutnya").click();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentSrc)).toContain("/videos/huruf_b");
    await page.getByRole("link", { name: "Belajar per paket" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Abjad A sampai Z" })).toBeVisible();
  });

  test("answers fit on a phone, also with corrections", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/kuis/angka-dasar");
    for (let last = false; !last; ) {
      await answerQuestion(page);
      const spills = await page
        .locator("fieldset[data-kind]")
        .evaluate((field) => [...field.querySelectorAll("button, label")].some((e) => e.scrollWidth > e.clientWidth + 1));
      expect(spills, (await page.locator("fieldset[data-kind]").getAttribute("data-kind"))!).toBe(false);
      last = await button(page, "Lihat hasil").isVisible();
      await button(page, /^(Lanjut|Lihat hasil)$/).click();
      if (!last) await expect(button(page, "Periksa")).toBeVisible();
    }
  });

  test("no page scrolls sideways on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const path of ["/", "/dashboard", "/kursus", "/kursus/dasar-dasar-bisindo", "/kursus/abjad", "/kuis", FIRST, "/belajar/abjad-a-e", "/kursus/kosakata-interaksi-harian", "/belajar/kalimat-kenalan", "/kursus/kosakata-dasar", "/belajar/kata-sopan-santun", "/alfabet", "/kuis/angka-dasar", "/ujian/dasar-dasar-bisindo", "/kartu", "/profil"]) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(wide, path).toBeLessThanOrEqual(0);
    }
  });

  test("the sentence courses are announced until the team has its own videos, also by address", async ({ page }) => {
    const youTube: string[] = [];
    page.on("request", (r) => /youtube/.test(r.url()) && youTube.push(r.url()));
    await page.goto("/kursus");
    await expect(page.getByRole("heading", { name: /Kosakata interaksi harian|Ekspresi & umpan balik/ })).toHaveCount(2);
    await expect(page.getByRole("link", { name: /Kosakata interaksi harian|Ekspresi & umpan balik/ })).toHaveCount(0);
    await expect(page.getByText("Segera hadir", { exact: true })).toHaveCount(2);
    for (const [path, title] of [
      ["/kursus/kosakata-interaksi-harian", "Kosakata interaksi harian"],
      ["/kursus/ekspresi-dan-umpan-balik", "Ekspresi & umpan balik visual"],
      ["/belajar/kalimat-kenalan", "Paket 1: Kenalan"],
      ["/belajar/kalimat-umpan-balik", "Paket 2: Umpan balik"],
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.getByText(/^Segera hadir\./)).toBeVisible();
    }
    for (const quiz of ["kalimat-kenalan", "akhir-kosakata-interaksi-harian"]) {
      await page.goto(`/kuis/${quiz}`);
      await expect(page.getByRole("heading", { level: 1, name: "Kuis tidak ditemukan" })).toBeVisible();
    }
    expect(youTube).toEqual([]);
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

  const earned = async (page: Page) => parseInt((await page.locator("main .sr-only", { hasText: / XP$/ }).textContent())!);

  test("a lesson is saved with XP once, on every device", async ({ page, browser }) => {
    await signIn(page, "satu@example.com");
    await expect(page.getByText("0 XP", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Mulai", exact: true }).click();
    await takeLesson(page);
    // 20 for the lesson and 20 for the first achievement, more when the exercise was passed.
    expect(await earned(page)).toBeGreaterThanOrEqual(20);
    await expect(page.getByText("Langkah Pertama")).toBeVisible();

    await page.goto(FIRST);
    await takeLesson(page);
    expect(await earned(page)).toBeLessThanOrEqual(20); // at most a better exercise, never the lesson again

    const other = await (await browser.newContext({ baseURL: APP_SAVED })).newPage();
    await signIn(other, "satu@example.com");
    await expect(other.getByText("1 dari 10 pelajaran selesai")).toBeVisible();
    await expect(other.getByRole("region", { name: "Perkembanganmu" }).getByText("1 hari", { exact: true })).toBeVisible();
    await expect(other.getByText("3 kartu untuk diulas")).toHaveCount(0);
  });

  test("cards remember what was understood", async ({ page }) => {
    await signIn(page, "enam@example.com");
    await page.goto(FIRST);
    await takeLesson(page);
    await page.goto("/kartu");
    for (let i = 0; i < 3; i++) {
      await button(page, "Balik kartu").click();
      await button(page, i === 0 ? "Ulangi nanti" : "Sudah paham").click();
    }
    await expect(page.getByRole("heading", { name: "2 dari 3 kartu sudah kamu pahami" })).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "1 kartu untuk diulas" })).toBeVisible();
  });

  test("the daily challenge is taken and counted for the daily goal", async ({ page }) => {
    await signIn(page, "tujuh@example.com");
    await page.goto("/profil");
    await page.getByLabel("Yang dihitung").selectOption("questions");
    await page.getByLabel("Jumlah").fill("5");
    await page.getByRole("button", { name: "Simpan" }).click();
    await expect(page.getByText("Tersimpan.")).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByText("0 / 5 soal")).toBeVisible();
    await page.getByRole("link", { name: "Ambil tantangan" }).click();
    expect((await takeQuiz(page)).asked).toBe(5);
    await page.getByRole("link", { name: "Selesai" }).click();
    await expect(page.getByText("5 / 5 soal")).toBeVisible();
    await expect(page.getByText("Target tercapai.")).toBeVisible();
  });

  test("a quiz score is saved", async ({ page }) => {
    await signIn(page, "dua@example.com");
    await page.goto("/kuis/angka-dasar");
    const failRefresh = () => page.route("**/rest/v1/learning_paths**", (route) => route.abort());
    for (let last = false; !last; ) {
      await answerQuestion(page);
      last = await button(page, "Lihat hasil").isVisible();
      if (last) await failRefresh();
      await button(page, /^(Lanjut|Lihat hasil)$/).click();
      if (!last) await expect(button(page, "Periksa")).toBeVisible();
    }
    // The refresh after it fails, which must not take the result away.
    await page.waitForEvent("console", (message) => message.text().startsWith("Courses could not be loaded"));
    await expect(page.getByRole("heading", { name: /dari 12 benar/ })).toBeVisible();
    await page.unroute("**/rest/v1/learning_paths**");
    await page.goto("/kuis");
    await expect(page.getByText(/Terakhir \d dari 12 benar/)).toBeVisible();
  });

  test("a failed database says so instead of showing sample courses, and recovers", async ({ page }) => {
    await signIn(page, "tiga@example.com");
    await page.route("**/rest/v1/learning_paths**", (route) => route.abort());
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Pelajaran belum bisa dimuat" })).toBeVisible({ timeout: 20_000 });
    await page.unroute("**/rest/v1/learning_paths**");
    await button(page, "Coba lagi").click();
    await expect(page.getByRole("heading", { level: 2, name: "Apa itu BISINDO?" })).toBeVisible();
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
    await expect(page.getByRole("banner").getByRole("link", { name: "Masuk" })).toBeVisible();
    await page.goto("/profil");
    await expect(page).toHaveURL(/masuk/);
  });

  test("a visitor can look at courses, and signs in to learn", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Jelajahi materi" }).click();
    await page.getByRole("link", { name: /Dasar-dasar BISINDO/ }).click();
    await page.getByRole("link", { name: "Mulai", exact: true }).click();
    await expect(page).toHaveURL(/masuk\?redirect=%2Fbelajar%2Fapa-itu-bisindo/);
  });

  test("a new account checks its fields, opens the app with its name, and exists only once", async ({ page }) => {
    const fill = async (values: Record<string, string>) => {
      for (const [label, value] of Object.entries(values)) await page.getByLabel(label, { exact: true }).fill(value);
    };
    const create = button(page, "Buat akun");
    await page.goto("/daftar");
    await create.click();
    await expect(page.getByText("Nama lengkap minimal 2 karakter.")).toBeVisible();
    await expect(page.getByLabel("Nama lengkap")).toBeFocused();
    await fill({ "Nama lengkap": "Rani Putri", Email: "baru@example.com", "Kata sandi": "Password123", "Ulangi kata sandi": "Password124" });
    await page.getByRole("checkbox").check();
    await create.click();
    await expect(page.getByText("Kedua kata sandi belum sama.")).toBeVisible();
    await fill({ "Ulangi kata sandi": "Password123" });
    await create.click();
    await expect(page).toHaveURL(/\/dashboard$/);
    const avatar = page.getByRole("banner").getByRole("link", { name: "Profil" });
    await expect(avatar).toHaveText("R");
    for (const [width, height] of [[1280, 800], [360, 740]]) {
      await page.setViewportSize({ width, height });
      await expect(avatar).toBeInViewport({ ratio: 1 });
      if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/avatar-${width}.png`, animations: "disabled" });
    }
    await avatar.click();
    await expect(page.getByRole("heading", { level: 1, name: "Rani Putri" })).toBeVisible();
    await expect(avatar).toHaveAttribute("aria-current", "page");

    // The front page knows who is signed in too, and never offers to sign in, not even while it loads.
    const signInLink = page.getByRole("banner").getByRole("link", { name: "Masuk" });
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/auth/v1/user**", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/");
    await expect(signInLink).toHaveCount(0);
    release();
    await expect(avatar).toHaveText("R");
    await expect(signInLink).toHaveCount(0);
    if (process.env.SCREENSHOTS) {
      for (const width of [360, 1280]) {
        await page.setViewportSize({ width, height: 740 });
        await page.screenshot({ path: `${process.env.SCREENSHOTS}/depan-${width}.png`, animations: "disabled" });
      }
    }
    await avatar.click();
    await expect(page).toHaveURL(/\/profil$/);

    await page.context().clearCookies();
    await page.goto("/daftar");
    await fill({ "Nama lengkap": "Rani Putri", Email: "baru@example.com", "Kata sandi": "Password123", "Ulangi kata sandi": "Password123" });
    await page.getByRole("checkbox").check();
    await create.click();
    await expect(page.getByText("Email ini sudah terdaftar. Masuk dengan email itu.")).toBeVisible();
  });

  test("signing in explains empty fields and a wrong password", async ({ page }) => {
    await page.goto("/masuk");
    const enter = page.getByRole("button", { name: "Masuk", exact: true });
    await enter.click();
    await expect(page.getByText("Email wajib diisi.")).toBeVisible();
    await expect(page.getByText("Kata sandi wajib diisi.")).toBeVisible();
    await page.route("**/auth/v1/token**", (route) =>
      route.fulfill({ status: 400, json: { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" } })
    );
    await page.getByLabel("Email").fill("satu@example.com");
    await page.getByLabel("Kata sandi", { exact: true }).fill("salah");
    await enter.click();
    await expect(page.getByText("Email atau kata sandi salah.")).toBeVisible();
    await expect(page).toHaveURL(/\/masuk/);
  });

  test("a database without the latest migrations is named, and no sample courses appear", async ({ page }) => {
    // The answer of a real project where 008 was not applied.
    await page.route("**/rest/v1/learning_paths**", (route) =>
      route.fulfill({
        status: 400,
        json: {
          code: "PGRST200",
          details: null,
          hint: null,
          message: "Could not find a relationship between 'courses' and 'practical_assessments' in the schema cache",
        },
      })
    );
    await page.goto("/kursus");
    await expect(page.getByRole("heading", { level: 1, name: "Database belum diperbarui" })).toBeVisible();
    await expect(page.getByText("SUPABASE_SETUP.md")).toBeVisible();
    await expect(page.getByText("Dasar-dasar BISINDO")).toHaveCount(0);
    await page.unroute("**/rest/v1/learning_paths**");
    await button(page, "Coba lagi").click();
    await expect(page.getByRole("link", { name: /Dasar-dasar BISINDO/ })).toBeVisible();
  });

  test("the leaderboard lists only learners who chose to appear", async ({ page }) => {
    await signIn(page, "delapan@example.com");
    await page.goto(FIRST);
    await takeLesson(page);
    const name = "Pelajar Delapan";
    for (const shown of [true, false]) {
      await page.goto("/profil");
      await page.getByLabel("Nama").fill(name);
      await page.getByRole("checkbox", { name: "Tampilkan saya di peringkat" }).setChecked(shown);
      await page.getByRole("button", { name: /^Simpan/ }).click();
      await expect(page.getByText("Tersimpan.")).toBeVisible();
      const loaded = page.waitForResponse("**/rpc/get_leaderboard");
      await page.goto("/leaderboard");
      await loaded;
      await expect(page.getByText("Memuat…")).toBeHidden();
      await expect(page.locator("main").getByText(name)).toHaveCount(shown ? 1 : 0);
    }
  });

  test("learners cannot open the admin page", async ({ page }) => {
    await signIn(page, "lima@example.com");
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Khusus admin" })).toBeVisible();
  });
});
