import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { addUser, applyMigration, asUser, callAs, openDatabase, totalXp } from "./database";

const HALO = "44444444-4444-4444-8444-000000000001";
const LOCKED = "44444444-4444-4444-8444-000000000003";
const COURSE = "22222222-2222-4222-8222-000000000001";
const NOBODY = "00000000-0000-4000-8000-000000000000";
const RIGHT = {
  question_id: "66666666-6666-4666-8666-000000000001",
  option_id: "77777777-7777-4777-8777-000000000001",
};

describe("what a signed-in learner cannot do", () => {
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

  it.each([
    ["award XP", "select public.award_xp_internal($1, 'lesson_complete', 'x', 9999, 'k')"],
    ["extend the streak", "select public.update_user_streak_internal($1)"],
    ["evaluate achievements", "select public.evaluate_achievements_internal($1)"],
    ["open a lesson for someone", `select public.open_lesson_internal($1, '${HALO}')`],
    ["claim the daily challenge", "select public.complete_daily_challenge_secure($1::uuid::text)"],
    ["submit a whole quiz at once", "select public.submit_quiz_attempt_secure($1, '[]')"],
  ])("call the function to %s", async (_name, sql) => {
    for (const role of ["authenticated", "anon"]) {
      await expect(asUser(db, user, sql, [user], role)).rejects.toThrow(/permission denied/);
    }
    expect(await totalXp(db, user)).toBe(0);
  });

  it.each([
    ["XP", "insert into public.xp_transactions (user_id, source_type, source_id, amount, idempotency_key) values ($1, 'quiz_attempt', 'x', 50, 'k')"],
    ["lesson progress", `insert into public.lesson_progress (user_id, lesson_id, status) values ($1, '${HALO}', 'completed')`],
    ["changed progress", "update public.lesson_progress set status = 'completed' where user_id = $1"],
    ["deleted progress", "delete from public.lesson_progress where user_id = $1"],
    ["an enrollment", `insert into public.course_enrollments (user_id, course_id, status) values ($1, '${COURSE}', 'completed')`],
    ["a changed enrollment", "update public.course_enrollments set status = 'completed' where user_id = $1"],
    ["a quiz score", "insert into public.quiz_attempts (user_id, score_percent, correct_count, total_questions) values ($1, 100, 1, 1)"],
    ["a changed quiz score", "update public.quiz_attempts set score_percent = 100 where user_id = $1"],
    ["a streak", "update public.user_streaks set current_streak = 99 where user_id = $1"],
    ["an achievement", "insert into public.user_achievements (user_id, achievement_id) select $1, id from public.achievements"],
  ])("write %s", async (_name, sql) => {
    await expect(asUser(db, user, sql, [user])).rejects.toThrow(/permission denied/);
  });

  it("empty a progress table, which row level security would not stop", async () => {
    await expect(asUser(db, user, "truncate public.lesson_progress")).rejects.toThrow(/permission denied/);
  });

  it.each([
    ["is_correct", "select is_correct from public.quiz_options"],
    ["all option columns", "select * from public.quiz_options"],
    ["options filtered by is_correct", "select id from public.quiz_options where is_correct"],
    ["explanation", "select explanation from public.quiz_questions"],
  ])("read the answer key through %s", async (_name, sql) => {
    for (const role of ["authenticated", "anon"]) {
      await expect(asUser(db, user, sql, [], role)).rejects.toThrow(/permission denied/);
    }
  });

  it("become admin, while other profile edits and the SQL editor keep working", async () => {
    const promote = "update public.profiles set role = 'admin' where id = $1 returning role";
    await expect(asUser(db, user, promote, [user])).rejects.toThrow(/tidak diizinkan/);
    expect(await asUser(db, user, "update public.profiles set bio = 'Halo' where id = $1 returning bio", [user])).toEqual([
      { bio: "Halo" },
    ]);
    expect((await db.query(promote, [user])).rows).toEqual([{ role: "admin" }]);
  });

  it("change lessons, quizzes or achievements", async () => {
    for (const table of ["lessons", "quiz_questions", "achievements"]) {
      const column = table === "achievements" ? "xp_bonus" : "xp_reward";
      expect(await asUser(db, user, `update public.${table} set ${column} = 9999 returning id`)).toEqual([]);
    }
  });

  const finishQuiz = async () => {
    const quiz = await callAs<{ attempt_id: string }>(db, user, "start_quiz_secure", [HALO]);
    await callAs(db, user, "answer_quiz_secure", [quiz.attempt_id, RIGHT.question_id, RIGHT.option_id]);
    return callAs<{ current_streak: number }>(db, user, "finish_quiz_secure", [quiz.attempt_id]);
  };

  it("build a streak in one day with made-up time zones", async () => {
    // 'X-72' is a valid zone to Postgres, three days ahead.
    for (const zone of ["Asia/Jakarta", "X-24", "X-48", "X-72"]) {
      await asUser(db, user, "update public.profiles set timezone = $2 where id = $1", [user, zone]);
      expect((await finishQuiz()).current_streak).toBe(1);
    }
  });

  it.each([
    [1, 5],
    [0, 4],
    [-1, 4],
    [2, 1],
    [-3, 1],
  ])("last active %i days ago with a streak of 4 gives %i", async (daysAgo, streak) => {
    await db.query(
      `update public.user_streaks set current_streak = 4, longest_streak = 4,
       last_activity_date = (now() at time zone 'Asia/Jakarta')::date - $2::integer where user_id = $1`,
      [user, daysAgo]
    );
    expect((await finishQuiz()).current_streak).toBe(streak);
  });

  it("use the functions without signing in", async () => {
    for (const call of [
      `start_lesson_secure('${HALO}')`,
      `complete_lesson_secure('${HALO}')`,
      "start_quiz_secure()",
      `answer_quiz_secure('${HALO}', '${HALO}', '${HALO}')`,
      `finish_quiz_secure('${HALO}')`,
    ]) {
      await expect(asUser(db, user, `select public.${call}`, [], "anon")).rejects.toThrow(/permission denied/);
      const signedOut = db.transaction(async (tx) => {
        await tx.exec("set local role authenticated");
        await tx.query(`select public.${call}`);
      });
      await expect(signedOut).rejects.toThrow(/Autentikasi/);
    }
  });

  describe("lessons", () => {
    const progress = async () => (await db.query("select * from public.lesson_progress where user_id = $1", [user])).rows;

    it("start: enrolls, remembers the lesson, and never undoes a completed one", async () => {
      await callAs(db, user, "start_lesson_secure", [HALO]);
      expect(await asUser(db, user, "select course_id, status, last_accessed_lesson_id from public.course_enrollments")).toEqual([
        { course_id: COURSE, status: "active", last_accessed_lesson_id: HALO },
      ]);
      expect(await progress()).toMatchObject([{ lesson_id: HALO, status: "in_progress" }]);

      await db.query("update public.lesson_progress set status = 'completed', updated_at = '2020-01-01' where user_id = $1", [user]);
      await callAs(db, user, "start_lesson_secure", [HALO]);
      const [row] = (await progress()) as { status: string; updated_at: Date }[];
      expect(row.status).toBe("completed");
      expect(row.updated_at.getFullYear()).toBeGreaterThan(2020);
    });

    it("complete: only after the exercise, paid once, with the time clamped", async () => {
      const complete = (seconds: number | null) =>
        callAs<{ xp_awarded: number; already_completed: boolean }>(db, user, "complete_lesson_secure", [HALO, seconds]);
      await expect(complete(60)).rejects.toThrow(/latihannya/);
      await callAs(db, user, "start_quiz_secure", [HALO]);
      await expect(complete(60)).rejects.toThrow(/latihannya/);
      expect(await progress()).toEqual([]);

      await finishQuiz();
      expect(await complete(999_999)).toMatchObject({ xp_awarded: 40, already_completed: false });
      const once = await totalXp(db, user);
      expect(await complete(-50)).toMatchObject({ xp_awarded: 0, already_completed: true });
      await complete(null);
      expect(await totalXp(db, user)).toBe(once);
      expect(await progress()).toMatchObject([{ status: "completed", time_spent_seconds: 3600 }]);
    });

    it.each(["start_lesson_secure", "complete_lesson_secure"])("%s refuses locked and unpublished lessons", async (name) => {
      await expect(callAs(db, user, name, [LOCKED])).rejects.toThrow(/modul sebelumnya/);
      await expect(callAs(db, user, name, [NOBODY])).rejects.toThrow(/tidak ditemukan/);
      for (const table of ["lessons", "modules", "courses"]) {
        await db.exec(`update public.${table} set is_published = false`);
        await expect(callAs(db, user, name, [HALO])).rejects.toThrow(/tidak ditemukan/);
        await db.exec(`update public.${table} set is_published = true`);
      }
    });

    it("the lock opens when the previous module is done", async () => {
      await db.query(
        `insert into public.lesson_progress (user_id, lesson_id, status)
         select $1, id, 'completed' from public.lessons where module_id = '33333333-3333-4333-8333-000000000001'`,
        [user]
      );
      await callAs(db, user, "start_lesson_secure", [LOCKED]);
    });
  });
});

