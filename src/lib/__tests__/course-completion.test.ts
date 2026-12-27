import { afterAll, beforeAll, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { addUser, asUser, callAs, openDatabase, playQuiz, totalXp } from "./database";

const COURSE = "22222222-2222-4222-8222-000000000001";
const USER = "eeeeeeee-0000-4000-8000-000000000001";
let db: PGlite;

beforeAll(async () => {
  db = await openDatabase();
  await addUser(db, USER);
}, 30_000);
afterAll(() => db.close());

const start = () => callAs<string>(db, USER, "start_assessment_secure", [COURSE]);
/** As the server would, with the service role. */
const record = async (attempt: string, verified: (label: string) => boolean | undefined) => {
  const { rows } = await db.query<{ tasks: { label: string }[] }>(
    "select tasks from public.practical_assessments where course_id = $1",
    [COURSE]
  );
  const details = rows[0].tasks.map(({ label }) => ({ label, verified: verified(label), hands_seen: 2 }));
  const sql = "select public.record_assessment_result($1, 'test-verifier', $2) as r";
  return (await asUser<{ r: Record<string, unknown> }>(db, USER, sql, [attempt, JSON.stringify(details)], "service_role"))[0].r;
};
const enrollment = async () =>
  (await asUser<{ status: string }>(db, USER, "select status from public.course_enrollments where course_id = $1", [COURSE]))[0].status;

it("a course is completed by lessons, passed quizzes and a verified practical assessment, in that order", async () => {
  await expect(start()).rejects.toThrow(/Syarat/);
  await expect(playQuiz(db, USER, { course: COURSE })).rejects.toThrow(/semua pelajaran/);

  const { rows: lessons } = await db.query<{ id: string }>(
    `select l.id from public.lessons l join public.modules m on m.id = l.module_id
     where m.course_id = $1 and not l.is_coming_soon order by m.sort_order, l.sort_order`,
    [COURSE]
  );
  expect(lessons).toHaveLength(10);
  for (const [i, { id }] of lessons.entries()) {
    // The first exercise fails, which finishes the lesson but not the requirement.
    await playQuiz(db, USER, { lesson: id, right: i === 0 ? 0 : Infinity });
    await callAs(db, USER, "complete_lesson_secure", [id, 60]);
  }
  expect(await enrollment()).toBe("active");

  await playQuiz(db, USER, { course: COURSE, right: 1 });
  await playQuiz(db, USER, { lesson: lessons[0].id });
  await expect(start()).rejects.toThrow(/Syarat/);
  await playQuiz(db, USER, { course: COURSE });

  // Everything but the camera: the course stays open.
  await expect(start()).rejects.toThrow(/Penilaian kamera belum tersedia/);
  expect(await enrollment()).toBe("active");
  await expect(db.exec("update public.course_enrollments set status = 'completed'")).rejects.toThrow(/ujian praktik/);

  await db.exec("update public.practical_assessments set integration_status = 'ready'");
  const abandoned = await start();
  const failed = await start();
  await expect(record(abandoned, () => true)).rejects.toThrow(/tidak bisa dinilai/);
  await expect(record(failed, () => undefined)).rejects.toThrow(/tidak lengkap/); // hands seen, nothing verified
  expect(await record(failed, (label) => label !== "HALO")).toMatchObject({ passed: false, score: 75, xp_awarded: 0 });
  await expect(record(failed, () => true)).rejects.toThrow(/tidak bisa dinilai/);
  expect(await enrollment()).toBe("active");

  const before = await totalXp(db, USER);
  const result = await record(await start(), () => true);
  expect(result).toMatchObject({ passed: true, score: 100, xp_awarded: 100, newly_unlocked_achievements: [{ code: "course-finisher" }] });
  expect(await totalXp(db, USER)).toBe(before + 200); // the assessment and the achievement
  expect(await enrollment()).toBe("completed");
  expect(await asUser(db, USER, "select course_id from public.course_certificates")).toEqual([{ course_id: COURSE }]);

  expect(await record(await start(), () => true)).toMatchObject({ passed: true, xp_awarded: 0 });
  const { rows } = await db.query<{ code: string }>(
    "select a.code from public.user_achievements u join public.achievements a on a.id = u.achievement_id where user_id = $1 order by 1",
    [USER]
  );
  expect(rows.map((r) => r.code)).toEqual(["course-finisher", "first-lesson", "lessons-10", "perfect-quiz", "quiz-master", "vocab-explorer"]);
}, 30_000);
