import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { addUser, applyMigration, asUser, callAs, openDatabase, playQuiz } from "./database";
import samples from "./handshape-samples.json";

const session = vi.hoisted(() => ({ client: null as unknown, createAdmin: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createServerSupabaseClient: async () => session.client }));
vi.mock("@supabase/supabase-js", () => ({ createClient: session.createAdmin }));

import { GET, POST } from "@/app/api/assessment/route";
import { MAX_BODY_BYTES } from "@/lib/gesture/contract";

const COURSE = "22222222-2222-4222-8222-000000000002";
const LEARNER = "eeeeeeee-0000-4000-8000-000000000011";
const OTHER = "eeeeeeee-0000-4000-8000-000000000012";
const LABELS = ["ANGKA_1", "ANGKA_2", "ANGKA_3", "ANGKA_4", "ANGKA_5"];
let db: PGlite;

const exams = async () =>
  (
    await db.query<{ course_id: string; integration_status: string; instructions: string[] }>(
      "select course_id, integration_status, instructions from public.practical_assessments order by course_id"
    )
  ).rows;

/** The queries of the route, run with the rights of this user. */
const signIn = (user: string | null) => {
  const from = () => {
    const filters: string[] = [];
    const query = {
      select: () => query,
      eq: (_column: string, value: string) => (filters.push(value), query),
      maybeSingle: async () => {
        const [row] = await asUser<Record<string, unknown>>(
          db,
          user!,
          `select a.status, to_jsonb(p) as assessment, to_jsonb(r) as result from public.assessment_attempts a
           join public.practical_assessments p on p.id = a.assessment_id
           left join public.assessment_results r on r.attempt_id = a.id where a.id = $1 and a.user_id = $2`,
          filters
        );
        return { data: row ?? null, error: null };
      },
    };
    return query;
  };
  session.client = { auth: { getUser: async () => ({ data: { user: user && { id: user } } }) }, from };
};

const start = () => callAs<string>(db, LEARNER, "start_assessment_secure", [COURSE]);
const hold = (shown: number, { frames = 30, step = 33 } = {}) => ({
  image_width: 1280,
  image_height: 720,
  frames: Array.from({ length: frames }, (_, i) => ({
    timestamp: 1000 + i * step,
    hands: [samples[`ANGKA_${shown}` as "ANGKA_1"][0]],
  })),
});
const signs = (change: Record<string, unknown> = {}) => ({
  ...Object.fromEntries(LABELS.map((label, i) => [label, hold(i + 1)])),
  ...change,
});
const send = async (attempt_id: string, held: unknown = signs()) => {
  const body = JSON.stringify({ attempt_id, signs: held });
  const response = await POST(new Request("http://localhost/api/assessment", { method: "POST", body }));
  return { status: response.status, body: await response.json() };
};
const statusOf = async (attempt: string) =>
  (await db.query<{ status: string }>("select status from public.assessment_attempts where id = $1", [attempt])).rows[0].status;

beforeAll(async () => {
  db = await openDatabase();
  for (const user of [LEARNER, OTHER]) await addUser(db, user);
  const { rows } = await db.query<{ id: string }>(
    `select l.id from public.lessons l join public.modules m on m.id = l.module_id
     where m.course_id = $1 and not l.is_coming_soon order by m.sort_order, l.sort_order`,
    [COURSE]
  );
  for (const { id } of rows) {
    await playQuiz(db, LEARNER, { lesson: id });
    await callAs(db, LEARNER, "complete_lesson_secure", [id, 60]);
  }
  await playQuiz(db, LEARNER, { course: COURSE });
}, 60_000);
afterAll(() => db.close());

beforeEach(() => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-key");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test");
  session.createAdmin.mockReset().mockReturnValue({
    rpc: async (_name: string, p: { p_attempt_id: string; p_verifier: string; p_details: unknown }) => {
      const sql = "select public.record_assessment_result($1, $2, $3) as r";
      const params = [p.p_attempt_id, p.p_verifier, JSON.stringify(p.p_details)];
      // The service role has no user of its own.
      const [{ r }] = await asUser<{ r: unknown }>(db, "", sql, params, "service_role");
      return { data: r, error: null };
    },
  });
  signIn(LEARNER);
  return () => vi.unstubAllEnvs();
});