it("the loopholes were real: without migration 005 both pay out", async () => {
  const db = await openDatabase("005");
  const user = "aaaaaaaa-0000-4000-8000-999999999999";
  await addUser(db, user);
  await asUser(db, user, "select public.award_xp_internal($1, 'lesson_complete', 'x', 9999, 'k')", [user]);
  await callAs(db, user, "submit_quiz_attempt_secure", [null, JSON.stringify(Array(100).fill(RIGHT))]);
  expect(await totalXp(db, user)).toBeGreaterThanOrEqual(9999 + 2500);
  await db.close();
}, 30_000);

it("005 and 006 can run again and keep what learners did before", async () => {
  const db = await openDatabase("006");
  const user = "aaaaaaaa-0000-4000-8000-999999999998";
  await addUser(db, user);
  await callAs(db, user, "submit_quiz_attempt_secure", [HALO, JSON.stringify([RIGHT])]);
  await callAs(db, user, "complete_lesson_secure", [HALO]);
  const before = await totalXp(db, user);
  for (const name of ["006", "005", "006"]) await applyMigration(db, name);

  expect(await totalXp(db, user)).toBe(before);
  expect(await asUser(db, user, "select status, score_percent from public.quiz_attempts")).toEqual([
    { status: "finished", score_percent: 100 },
  ]);
  expect(await asUser(db, user, "select status from public.lesson_progress")).toEqual([{ status: "completed" }]);
  await expect(asUser(db, user, "select is_correct from public.quiz_options")).rejects.toThrow(/permission denied/);
  await expect(callAs(db, user, "submit_quiz_attempt_secure", [null, "[]"])).rejects.toThrow(/permission denied/);
  await db.close();
}, 30_000);
