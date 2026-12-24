import path from "path";
import { defineConfig } from "@playwright/test";

/** The isyaratin-ml repository. Its service and recordings are only read. */
export const ML_REPO = path.resolve(process.env.ML_REPO || "../isyaratin-ml");
export const APP = "http://localhost:3100";
export const APP_WITHOUT_ML = "http://localhost:3101";

// Without Supabase the app runs in demo mode, so the tests need no account and cannot touch a real database.
const demo = { NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "" };

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/fixtures.ts",
  workers: 1, // MediaPipe runs on the CPU; parallel browsers would starve each other
  timeout: 60_000,
  webServer: [
    {
      command: ".venv/bin/python main.py serve --experimental --port 8766",
      cwd: ML_REPO,
      url: "http://127.0.0.1:8766/health",
    },
    {
      command: "npm run build && npx next start -p 3100",
      url: APP,
      env: { ...demo, ML_SERVICE_URL: "http://127.0.0.1:8766" },
      timeout: 180_000,
    },
    {
      // Same build, but pointing at a port where nothing listens.
      command: `until curl -sf ${APP} >/dev/null; do sleep 1; done; npx next start -p 3101`,
      url: APP_WITHOUT_ML,
      env: { ...demo, ML_SERVICE_URL: "http://127.0.0.1:1" },
      timeout: 200_000,
    },
  ],
});
