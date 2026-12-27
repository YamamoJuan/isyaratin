import fs from "fs";
import path from "path";
import { expect, it } from "vitest";
import { isSchemaError } from "@/lib/lms/repository";
import { addUser, asUser, callAs, MIGRATIONS, openDatabase, playQuiz, totalXp } from "./database";

const USER = "aaaaaaaa-0000-4000-8000-777777777777";
const FIRST_COURSE = "22222222-2222-4222-8222-000000000001";
const HALO = "44444444-4444-4444-8444-000000000001";

/** SUPABASE_SETUP.md, section 3: 005 to 009 as one transaction. */
const upgrade = () => {
  const sql = fs
    .readdirSync(MIGRATIONS)
    .filter((file) => file >= "005" && file < "010")
    .sort()
    .map((file) => fs.readFileSync(path.join(MIGRATIONS, file), "utf8"))
    .join("\n");
  return `begin;\n${sql}\ncommit;`;
};

it("a used database at 004 goes to 009 in one run, twice if needed, and learners lose nothing", async () => {
  const db = await openDatabase("005");
  await addUser(db, USER);
  const { rows: lessons } = await db.query<{ id: string }>("select id from public.lessons order by id");
  for (const { id } of lessons) await callAs(db, USER, "complete_lesson_secure", [id]);
  const answers = JSON.stringify([
    { question_id: "66666666-6666-4666-8666-000000000001", option_id: "77777777-7777-4777-8777-000000000001" },
  ]);
  for (const lesson of [HALO, null]) await callAs(db, USER, "submit_quiz_attempt_secure", [lesson, answers]);
  await callAs(db, USER, "complete_daily_challenge_secure");

  const saved = async () => ({
    xp: await totalXp(db, USER),
    rows: (
      await db.query(`select
        (select jsonb_agg(to_jsonb(p) order by p.lesson_id) from public.lesson_progress p) as lessons,
        (select jsonb_agg(jsonb_build_array(course_id, status, completed_at) order by course_id) from public.course_enrollments) as courses,
        (select jsonb_agg(jsonb_build_array(id, lesson_id, score_percent, xp_awarded) order by id) from public.quiz_attempts) as quizzes,
        (select count(*)::int from public.quiz_answers) as answers,
        (select jsonb_agg(achievement_id order by achievement_id) from public.user_achievements) as achievements,
        (select jsonb_agg(jsonb_build_array(current_streak, longest_streak, last_activity_date)) from public.user_streaks) as streaks`)
    ).rows,
  });
  const before = await saved();
  expect(JSON.stringify(before.rows)).toContain(`["${FIRST_COURSE}", "completed"`.replace(", ", ","));

  await db.exec(upgrade());
  expect(await saved()).toEqual(before);
  await db.exec(upgrade());
  expect(await saved()).toEqual(before);

  // The new version works for this learner: statistics, a new lesson, and one finished before it came.
  expect(await callAs(db, USER, "get_learning_stats_secure")).toMatchObject({ xp: before.xp, challenge_done: true, certificates: [] });
  const [{ id: added }] = await asUser<{ id: string }>(db, USER, "select id from public.lessons where slug = 'apa-itu-bisindo'");
  for (const lesson of [added, HALO]) {
    await callAs(db, USER, "start_lesson_secure", [lesson]);
    await playQuiz(db, USER, { lesson });
    await callAs(db, USER, "complete_lesson_secure", [lesson, 60]);
  }
  expect(await totalXp(db, USER)).toBeGreaterThan(before.xp);
  // The check the setup guide tells people to run.
  const [check] = fs.readFileSync("SUPABASE_SETUP.md", "utf8").match(/select to_regclass[^;]+;/)!;
  expect((await db.query(check)).rows).toEqual([{ migration_008: true, migration_009: true, migration_005: true }]);
  await expect(asUser(db, USER, "select is_correct from public.quiz_options")).rejects.toThrow(/permission denied/);
  await expect(
    asUser(db, USER, "select public.award_xp_internal($1, 'lesson_complete', 'x', 9999, 'k')", [USER])
  ).rejects.toThrow(/permission denied/);
  await db.close();
}, 60_000);

it("tells an outdated database from a lost connection", () => {
  expect(isSchemaError(Object.assign(new Error("no relationship"), { code: "PGRST200" }))).toBe(true);
  expect(isSchemaError(Object.assign(new Error("no column"), { code: "42703" }))).toBe(true);
  for (const other of [new Error("Failed to fetch"), Object.assign(new Error("jwt"), { code: "PGRST301" }), null]) {
    expect(isSchemaError(other)).toBe(false);
  }
});
