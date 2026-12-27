import fs from "fs";
import path from "path";
import { defineConfig } from "@playwright/test";

/** The isyaratin-ml repository. Its service and recordings are only read. */
export const ML_REPO = path.resolve(process.env.ML_REPO || "../isyaratin-ml");
/** Without that repository the tests that need the real model are skipped, and everything else still runs. */
export const HAS_ML = fs.existsSync(path.join(ML_REPO, ".venv/bin/python"));
/** Demo mode: no Supabase, no account. */
export const APP = "http://localhost:3110";
export const APP_WITHOUT_ML = "http://localhost:3111";
/** With accounts, on the stand-in for Supabase in e2e/supabase.ts. Never a real project. */
export const APP_SAVED = "http://localhost:3112";

const demo = {
  NEXT_PUBLIC_SUPABASE_URL: "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
  NEXT_DIST_DIR: ".next-e2e/demo",
};
const saved = {
  NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54399",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "test",
  NEXT_PUBLIC_SITE_URL: APP_SAVED,
  NEXT_DIST_DIR: ".next-e2e/saved",
};

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/setup.ts",
  workers: 1, // MediaPipe needs the graphics card to itself
  timeout: 60_000,
  use: {
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || undefined,
      // The real graphics card: software rendering is too slow for the hand detector.
      args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist"],
    },
  },
  webServer: [
    ...(HAS_ML
      ? [
          {
            command: ".venv/bin/python main.py serve --experimental --port 8766",
            cwd: ML_REPO,
            url: "http://127.0.0.1:8766/health",
          },
        ]
      : []),
    {
      command: "npm run build && npx next start -p 3110",
      url: APP,
      env: { ...demo, ML_SERVICE_URL: "http://127.0.0.1:8766" },
      timeout: 180_000,
    },
    {
      // Same build, but pointing at a port where nothing listens.
      command: `until curl -sf ${APP} >/dev/null; do sleep 1; done; npx next start -p 3111`,
      url: APP_WITHOUT_ML,
      env: { ...demo, ML_SERVICE_URL: "http://127.0.0.1:1" },
      timeout: 200_000,
    },
    {
      command: "npm run build && npx next start -p 3112",
      url: APP_SAVED,
      env: saved,
      timeout: 180_000,
    },
  ],
});
