import fs from "fs";
import path from "path";
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { APP, APP_WITHOUT_ML, HAS_ML, ML_REPO } from "../playwright.config";
import { FIXTURES } from "./fixtures";

let browser: Browser | undefined;
test.afterEach(async () => browser?.close());

/** Opens the page with a recording as the webcam, a denied permission, or no webcam at all. */
async function openPage(camera: string | "denied" | "missing", base = APP): Promise<Page> {
  const fake = camera !== "denied" && camera !== "missing";
  const clip = path.join(FIXTURES, `${camera}.mjpeg`);
  test.skip(fake && !fs.existsSync(clip), `No webcam clip ${clip}, and no recordings in ${ML_REPO} to make it from`);
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      // The real graphics card: software rendering is too slow for the hand detector.
      "--use-angle=gl-egl",
      "--ignore-gpu-blocklist",
      ...(camera === "missing" ? ["--use-fake-device-for-media-stream=device-count=0"] : []),
      ...(camera === "denied" ? ["--use-fake-device-for-media-stream"] : []),
      ...(fake
        ? ["--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${clip}`]
        : []),
    ],
  });
  const context = await browser.newContext({ permissions: camera === "denied" ? [] : ["camera"] });
  const page = await context.newPage();
  await page.goto(`${base}/praktik`);
  return page;
}

/** For tests of the model's own answer. */
const needsModel = () => test.skip(!HAS_ML, `The real model is not installed: no ${ML_REPO}`);

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function turnOn(page: Page) {
  await button(page, "Nyalakan kamera").click();
  await expect(button(page, "Mulai")).toBeVisible({ timeout: 30_000 });
}

async function record(page: Page, ms: number) {
  await button(page, "Mulai").click();
  await expect(page.getByText("Merekam")).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(ms);
  await button(page, "Berhenti").click();
}

const result = (page: Page) => page.locator("[data-status]");
const problem = (page: Page) => page.locator("[data-problem]");

