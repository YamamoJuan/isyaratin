import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { addUser, asUser, openDatabase, totalXp } from "./database";

const LESSON = "44444444-4444-4444-8444-000000000001";
const OTHER_LESSON = "44444444-4444-4444-8444-000000000002";
const QUESTION = "66666666-6666-4666-8666-000000000001";
const RIGHT = { question_id: QUESTION, option_id: "77777777-7777-4777-8777-000000000001" };
const WRONG = { question_id: QUESTION, option_id: "77777777-7777-4777-8777-000000000002" };
const OTHER_RIGHT = {
  question_id: "66666666-6666-4666-8666-000000000002",
  option_id: "77777777-7777-4777-8777-000000000006",
};

interface QuizResult {
  xp_awarded: number;
  correct_count: number;
  score_percent: number;
}

describe("XP rules in the real migrations", () => {
  let db: PGlite;
  let user: string;
  let count = 0;

  beforeAll(async () => {
    db = await openDatabase();
  }, 30_000);
  afterAll(() => db.close());
  beforeEach(async () => {
    user = `aaaaaaaa-0000-4000-8000-${String(++count).padStart(12, "0")}`;
    await addUser(db, user);
  });

  const submit = async (answers: object[], lesson: string | null = null) => {
    const sql = "select public.submit_quiz_attempt_secure($1, $2) as r";
    const [row] = await asUser<{ r: QuizResult }>(db, user, sql, [lesson, JSON.stringify(answers)]);
    return row.r;
  };
  const quizXp = async () => {
    const { rows } = await db.query<{ xp: number }>(
      "select coalesce(sum(amount), 0)::int as xp from public.xp_transactions where user_id = $1 and source_type = 'quiz_attempt'",
      [user]
    );
    return rows[0].xp;
  };

  it.each([
    ["award_xp_internal", "select public.award_xp_internal($1, 'lesson_complete', 'x', 9999, 'k')"],
    ["update_user_streak_internal", "select public.update_user_streak_internal($1)"],
    ["evaluate_achievements_internal", "select public.evaluate_achievements_internal($1)"],
  ])("refuses a direct call to %s", async (_name, sql) => {
    for (const role of ["authenticated", "anon"]) {
      await expect(asUser(db, user, sql, [user], role)).rejects.toThrow(/permission denied/);
    }
    expect(await totalXp(db, user)).toBe(0);
  });

  it("refuses writing to the XP ledger", async () => {
    const sql = `insert into public.xp_transactions (user_id, source_type, source_id, amount, idempotency_key)
                 values ($1, 'quiz_attempt', 'x', 50, 'k')`;
    await expect(asUser(db, user, sql, [user])).rejects.toThrow(/row-level security/);
  });

  it("refuses the same question twice in one submission", async () => {
    await expect(submit(Array(100).fill(RIGHT))).rejects.toThrow(/satu kali/);
    await expect(submit([RIGHT, WRONG])).rejects.toThrow(/satu kali/);
    expect(await totalXp(db, user)).toBe(0);
  });

  it("pays a question once per day, also through another lesson id", async () => {
    expect((await submit([RIGHT])).xp_awarded).toBe(25);
    expect((await submit([RIGHT])).xp_awarded).toBe(0);
    expect((await submit([RIGHT], LESSON)).xp_awarded).toBe(0);
    await expect(submit([RIGHT], OTHER_LESSON)).rejects.toThrow(/tidak ditemukan/);
    expect(await quizXp()).toBe(25);
  });

  it("still grades a normal quiz and pays for each correct answer", async () => {
    expect(await submit([WRONG, OTHER_RIGHT])).toMatchObject({ xp_awarded: 25, correct_count: 1, score_percent: 50 });
    expect(await submit([RIGHT, OTHER_RIGHT])).toMatchObject({ xp_awarded: 25, correct_count: 2, score_percent: 100 });
    expect(await quizXp()).toBe(50);
  });

  it("still pays lessons and the daily challenge once", async () => {
    const lesson = () => asUser(db, user, "select public.complete_lesson_secure($1)", [LESSON]);
    const daily = () => asUser(db, user, "select public.complete_daily_challenge_secure('Halo')");
    await lesson();
    await daily();
    const once = await totalXp(db, user);
    expect(once).toBeGreaterThanOrEqual(40 + 35);
    await lesson();
    await daily();
    expect(await totalXp(db, user)).toBe(once);
  });

  it("refuses learners making themselves admin, but keeps other profile edits and the SQL editor working", async () => {
    const promote = "update public.profiles set role = 'admin' where id = $1 returning role";
    await expect(asUser(db, user, promote, [user])).rejects.toThrow(/tidak diizinkan/);
    expect(await asUser(db, user, "update public.profiles set bio = 'Halo' where id = $1 returning bio", [user])).toEqual([
      { bio: "Halo" },
    ]);
    expect((await db.query(promote, [user])).rows).toEqual([{ role: "admin" }]);
  });

  it("can be applied again without errors", async () => {
    const { readFileSync } = await import("fs");
    await db.exec(readFileSync("supabase/migrations/005_close_xp_loopholes.sql", "utf8"));
  });
});

it("the loopholes were real: without migration 005 both pay out", async () => {
  const db = await openDatabase("005");
  const user = "aaaaaaaa-0000-4000-8000-999999999999";
  await addUser(db, user);
  await asUser(db, user, "select public.award_xp_internal($1, 'lesson_complete', 'x', 9999, 'k')", [user]);
  await asUser(db, user, "select public.submit_quiz_attempt_secure(null, $1)", [JSON.stringify(Array(100).fill(RIGHT))]);
  expect(await totalXp(db, user)).toBeGreaterThanOrEqual(9999 + 2500);
  await db.close();
}, 30_000);
