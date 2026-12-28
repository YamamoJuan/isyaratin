import { afterAll, beforeAll, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { HAND_POSES } from "@/lib/data/handPoses";
import type { LmsCourse } from "@/types/lms";
import { addUser, applyMigration, asUser, openDatabase } from "./database";

type Row = Record<string, unknown> & { id: string };
interface BankQuestion extends Row {
  lesson_id: string | null;
  kind: string;
  prompt: string;
  explanation: string;
  pose_id: string | null;
  options: { id: string; label: string; pose_id: string | null; description: string; is_correct: boolean }[];
}

const LEARNER = "dddddddd-0000-4000-8000-000000000001";
let db: PGlite;
let courses: LmsCourse[];
let bank: BankQuestion[];

/** The same nesting and order as fetchCourses(), read with a learner's rights. */
async function readCourses(): Promise<LmsCourse[]> {
  const read = async (table: string, columns = "*") => {
    const rows = await asUser<Row>(db, LEARNER, `select ${columns} from public.${table} order by sort_order, id`);
    return rows.map(({ created_at: _created, updated_at: _updated, ...row }) => row as Row);
  };
  const [paths, courseRows, modules, lessons, contents, cards, questions, assessments] = [
    await read("learning_paths"),
    await read("courses"),
    await read("modules"),
    await read("lessons"),
    await read("lesson_contents"),
    await read("learning_cards"),
    await read("quiz_questions", "id, lesson_id"),
    await asUser<Row>(db, LEARNER, "select course_id, title, instructions, tasks, pass_score, integration_status from public.practical_assessments"),
  ];
  const of = (rows: Row[], key: string, parent: Row) => rows.filter((row) => row[key] === parent.id);
  return paths.flatMap((path) =>
    of(courseRows, "learning_path_id", path).map((course) => ({
      ...course,
      category: path.title,
      assessment: of(assessments, "course_id", course)[0] ?? null,
      modules: of(modules, "course_id", course).map((mod) => ({
        ...mod,
        lessons: of(lessons, "module_id", mod).map((lesson) => ({
          ...lesson,
          contents: of(contents, "lesson_id", lesson),
          cards: of(cards, "lesson_id", lesson),
          quiz_questions: of(questions, "lesson_id", lesson).map(({ id }) => ({ id })),
        })),
      })),
    }))
  ) as unknown as LmsCourse[];
}

beforeAll(async () => {
  db = await openDatabase();
  await addUser(db, LEARNER);
  courses = await readCourses();
  const { rows } = await db.query<BankQuestion>(`
    select q.id, q.lesson_id, q.kind, q.prompt, q.explanation, q.pose_id, q.video_url, (
      select json_agg(
        json_build_object('id', o.id, 'label', o.label, 'pose_id', o.pose_id, 'video_url', o.video_url,
          'description', o.sublabel, 'is_correct', o.is_correct)
        order by o.sort_order, o.id
      ) from public.quiz_options o where o.question_id = q.id
    ) as options
    from public.quiz_questions q where q.is_published order by q.sort_order, q.id`);
  bank = rows;
}, 30_000);
afterAll(() => db.close());

// Demo mode runs on these files. After changing the SQL: npx vitest run -u
it("the files for demo mode match the migrations", async () => {
  const text = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
  await expect(text(courses)).toMatchFileSnapshot("../data/curriculum.json");
  await expect(text(bank)).toMatchFileSnapshot("../server/quiz-bank.json");
});

const words = (text: string) => text.trim().split(/\s+/).length;

const lessons = () => courses.flatMap((c) => c.modules.flatMap((m) => m.lessons));

it("every open lesson has short steps, cards and questions, and announced ones have nothing", () => {
  expect(lessons().filter((l) => !l.is_coming_soon)).toHaveLength(11);
  for (const lesson of lessons()) {
    expect(lesson.is_illustrative_placeholder).toBe(true);
    if (lesson.is_coming_soon) {
      expect([lesson.contents, lesson.cards, lesson.quiz_questions]).toEqual([[], [], []]);
      continue;
    }
    expect(lesson.contents.map((c) => c.sort_order)).toEqual(lesson.contents.map((_, i) => i + 1));
    expect(lesson.contents.length).toBeGreaterThanOrEqual(2);
    expect(lesson.cards.length).toBeGreaterThan(0);
    expect(lesson.quiz_questions.length).toBeGreaterThan(1);
    for (const { content_type, title, payload } of lesson.contents) {
      expect(words(title)).toBeLessThanOrEqual(5);
      if (payload.body) expect(words(String(payload.body))).toBeLessThanOrEqual(25);
      if (content_type === "gesture_3d") expect(HAND_POSES).toHaveProperty(String(payload.poseId));
      if (payload.source) expect(payload.source).toMatchObject({ label: expect.any(String), url: expect.stringMatching(/^https:/) });
    }
    for (const { pose_id } of lesson.cards) if (pose_id) expect(HAND_POSES).toHaveProperty(pose_id);
  }
  for (const course of courses) expect(words(course.description)).toBeLessThanOrEqual(15);
});

it("every question can be answered, and shows only existing hands", () => {
  expect(new Set(bank.map((q) => q.kind)).size).toBe(6);
  for (const q of bank) {
    const right = q.options.filter((o) => o.is_correct).length;
    const labels = new Set(q.options.map((o) => o.label));
    expect(labels.size).toBe(q.options.length);
    if (q.kind === "sign_choice" || q.kind === "meaning_choice") expect([right, q.options.length]).toEqual([1, 4]);
    if (q.kind === "true_false") expect([right, q.options.length]).toEqual([1, 2]);
    if (q.kind === "fill_blank") expect(right).toBe(q.options.length);
    if (q.kind === "matching" || q.kind === "ordering") expect(q.options.length).toBeGreaterThanOrEqual(3);
    for (const pose of [q.pose_id, ...q.options.map((o) => o.pose_id)]) if (pose) expect(HAND_POSES).toHaveProperty(pose);
  }
});

it("008 and 009 can run again, also after an admin deleted something", async () => {
  await db.exec("delete from public.learning_cards where term = 'SIBI'");
  await applyMigration(db, "008");
  await applyMigration(db, "009");
  expect((await db.query("select 1 from public.learning_cards where term = 'SIBI'")).rows).toEqual([]);
});

it("the numbers lesson shows the team's videos, and 011 can run again without bringing deleted questions back", async () => {
  const numbers = lessons().find((l) => l.slug === "angka-dasar")!;
  const urls = [1, 2, 3, 4, 5].map((n) => `/videos/angka_${n}.mp4`);
  expect(numbers.cards.map((c) => c.video_url)).toEqual(urls);
  expect(numbers.contents.filter((c) => c.content_type === "video_embed").map((c) => c.payload.url)).toEqual(urls);
  expect(bank.filter((q) => q.video_url).map((q) => q.video_url).sort()).toEqual(urls);
  expect(JSON.stringify([courses, bank])).not.toContain("jari, telunjuk, dan jari tengah terbuka");

  const count = async () => (await db.query("select id from public.quiz_questions")).rows.length;
  await db.exec("delete from public.quiz_questions where id = md5('video5:q3')::uuid");
  const before = await count();
  await applyMigration(db, "011");
  expect(await count()).toBe(before);
});

it("007 can run again, and keeps what an admin edited or deleted", async () => {
  const edited = await openDatabase("007");
  await edited.exec(`
    update public.lessons set title = 'Judul admin' where slug = 'sapaan-halo';
    update public.courses set description = 'Isi admin' where slug = 'dasar-dasar-bisindo';
    update public.quiz_questions set prompt = 'Soal admin' where sort_order = 1;
    update public.quiz_options set sublabel = 'Pilihan admin' where id = '77777777-7777-4777-8777-000000000001';
  `);
  await applyMigration(edited, "007");
  await edited.exec(`
    delete from public.lesson_contents where id = '55555555-5555-4555-8555-000000000101';
    delete from public.quiz_options where id = '77777777-7777-4777-8777-000000000017';
  `);
  await applyMigration(edited, "007");
  // Later migrations accept such a database too.
  await applyMigration(edited, "008");
  const { rows } = await edited.query(`
    select (select title from public.lessons where slug = 'sapaan-halo') as lesson,
           (select title from public.lessons where slug = 'terima-kasih') as other_lesson,
           (select description from public.courses where slug = 'dasar-dasar-bisindo') as course,
           (select prompt from public.quiz_questions where sort_order = 1) as prompt,
           (select sublabel from public.quiz_options where id = '77777777-7777-4777-8777-000000000001') as option,
           (select count(*)::int from public.lesson_contents) as steps,
           (select count(*)::int from public.quiz_options) as options`);
  expect(rows).toEqual([
    {
      lesson: "Judul admin",
      other_lesson: "Terima kasih",
      course: "Isi admin",
      prompt: "Soal admin",
      option: "Pilihan admin",
      steps: 4 + 17 - 1,
      options: 40 - 1,
    },
  ]);
  await edited.close();
}, 30_000);