for (const [clip, name] of [["angka1", "Angka 1"], ["angka2", "Angka 2"]]) {
  test(`recognizes ${name} through the real model, gives no XP and can be repeated`, async () => {
    needsModel();
    const page = await openPage(clip);
    await page.waitForLoadState("networkidle");
    const storage = () => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));
    const before = await storage();
    const writes: string[] = [];
    page.on("request", (r) => r.method() !== "GET" && writes.push(new URL(r.url()).pathname));

    await page.getByRole("radio", { name }).check();
    await turnOn(page);
    await expect(page.getByText("1 tangan terlihat")).toBeVisible();
    const answered = page.waitForResponse("**/api/gesture/recognize");
    await record(page, 2000);
    const answer = await (await answered).json();
    expect(answer).toMatchObject({ status: "recognized", predicted_label: clip === "angka1" ? "ANGKA_1" : "ANGKA_2", experimental: true });
    expect(answer).not.toHaveProperty("nearest");

    await expect(result(page)).toHaveAttribute("data-status", "recognized");
    await expect(result(page)).toContainText(`Paling mirip ${name}`);
    await expect(result(page)).toContainText("Ini bukan probabilitas");
    await expect(page.getByRole("note")).toContainText("Model eksperimental");

    const drawn = await page.locator("canvas").first().evaluate((canvas: HTMLCanvasElement) =>
      canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data.some((value) => value > 0)
    );
    expect(drawn).toBe(true);

    expect(writes).toEqual(["/api/gesture/recognize"]);
    expect(await storage()).toBe(before);

    if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/${clip}.png`, fullPage: true });
    await button(page, "Ulangi praktik").click();
    await expect(result(page)).toBeHidden();
    await button(page, "Batal").click();
    await expect(button(page, "Mulai")).toBeVisible();
  });
}

test("reports a different target as different, not as wrong", async () => {
  needsModel();
  const page = await openPage("angka2");
  await turnOn(page);
  await record(page, 2000);
  await expect(result(page)).toContainText("Berbeda dari target Angka 1");
});

test("sends both hands", async () => {
  const page = await openPage("twoHands");
  await turnOn(page);
  await expect(page.getByText("2 tangan terlihat")).toBeVisible();
  const sent = page.waitForRequest("**/api/gesture/recognize");
  await record(page, 1500);
  const { frames } = (await sent).postDataJSON() as { frames: { hands: { handedness: string }[] }[] };
  const both = frames.filter((f) => f.hands.length === 2);
  expect(both.length).toBeGreaterThan(frames.length / 2);
  if (HAS_ML) await expect(result(page)).toBeVisible();
});

test("no hand in view gives insufficient_data", async () => {
  needsModel();
  const page = await openPage("noHands");
  await turnOn(page);
  await expect(page.getByText("Tangan belum terlihat")).toBeVisible();
  await record(page, 1500);
  await expect(result(page)).toHaveAttribute("data-status", "insufficient_data");
  await expect(result(page)).toContainText("Tangan tidak cukup terlihat");
});

test("too short a recording gives insufficient_data", async () => {
  needsModel();
  const page = await openPage("angka1");
  await turnOn(page);
  // Pressed from inside the page: Playwright needs most of a second for a click next to the hand detector.
  await page.evaluate(() => {
    const timer = setInterval(() => {
      const stop = [...document.querySelectorAll("button")].find((b) => b.textContent === "Berhenti");
      if (!stop) return;
      clearInterval(timer);
      stop.click();
    }, 10);
  });
  await button(page, "Mulai").click();
  await expect(result(page)).toContainText("Rekaman terlalu pendek", { timeout: 15_000 });
});

test("a gesture unlike every example gives unknown", async () => {
  needsModel();
  const page = await openPage("angka1");
  // The real recording with its points folded together, judged by the real model.
  await page.route("**/api/gesture/recognize", async (route) => {
    if (route.request().method() === "GET") return route.continue(); // the status check
    const body = route.request().postDataJSON();
    for (const frame of body.frames) {
      for (const hand of frame.hands) hand.landmarks = [...hand.landmarks].reverse();
    }
    await route.continue({ postData: JSON.stringify(body) });
  });
  await turnOn(page);
  await record(page, 1500);
  await expect(result(page)).toHaveAttribute("data-status", "unknown");
});

test("stops by itself at the longest allowed gesture", async () => {
  needsModel();
  const page = await openPage("angka1");
  await turnOn(page);
  await button(page, "Mulai").click();
  await expect(result(page)).toBeVisible({ timeout: 25_000 });
  await expect(problem(page)).toBeHidden();
});

test("explains a denied camera", async () => {
  const page = await openPage("denied");
  await button(page, "Nyalakan kamera").click();
  await expect(problem(page)).toHaveAttribute("data-problem", "camera_denied");
  await expect(button(page, "Nyalakan kamera")).toBeEnabled();
});

test("explains a missing camera", async () => {
  const page = await openPage("missing");
  await button(page, "Nyalakan kamera").click();
  await expect(problem(page)).toHaveAttribute("data-problem", "camera_missing");
});

test("explains a detector that cannot load, turns the camera off and recovers", async () => {
  const page = await openPage("angka1");
  await page.route("**/models/hand_landmarker.task", (route) => route.abort());
  await button(page, "Nyalakan kamera").click();
  await expect(problem(page)).toHaveAttribute("data-problem", "detector_failed", { timeout: 30_000 });
  expect(await page.locator("video").evaluate((video: HTMLVideoElement) => video.srcObject)).toBeNull();
  await page.unroute("**/models/hand_landmarker.task");
  await turnOn(page);
  await expect(problem(page)).toBeHidden();
});

test("explains an unreachable app server and stays usable", async () => {
  const page = await openPage("angka1");
  await page.route("**/api/gesture/recognize", (route) => route.abort());
  await turnOn(page);
  await record(page, 1000);
  await expect(problem(page)).toHaveAttribute("data-problem", "backend_unavailable");
  await expect(button(page, "Mulai")).toBeEnabled();
});

test("explains a stopped ML service and stays usable", async () => {
  const page = await openPage("angka1", APP_WITHOUT_ML);
  await expect(page.getByText(/^Pengenalan gerakan sedang offline/)).toBeVisible();
  await turnOn(page);
  await record(page, 1000);
  await expect(problem(page)).toHaveAttribute("data-problem", "ml_unavailable");
  await expect(button(page, "Mulai")).toBeEnabled();
});

test("turns the camera off on request and on again", async () => {
  const page = await openPage("angka1");
  await turnOn(page);
  await button(page, "Matikan kamera").click();
  await expect(page.getByText("Kamera mati")).toBeVisible();
  expect(await page.locator("video").evaluate((video: HTMLVideoElement) => video.srcObject)).toBeNull();
  await turnOn(page);
  await expect(page.getByText("1 tangan terlihat")).toBeVisible();
});
