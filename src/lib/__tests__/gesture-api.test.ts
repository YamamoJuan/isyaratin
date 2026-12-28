import http from "http";
import type { AddressInfo } from "net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const supabase = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabase/server", () => ({ createServerSupabaseClient: async () => supabase.client }));

import { GET, POST } from "@/app/api/gesture/recognize/route";
import { MAX_BODY_BYTES } from "@/lib/gesture/contract";

const point = { x: 0.5, y: 0.5 };
const hand = (handedness = "Right") => ({ handedness, landmarks: Array(21).fill(point) });
const gesture = (hands: unknown[] = [hand()], frames = 30, step = 33) => ({
  image_width: 1280,
  image_height: 720,
  frames: Array.from({ length: frames }, (_, i) => ({ timestamp: 1000 + i * step, hands })),
});
const about = { model_version: "experimental-test", experimental: true, label_source: "weak_label" };

let server: http.Server;
let received: { path?: string; body: string }[];
let reply: (response: http.ServerResponse) => void;
const answer = (body: unknown, status = 200) => {
  reply = (r) => r.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
};

const call = async (body: unknown) => {
  const response = await POST(
    new Request("http://localhost/api/gesture/recognize", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );
  return { status: response.status, body: await response.json() };
};

/** A stand-in for the Python service on a real port, to test what the route does with its answers. */
beforeEach(async () => {
  received = [];
  supabase.client = null;
  server = http.createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      received.push({ path: request.url, body });
      reply(response);
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  vi.stubEnv("ML_SERVICE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
});

describe("GET /api/gesture/recognize", () => {
  const online = async () => (await (await GET()).json()).online;

  it("tells whether the service runs", async () => {
    answer({ status: "ok" });
    expect(await online()).toBe(true);
    expect(received[0].path).toBe("/health");
    answer({}, 500);
    expect(await online()).toBe(false);
    vi.stubEnv("ML_SERVICE_URL", "http://127.0.0.1:1");
    expect(await online()).toBe(false);
  });

  it("needs no service when no address is set", async () => {
    vi.stubEnv("ML_SERVICE_URL", "");
    expect(await online()).toBe(true);
    expect(await call(gesture([]))).toMatchObject({ status: 200, body: { status: "insufficient_data" } });
    expect(received).toEqual([]);
  });
});

describe("POST /api/gesture/recognize", () => {
  it.each([
    [{ status: "recognized", predicted_label: "ANGKA_1", similarity: 0.61, reason: null }, ["predicted_label", "similarity"]],
    [{ status: "unknown", predicted_label: null, similarity: 0.2, reason: null }, ["similarity"]],
    [{ status: "insufficient_data", predicted_label: null, similarity: null, reason: "too_short" }, ["reason"]],
  ])("passes on %o without debugging fields, XP or scores", async (result, fields) => {
    answer({ ...result, ...about, nearest: [{ label: "ANGKA_2", similarity: 0.1, distance: 1 }] });
    const sent = gesture([hand("Left"), hand("Right")]);
    const { status, body } = await call(sent);
    expect(status).toBe(200);
    expect(Object.keys(body).sort()).toEqual([...fields, "experimental", "model_version", "status"].sort());
    expect(received).toHaveLength(1);
    expect(received[0].path).toBe("/v1/recognize");
    expect(JSON.parse(received[0].body)).toEqual(sent);
  });

  it("accepts frames without a hand and an empty recording, which the service judges", async () => {
    answer({ status: "insufficient_data", reason: "hand_not_visible", ...about });
    expect((await call(gesture([]))).body.reason).toBe("hand_not_visible");
    expect((await call(gesture([], 0))).status).toBe(200);
  });

  it.each([
    ["not JSON", "{"],
    ["no size", { frames: [] }],
    ["20 points", gesture([{ handedness: "Right", landmarks: Array(20).fill(point) }])],
    ["pixels", gesture([{ handedness: "Right", landmarks: Array(21).fill({ x: 412, y: 300 }) }])],
    ["unknown side", gesture([hand("?")])],
    ["three hands", gesture([hand(), hand(), hand()])],
    ["face or pose points", { ...gesture(), pose: [] }],
    ["repeated time", gesture([hand()], 30, 0)],
    ["over 10 seconds", gesture([hand()], 200, 60)],
    ["too many frames", gesture([hand()], 601, 1)],
  ])("refuses %s before it reaches the service", async (_name, body) => {
    expect(await call(body)).toEqual({ status: 422, body: { error: "invalid_request" } });
    expect(received).toHaveLength(0);
  });

  it("refuses a body that is too large", async () => {
    expect(await call(" ".repeat(MAX_BODY_BYTES + 1))).toEqual({ status: 413, body: { error: "too_large" } });
  });

  it("asks for a login when Supabase is set up", async () => {
    answer({ status: "unknown", similarity: 0, ...about });
    supabase.client = { auth: { getUser: async () => ({ data: { user: null } }) } };
    expect(await call(gesture())).toEqual({ status: 401, body: { error: "unauthorized" } });
    expect(received).toHaveLength(0);
    // Only auth exists on this client, so any attempt to save XP, progress or a score would throw.
    supabase.client = { auth: { getUser: async () => ({ data: { user: { id: "u" } } }) } };
    expect((await call(gesture())).status).toBe(200);
  });

  it("reports a stopped, slow or broken service", async () => {
    answer({ error: "recognition failed" }, 500);
    expect((await call(gesture())).status).toBe(502);
    answer({ status: "recognized" });
    expect((await call(gesture())).status).toBe(502);
    reply = (r) => r.end("<html>");
    expect((await call(gesture())).status).toBe(502);
    answer({ error: "invalid request" }, 422);
    expect((await call(gesture())).status).toBe(422);

    vi.spyOn(AbortSignal, "timeout").mockReturnValueOnce(AbortSignal.abort(new DOMException("slow", "TimeoutError")));
    expect(await call(gesture())).toEqual({ status: 504, body: { error: "ml_timeout" } });

    vi.stubEnv("ML_SERVICE_URL", "http://127.0.0.1:1");
    expect(await call(gesture())).toEqual({ status: 503, body: { error: "ml_unavailable" } });
  });
});
