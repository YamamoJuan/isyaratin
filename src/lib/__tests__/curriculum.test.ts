import { afterAll, beforeAll, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { HAND_POSES } from "@/lib/data/handPoses";
import type { LmsCourse } from "@/types/lms";
import { addUser, applyMigration, asUser, openDatabase } from "./database";

type Row = Record<string, unknown> & { id: string };
interface BankQuestion extends Row {
  lesson_id: string | null;
  prompt: string;
  target_word: string;
  explanation: string;
  options: { id: string; pose_id: string; description: string; is_correct: boolean }[];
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
  const [paths, courseRows, modules, lessons, contents, questions] = [
    await read("learning_paths"),
    await read("courses"),
    await read("modules"),
    await read("lessons"),
    await read("lesson_contents"),
    await read("quiz_questions", "id, lesson_id"),
  ];
  const of = (rows: Row[], key: string, parent: Row) => rows.filter((row) => row[key] === parent.id);
  return paths.flatMap((path) =>
    of(courseRows, "learning_path_id", path).map((course) => ({
      ...course,
      modules: of(modules, "course_id", course).map((mod) => ({
        ...mod,
        lessons: of(lessons, "module_id", mod).map((lesson) => ({
          ...lesson,
          contents: of(contents, "lesson_id", lesson),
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
    select q.id, q.lesson_id, q.prompt, q.target_word, q.explanation, (
      select json_agg(
        json_build_object('id', o.id, 'pose_id', o.pose_id, 'description', o.sublabel, 'is_correct', o.is_correct)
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

it("every lesson starts with short movement steps and has a question", () => {
  const lessons = courses.flatMap((c) => c.modules.flatMap((m) => m.lessons));
  expect(lessons).toHaveLength(5);
  for (const lesson of lessons) {
    expect(lesson.contents.map((c) => c.sort_order)).toEqual(lesson.contents.map((_, i) => i + 1));
    const kinds = lesson.contents.map((c) => c.content_type);
    const steps = lesson.contents.filter((c) => c.content_type === "gesture_3d");
    expect(kinds.lastIndexOf("gesture_3d")).toBe(steps.length - 1);
    expect(steps.length).toBeGreaterThanOrEqual(2);
    expect(steps.length).toBeLessThanOrEqual(5);
    for (const { title, payload } of steps) {
      expect(words(title)).toBeLessThanOrEqual(4);
      expect(words(String(payload.body))).toBeLessThanOrEqual(20);
      expect(HAND_POSES).toHaveProperty(String(payload.poseId));
    }
    expect(lesson.quiz_questions.length).toBeGreaterThan(0);
    expect(lesson.is_illustrative_placeholder).toBe(true);
  }
  for (const course of courses) expect(words(course.description)).toBeLessThanOrEqual(15);
  expect(JSON.stringify(courses)).not.toMatch(/ucapkan|Modul \d/i);
});

it("every question has one right answer that its descriptions do not name", () => {
  for (const q of bank) {
    expect(q.prompt).toBe(`Mana bentuk tangan untuk “${q.target_word}”?`);
    expect(q.options.filter((o) => o.is_correct)).toHaveLength(1);
    expect(new Set(q.options.map((o) => o.pose_id)).size).toBe(4);
    for (const { pose_id, description } of q.options) {
      expect(HAND_POSES).toHaveProperty(pose_id);
      expect(description.toLowerCase()).not.toContain(q.target_word.toLowerCase());
    }
  }
});

it("007 can run again, and keeps what an admin edited or deleted", async () => {
  await applyMigration(db, "007");
  expect(await readCourses()).toEqual(courses);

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
      options: bank.flatMap((q) => q.options).length - 1,
    },
  ]);
  await edited.close();
}, 30_000);
