import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { addUser, applyMigration, asUser, callAs, openDatabase, playQuiz, totalXp } from "./database";

const HALO = "44444444-4444-4444-8444-000000000001";
const OPEN = "cfe53f3e-798d-de0b-f33d-831d365289bf";
const LOCKED = "11768e76-5cef-0a7e-c5a4-571c29bc8246";
const COMING_SOON = "9d65bc56-4a24-2b88-249e-e285fa07a736";
const CARD = "c24be2bb-50e9-f9d7-da37-0ef7af9fb9cd";
const LOCKED_CARD = "13d07c70-289e-3dcb-5ac5-7f14c2b9af26";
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
    ["open a lesson for someone", `select public.open_lesson_internal($1, '${OPEN}')`],
    ["claim the daily challenge", "select public.complete_daily_challenge_secure($1::uuid::text)"],
    ["submit a whole quiz at once", "select public.submit_quiz_attempt_secure($1, '[]')"],
    ["look up a right answer", "select public.right_answer_internal($1)"],
    ["judge a practical assessment", "select public.record_assessment_result($1, 'me', '[]')"],
  ])("call the function to %s", async (_name, sql) => {
    for (const role of ["authenticated", "anon"]) {
      await expect(asUser(db, user, sql, [user], role)).rejects.toThrow(/permission denied/);
    }
    expect(await totalXp(db, user)).toBe(0);
  });

  it.each([
    ["XP", "insert into public.xp_transactions (user_id, source_type, source_id, amount, idempotency_key) values ($1, 'quiz_attempt', 'x', 50, 'k')"],
    ["lesson progress", `insert into public.lesson_progress (user_id, lesson_id, status) values ($1, '${OPEN}', 'completed')`],
    ["changed progress", "update public.lesson_progress set status = 'completed' where user_id = $1"],
    ["deleted progress", "delete from public.lesson_progress where user_id = $1"],
    ["an enrollment", `insert into public.course_enrollments (user_id, course_id, status) values ($1, '${COURSE}', 'completed')`],
    ["a changed enrollment", "update public.course_enrollments set status = 'completed' where user_id = $1"],
    ["a quiz score", "insert into public.quiz_attempts (user_id, score_percent, correct_count, total_questions) values ($1, 100, 1, 1)"],
    ["a changed quiz score", "update public.quiz_attempts set score_percent = 100 where user_id = $1"],
    ["a streak", "update public.user_streaks set current_streak = 99 where user_id = $1"],
    ["a card review", `insert into public.card_reviews (user_id, card_id, understood) values ($1, '${CARD}', true)`],
    ["an assessment attempt", "insert into public.assessment_attempts (user_id, assessment_id) select $1, id from public.practical_assessments"],
    ["an assessment result", "insert into public.assessment_results (attempt_id, passed, score, verifier, details) values ($1, true, 100, 'me', '[]')"],
    ["a certificate", "insert into public.course_certificates (user_id, course_id, attempt_id) values ($1, $1, $1)"],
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
    ["the order of options", "select sort_order from public.quiz_options"],
    ["the labels of options", "select label from public.quiz_options"],
    ["target words", "select target_word from public.quiz_questions"],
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

  it("read the leaderboard without signing in, or give themselves an endless name", async () => {
    const board = "select full_name from public.get_leaderboard()";
    await expect(asUser(db, "", board, [], "anon")).rejects.toThrow(/permission denied/);
    // This account signed up without a name: its email address must not become one.
    expect(await asUser(db, user, board)).toContainEqual({ full_name: "Pemelajar IsyaratIN" });
    expect(JSON.stringify(await asUser(db, user, board))).not.toContain(user);
    const rename = "update public.profiles set full_name = $2 where id = $1 returning id";
    await expect(asUser(db, user, rename, [user, "a".repeat(81)])).rejects.toThrow(/profiles_full_name_length/);
    expect(await asUser(db, user, rename, [user, "a".repeat(80)])).toHaveLength(1);
  });

  it("change lessons, quizzes or achievements", async () => {
    for (const change of [
      "lessons set xp_reward = 9999 returning id",
      "quiz_questions set sort_order = 9999 returning id",
      "achievements set xp_bonus = 9999 returning id",
      "xp_rules set amount = 9999 returning key",
      "practical_assessments set integration_status = 'ready' returning id",
    ]) {
      expect(await asUser(db, user, `update public.${change}`)).toEqual([]);
    }
  });

  const finishQuiz = () => playQuiz(db, user, { lesson: OPEN });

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
      `start_lesson_secure('${OPEN}')`,
      `complete_lesson_secure('${OPEN}')`,
      "start_quiz_secure()",
      `answer_quiz_secure('${OPEN}', '${OPEN}', '"x"')`,
      `review_card_secure('${CARD}', true)`,
      `start_assessment_secure('${COURSE}')`,
      "get_learning_stats_secure()",
      `finish_quiz_secure('${OPEN}')`,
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
      await callAs(db, user, "start_lesson_secure", [OPEN]);
      expect(await asUser(db, user, "select course_id, status, last_accessed_lesson_id from public.course_enrollments")).toEqual([
        { course_id: COURSE, status: "active", last_accessed_lesson_id: OPEN },
      ]);
      expect(await progress()).toMatchObject([{ lesson_id: OPEN, status: "in_progress" }]);

      await db.query("update public.lesson_progress set status = 'completed', updated_at = '2020-01-01' where user_id = $1", [user]);
      await callAs(db, user, "start_lesson_secure", [OPEN]);
      const [row] = (await progress()) as { status: string; updated_at: Date }[];
      expect(row.status).toBe("completed");
      expect(row.updated_at.getFullYear()).toBeGreaterThan(2020);
    });

    it("complete: only after the exercise, paid once, with the time clamped", async () => {
      const complete = (seconds: number | null) =>
        callAs<{ xp_awarded: number; already_completed: boolean }>(db, user, "complete_lesson_secure", [OPEN, seconds]);
      await expect(complete(60)).rejects.toThrow(/latihannya/);
      await callAs(db, user, "start_quiz_secure", [OPEN]);
      await expect(complete(60)).rejects.toThrow(/latihannya/);
      expect(await progress()).toEqual([]);

      await finishQuiz();
      expect(await complete(999_999)).toMatchObject({ xp_awarded: 20, already_completed: false });
      const once = await totalXp(db, user);
      expect(await complete(-50)).toMatchObject({ xp_awarded: 0, already_completed: true });
      await complete(null);
      expect(await totalXp(db, user)).toBe(once);
      expect(await progress()).toMatchObject([{ status: "completed", time_spent_seconds: 3600 }]);
    });

    it.each(["start_lesson_secure", "complete_lesson_secure"])("%s refuses locked and unpublished lessons", async (name) => {
      await expect(callAs(db, user, name, [LOCKED])).rejects.toThrow(/Selesaikan “Apa itu BISINDO\?” dulu/);
      await expect(callAs(db, user, name, [COMING_SOON])).rejects.toThrow(/belum tersedia/);
      await expect(callAs(db, user, name, [NOBODY])).rejects.toThrow(/tidak ditemukan/);
      for (const table of ["lessons", "modules", "courses"]) {
        await db.exec(`update public.${table} set is_published = false`);
        await expect(callAs(db, user, name, [OPEN])).rejects.toThrow(/tidak ditemukan/);
        await db.exec(`update public.${table} set is_published = true`);
      }
    });

    it("the lock opens when the lessons before are done, and stays open for a finished lesson", async () => {
      const finish = (id: string) =>
        db.query("insert into public.lesson_progress (user_id, lesson_id, status) values ($1, $2, 'completed')", [user, id]);
      await finish(HALO);
      await callAs(db, user, "start_lesson_secure", [HALO]);
      await expect(callAs(db, user, "start_lesson_secure", [LOCKED])).rejects.toThrow(/dulu/);
      await finish(OPEN);
      await callAs(db, user, "start_lesson_secure", [LOCKED]);
    });

    it("quizzes and cards of locked lessons are locked too", async () => {
      await expect(callAs(db, user, "start_quiz_secure", [LOCKED])).rejects.toThrow(/dulu/);
      await expect(callAs(db, user, "review_card_secure", [LOCKED_CARD, true])).rejects.toThrow(/terkunci/);
      await callAs(db, user, "review_card_secure", [CARD, false]);
      await callAs(db, user, "review_card_secure", [CARD, true]);
      expect(await asUser(db, user, "select understood from public.card_reviews")).toEqual([{ understood: true }]);
      expect(await totalXp(db, user)).toBe(0);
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

it("010 closes a leaderboard that was open to everyone, and can run again without changing names", async () => {
  const db = await openDatabase("010");
  const user = "aaaaaaaa-0000-4000-8000-000000000010";
  await addUser(db, user);
  const board = "select full_name from public.get_leaderboard()";
  expect(await asUser(db, "", board, [], "anon")).toEqual([{ full_name: user }]);
  await db.query("update public.profiles set full_name = repeat('a', 200)");
  for (let i = 0; i < 2; i++) await applyMigration(db, "010");
  await expect(asUser(db, "", board, [], "anon")).rejects.toThrow(/permission denied/);
  expect(await asUser(db, user, board)).toEqual([{ full_name: "a".repeat(200) }]);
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
