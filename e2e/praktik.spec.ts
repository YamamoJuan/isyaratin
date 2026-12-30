import fs from "fs";
import path from "path";
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { APP, ML_REPO } from "../playwright.config";
import { FIXTURES } from "./fixtures";

let browser: Browser | undefined;
test.afterEach(async () => browser?.close());

/** Opens the page with a recording as the webcam, a denied permission, or no webcam at all. */
async function openPage(camera: string | "denied" | "missing"): Promise<Page> {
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
  await page.goto(`${APP}/praktik`);
  return page;
}

const button = (page: Page, name: string) => page.getByRole("button", { name });
const pick = (page: Page, name: string) => page.getByRole("radio", { name }).check();
const feedback = (page: Page) => page.locator("[data-status]");
const problem = (page: Page) => page.locator("[data-problem]");

async function turnOn(page: Page) {
  await button(page, "Nyalakan kamera").click();
  await expect(feedback(page)).toBeVisible({ timeout: 30_000 });
}

const succeeds = (page: Page) => expect(feedback(page)).toHaveAttribute("data-status", "done", { timeout: 15_000 });

/** Watches the feedback for a while and returns every status that was shown. */
const watch = (page: Page, ms: number) =>
  page.evaluate(async (ms) => {
    const seen = new Set<string | null | undefined>();
    const end = performance.now() + ms;
    while (performance.now() < end) {
      seen.add(document.querySelector("[data-status]")?.getAttribute("data-status"));
      await new Promise(requestAnimationFrame);
    }
    return [...seen];
  }, ms);

for (const n of [1, 2, 3, 4, 5]) {
  test(`Angka ${n} succeeds by itself and nothing about the hand is sent or stored`, async () => {
    const page = await openPage(`angka${n}`);
    await page.waitForLoadState("networkidle");
    const storage = () => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));
    const before = await storage();
    const requests: string[] = [];
    page.on("request", (r) => (r.method() !== "GET" || r.url().includes("/api/")) && requests.push(r.url()));

    await pick(page, `Angka ${n}`);
    await turnOn(page);
    await expect(page.getByRole("button", { name: /^(Mulai|Berhenti|Rekam)/ })).toHaveCount(0);
    await succeeds(page);
    await expect(feedback(page)).toContainText(`cocok dengan Angka ${n}`);
    await expect(page.getByRole("main").getByRole("status")).toContainText("Berhasil!");
    await expect(page.getByRole("note")).toContainText("bisa keliru dan tidak memberi XP");

    const drawn = await page.locator("canvas").first().evaluate((canvas: HTMLCanvasElement) =>
      canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data.some((value) => value > 0)
    );
    expect(drawn).toBe(true);
    expect(requests).toEqual([]);
    expect(await storage()).toBe(before);
  });
}

test("a wrong target names the finger to fix and does not succeed; switching keeps the camera on", async () => {
  const page = await openPage("angka2");
  await pick(page, "Angka 1");
  await turnOn(page);
  await expect(feedback(page)).toHaveAttribute("data-status", "wrong");
  await expect(feedback(page)).toContainText(/jari tengah/i);
  expect(await watch(page, 4000)).not.toContain("done");
  await expect(button(page, "Lanjut")).toHaveCount(0);

  const stream = await page.locator("video").evaluateHandle((video: HTMLVideoElement) => video.srcObject);
  await pick(page, "Angka 2");
  await succeeds(page);
  expect(await page.locator("video").evaluate((video: HTMLVideoElement, old) => video.srcObject === old, stream)).toBe(true);
});

test("after success goes on to the next number or repeats, with the camera on", async () => {
  const page = await openPage("angka1");
  await turnOn(page);
  await succeeds(page);
  await button(page, "Ulangi").click();
  await expect(button(page, "Ulangi")).toBeHidden();
  await succeeds(page);
  await button(page, "Lanjut ke Angka 2").click();
  await expect(page.getByRole("radio", { name: "Angka 2" })).toBeChecked();
  await expect(feedback(page)).toHaveAttribute("data-status", "wrong");
  await expect(feedback(page)).toContainText(/jari tengah/i);
});

test("asks for a hand when there is none", async () => {
  const page = await openPage("noHands");
  await turnOn(page);
  await expect(feedback(page)).toContainText("Angkat tanganmu");
  expect(await watch(page, 3000)).toEqual(["none"]);
});

test("an upright phone picture fills its box, next to the feedback", async () => {
  const page = await openPage("portrait");
  await page.setViewportSize({ width: 360, height: 740 });
  // A phone turns the asked size with the screen; Chromium's fake webcam would crop to it instead.
  await page.evaluate(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = () => open({ video: { width: 720, height: 1280 } });
  });
  await pick(page, "Angka 2");
  await turnOn(page);
  const { picture, box } = await page.locator("video").evaluate((video: HTMLVideoElement) => ({
    picture: video.videoWidth / video.videoHeight,
    box: video.clientWidth / video.clientHeight,
  }));
  expect(picture).toBeLessThan(1);
  expect(box).toBeCloseTo(picture, 1);
  await expect(page.locator("video")).toBeInViewport({ ratio: 0.99 });
  await expect(feedback(page)).toBeInViewport({ ratio: 1 });
  await succeeds(page);
  await expect(button(page, "Lanjut ke Angka 3")).toBeInViewport({ ratio: 1 });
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

test("turns the camera off on request and on again", async () => {
  const page = await openPage("angka1");
  await turnOn(page);
  await button(page, "Matikan kamera").click();
  await expect(page.getByText("Kamera mati")).toBeVisible();
  expect(await page.locator("video").evaluate((video: HTMLVideoElement) => video.srcObject)).toBeNull();
  await turnOn(page);
  await succeeds(page);
});