it("012 opens only the numbers exam, can run twice and keeps an admin's instructions", async () => {
  const before = await openDatabase("012");
  const read = async () =>
    (
      await before.query<{ course_id: string; integration_status: string; instructions: string[] }>(
        "select course_id, integration_status, instructions from public.practical_assessments order by course_id"
      )
    ).rows;
  const [first, numbers] = await read();
  expect([first.integration_status, numbers.integration_status]).toEqual(["pending", "pending"]);
  await applyMigration(before, "012");
  const after = await read();
  expect(after).toEqual(await exams());
  expect(after[0]).toEqual(first);
  expect(after[1]).toMatchObject({ course_id: COURSE, integration_status: "ready" });
  expect(after[1].instructions.join()).toContain("Wajah tidak perlu terlihat");
  await applyMigration(before, "012");
  expect(await read()).toEqual(after);

  await before.exec(`update public.practical_assessments set instructions = '["Isi admin"]'`);
  await applyMigration(before, "012");
  expect((await read())[1].instructions).toEqual(["Isi admin"]);

  // One sign more or less than the app can check: stays closed.
  await before.exec(`update public.practical_assessments set integration_status = 'pending', tasks = tasks || '[{"label": "HALO"}]'`);
  await applyMigration(before, "012");
  expect((await read()).map((row) => row.integration_status)).toEqual(["pending", "pending"]);
  await before.close();
}, 30_000);

it("is unavailable without the service key or without Supabase", async () => {
  const available = async () => (await (await GET()).json()).available;
  expect(await available()).toBe(true);
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  expect(await available()).toBe(false);
  const attempt = await start();
  expect(await send(attempt)).toEqual({ status: 503, body: { error: "unavailable" } });
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-key");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  expect(await available()).toBe(false);
  session.client = null;
  expect((await send(attempt)).status).toBe(503);
  expect(session.createAdmin).not.toHaveBeenCalled();
  expect(await statusOf(attempt)).toBe("started");
});

it("refuses visitors, other people's attempts, replaced attempts and broken requests", async () => {
  const replaced = await start();
  const attempt = await start();
  expect((await send(replaced)).status).toBe(409);
  signIn(null);
  expect(await send(attempt)).toEqual({ status: 401, body: { error: "unauthorized" } });
  signIn(OTHER);
  expect(await send(attempt)).toEqual({ status: 404, body: { error: "not_found" } });
  signIn(LEARNER);
  expect((await send("not-an-id")).status).toBe(422);
  expect((await send(attempt, { ANGKA_1: { frames: [] } })).status).toBe(422);
  expect((await send(attempt, " ".repeat(MAX_BODY_BYTES))).status).toBe(413);
  expect(session.createAdmin).not.toHaveBeenCalled();
  expect(await statusOf(attempt)).toBe("started");
});

it("does not pass wrong shapes, short holds, few pictures or missing signs", async () => {
  const mixed = hold(5);
  mixed.frames.splice(0, 12, ...hold(4).frames.slice(0, 12));
  const bad = {
    ANGKA_1: hold(2),
    ANGKA_2: hold(2, { frames: 20 }),
    ANGKA_3: hold(3, { frames: 2, step: 1000 }),
    ANGKA_4: undefined,
    ANGKA_5: mixed,
    ANGKA_9: hold(1), // not asked for
  };
  const { status, body } = await send(await start(), signs(bad));
  expect(status).toBe(200);
  expect(body).toMatchObject({ passed: false, score: 0, failed: LABELS, reward: { xp_awarded: 0 } });
  expect(await asUser(db, LEARNER, "select 1 from public.course_certificates")).toEqual([]);
});

it("passes a correct set once, and repeats the stored result when it is sent again", async () => {
  const attempt = await start();
  const { status, body } = await send(attempt);
  expect(status).toBe(200);
  expect(body).toMatchObject({
    passed: true,
    score: 100,
    failed: [],
    reward: { xp_awarded: 100, newly_unlocked_achievements: [{ code: "course-finisher" }] },
  });
  expect(session.createAdmin).toHaveBeenCalledWith("https://test.supabase.co", "test-service-key", expect.anything());
  expect(await asUser(db, LEARNER, "select course_id from public.course_certificates")).toEqual([{ course_id: COURSE }]);

  expect(await send(attempt)).toEqual({ status: 200, body: { passed: true, score: 100, failed: [], reward: null } });
  expect(session.createAdmin).toHaveBeenCalledTimes(1);
  // One sign wrong is still 80%, the pass mark in the database.
  expect((await send(await start(), signs({ ANGKA_3: undefined }))).body).toMatchObject({ passed: true, score: 80, failed: ["ANGKA_3"] });
});
