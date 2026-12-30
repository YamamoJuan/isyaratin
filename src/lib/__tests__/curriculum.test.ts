import fs from "fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { HAND_POSES } from "@/lib/data/handPoses";
import { youTubeClip } from "@/lib/signVideo";
import type { LmsCourse } from "@/types/lms";
import { addUser, applyMigration, asUser, callAs, openDatabase, playQuiz } from "./database";

type Row = Record<string, unknown> & { id: string };
interface BankQuestion extends Row {
  lesson_id: string | null;
  kind: string;
  prompt: string;
  explanation: string;
  pose_id: string | null;
  video_url: string | null;
  options: { id: string; label: string; pose_id: string | null; video_url: string | null; description: string; is_correct: boolean }[];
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
  // As start_quiz_secure(): announced lessons have no quiz, and a mix never asks about them.
  const announced = new Set<string | null>(lessons().filter((l) => l.is_coming_soon).map((l) => l.id));
  await expect(text(bank.filter((q) => !announced.has(q.lesson_id)))).toMatchFileSnapshot("../server/quiz-bank.json");
});

const words = (text: string) => text.trim().split(/\s+/).length;

const lessons = () => courses.flatMap((c) => c.modules.flatMap((m) => m.lessons));

it("every open lesson has short steps, cards and questions, and never plays YouTube", () => {
  expect(lessons().filter((l) => !l.is_coming_soon)).toHaveLength(20);
  for (const lesson of lessons()) {
    expect(lesson.is_illustrative_placeholder).toBe(true);
    if (lesson.is_coming_soon) {
      // Nothing is written yet, except for the sentences that wait for the team's own videos.
      if (!lesson.slug.startsWith("kalimat-")) expect([lesson.contents, lesson.cards, lesson.quiz_questions]).toEqual([[], [], []]);
      continue;
    }
    expect(lesson.cards.filter((c) => youTubeClip(c.video_url))).toEqual([]);
    expect(lesson.contents.map((c) => c.sort_order)).toEqual(lesson.contents.map((_, i) => i + 1));
    // Without steps the cards teach, so each needs its video.
    if (lesson.contents.length === 0) expect(lesson.cards.every((c) => c.video_url)).toBe(true);
    else expect(lesson.contents.length).toBeGreaterThanOrEqual(2);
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
  expect(bank.filter((q) => q.video_url && q.lesson_id === numbers.id).map((q) => q.video_url).sort()).toEqual(urls);
  expect(JSON.stringify([courses, bank])).not.toContain("jari, telunjuk, dan jari tengah terbuka");

  const count = async () => (await db.query("select id from public.quiz_questions")).rows.length;
  await db.exec("delete from public.quiz_questions where id = md5('video5:q3')::uuid");
  const before = await count();
  await applyMigration(db, "011");
  expect(await count()).toBe(before);
});

/** Every row of every table, by table. */
async function everything(from: PGlite) {
  const { rows: tables } = await from.query<{ name: string }>("select tablename as name from pg_tables where schemaname = 'public' order by 1");
  const all: Record<string, string[]> = {};
  for (const { name } of tables)
    all[name] = (await from.query<{ r: string }>(`select to_jsonb(t)::text as r from public.${name} t order by 1`)).rows.map(({ r }) => r);
  return all;
}

const PACKAGES = ["ABCDE", "FGHIJ", "KLMNO", "PQRST", "UVWXYZ"];

it("013 brings the alphabet in five packages, with a card and a video question per letter", () => {
  const alphabet = courses.find((c) => c.slug === "abjad")!;
  expect(alphabet).toMatchObject({ title: "Abjad A sampai Z", category: "Alfabet dan Angka", assessment: null });
  expect(alphabet.modules).toHaveLength(1);
  const packages = alphabet.modules[0].lessons;
  expect(packages.map((l) => l.title)).toEqual(["Paket 1: A–E", "Paket 2: F–J", "Paket 3: K–O", "Paket 4: P–T", "Paket 5: U–Z"]);
  packages.forEach((lesson, i) => {
    const letters = [...PACKAGES[i]];
    const video = (letter: string) => `/videos/huruf_${letter.toLowerCase()}.mp4`;
    for (const letter of letters) expect(fs.existsSync(`public${video(letter)}`)).toBe(true);
    expect(lesson.cards.map((c) => [c.term, c.video_url, c.pose_id])).toEqual(letters.map((l) => [`Huruf ${l}`, video(l), null]));

    const questions = bank.filter((q) => q.lesson_id === lesson.id);
    const asked = questions.filter((q) => q.kind === "meaning_choice");
    expect(asked.map((q) => q.video_url)).toEqual(letters.map(video));
    expect(questions).toHaveLength(letters.length + 2);
    for (const q of questions) {
      const right = q.options.filter((o) => o.is_correct);
      if (q.kind === "fill_blank") {
        const letter = letters.find((l) => video(l) === q.video_url)!;
        expect(right.map((o) => o.label)).toEqual([letter, `Huruf ${letter}`]);
        continue;
      }
      expect(right).toHaveLength(1);
      // Wrong options come from the same package.
      for (const o of q.options) expect(letters.map((l) => `Huruf ${l}`)).toContain(o.label);
      if (q.kind === "meaning_choice") expect(video(right[0].label.at(-1)!)).toBe(q.video_url);
      else {
        expect(q.prompt).toBe(`Mana video h${right[0].label.slice(1)}?`);
        for (const o of q.options) expect(o.video_url).toBe(video(o.label.at(-1)!));
      }
    }
  });
});

it("013 can run again: it keeps an admin's changes and touches no learner data", async () => {
  const used = await openDatabase("013");
  await addUser(used, LEARNER);
  const numbers = lessons().find((l) => l.slug === "angka-dasar")!.id;
  await playQuiz(used, LEARNER, { lesson: numbers });
  await callAs(used, LEARNER, "complete_lesson_secure", [numbers, 60]);
  const before = await everything(used);
  await applyMigration(used, "013");
  const after = await everything(used);
  const changed = Object.keys(after).filter((table) => after[table].join() !== before[table].join());
  expect(changed).toEqual(["courses", "learning_cards", "lessons", "modules", "quiz_options", "quiz_questions"]);
  for (const table of changed) expect(after[table]).toEqual(expect.arrayContaining(before[table]));

  await used.exec(`
    update public.lessons set title = 'Judul admin' where slug = 'abjad-a-e';
    delete from public.learning_cards where term = 'Huruf Q';
    delete from public.lessons where slug = 'abjad-u-z';
  `);
  const edited = await everything(used);
  await applyMigration(used, "013");
  expect(await everything(used)).toEqual(edited);
  await used.close();
}, 30_000);

it("014 fills the two empty courses with sentences from one maker, played only by YouTube", async () => {
  const packages = (slug: string) => courses.find((c) => c.slug === slug)!.modules.flatMap((m) => m.lessons);
  const daily = packages("kosakata-interaksi-harian");
  const feedback = packages("ekspresi-dan-umpan-balik");
  expect(daily.map((l) => [l.title, l.cards.length])).toEqual([
    ["Paket 1: Kenalan", 4],
    ["Paket 2: Asal dan berteman", 4],
    ["Paket 3: Aktivitas dan pamit", 5],
    ["Paket 4: Saling membantu", 5],
  ]);
  expect(feedback.map((l) => [l.title, l.cards.length])).toEqual([["Paket 1: Kabar dan perasaan", 3], ["Paket 2: Umpan balik", 2]]);

  const cards = [...daily, ...feedback].flatMap((l) => l.cards);
  const pieces = cards.map((c) => {
    expect(youTubeClip(c.video_url), c.term).toMatchObject({ channel: "Dan Hyuk" });
    const url = new URL(c.video_url!);
    return { video: url.pathname, start: Number(url.searchParams.get("start")), end: Number(url.searchParams.get("end")) };
  });
  for (const a of pieces) {
    expect(a.end - a.start).toBeGreaterThan(10);
    // Every sentence has its own piece of the video.
    for (const b of pieces) if (a !== b && a.video === b.video) expect(a.end <= b.start || b.end <= a.start).toBe(true);
  }

  const terms = new Set(cards.map((c) => c.term));
  for (const lesson of [...daily, ...feedback]) {
    const questions = bank.filter((q) => q.lesson_id === lesson.id);
    // The sentence is written in the picture, so no question may show it.
    for (const q of questions) expect([q.video_url, ...q.options.map((o) => o.video_url)].filter(Boolean)).toEqual([]);
    for (const q of questions.filter((q) => q.kind !== "ordering")) for (const o of q.options) expect(terms).toContain(o.label);
    expect(questions.filter((q) => q.kind === "ordering")).toHaveLength(lesson.cards.filter((c) => (c.note.match(/,/g) ?? []).length > 1).length);
  }
  const words = bank.find((q) => q.explanation === "Alhamdulillah, aku sehat" && q.kind === "ordering")!;
  expect(words.options.map((o) => o.label)).toEqual(["Alhamdulillah", "Saya", "Sehat"]);
  const spelled = bank.find((q) => q.explanation.startsWith("Perkenalkan") && q.kind === "ordering")!;
  expect(spelled.options.map((o) => o.label)).toEqual(["Perkenalkan", "Nama", "Aku"]);
});

it("014 can run again, keeps an admin's texts and touches no learner data", async () => {
  const used = await openDatabase("014");
  await addUser(used, LEARNER);
  const letters = lessons().find((l) => l.slug === "abjad-a-e")!.id;
  await playQuiz(used, LEARNER, { lesson: letters });
  await callAs(used, LEARNER, "complete_lesson_secure", [letters, 60]);
  await used.exec("update public.courses set description = 'Isi admin' where slug = 'ekspresi-dan-umpan-balik'");
  const before = await everything(used);
  await applyMigration(used, "014");
  const after = await everything(used);
  const changed = Object.keys(after).filter((table) => after[table].join() !== before[table].join());
  expect(changed).toEqual(["courses", "learning_cards", "lessons", "modules", "quiz_options", "quiz_questions"]);
  const { rows } = await used.query("select description from public.courses where slug in ('kosakata-interaksi-harian', 'ekspresi-dan-umpan-balik') order by slug");
  expect(rows).toEqual([{ description: "Isi admin" }, { description: "Kalimat untuk berkenalan, mengobrol, pamit, dan saling membantu." }]);

  await used.exec("delete from public.learning_cards where term = 'Salam kenal'; update public.lessons set title = 'Judul admin' where slug = 'kalimat-kenalan'");
  const edited = await everything(used);
  await applyMigration(used, "014");
  expect(await everything(used)).toEqual(edited);
  await used.close();
}, 30_000);

it("015 brings the team's words in four packages, with a card and a video question per word", () => {
  const course = courses.find((c) => c.slug === "kosakata-dasar")!;
  expect(course).toMatchObject({ category: "Kosakata Sehari-hari", assessment: null });
  // Words come before the sentences made of them.
  expect(courses.indexOf(course)).toBeLessThan(courses.findIndex((c) => c.slug === "kosakata-interaksi-harian"));
  const packages = course.modules.flatMap((m) => m.lessons);
  expect(packages.map((l) => l.cards.map((c) => c.term))).toEqual([
    ["Hai", "Selamat pagi", "Selamat siang", "Selamat sore"],
    ["Perkenalkan", "Nama", "Salam kenal", "Selamat", "Pulang"],
    ["Maaf", "Tolong", "Terima kasih", "Sama-sama"],
    ["Tidak", "Mau", "Tidak mau", "Tidak suka"],
  ]);
  for (const lesson of packages) {
    const video = new Map(lesson.cards.map((c) => [c.term, c.video_url]));
    for (const url of video.values()) for (const file of [url!, url!.replace(".mp4", ".av1.mp4")]) expect(fs.existsSync(`public${file}`), file).toBe(true);
    const questions = bank.filter((q) => q.lesson_id === lesson.id);
    expect(questions.filter((q) => q.kind === "meaning_choice").map((q) => q.video_url)).toEqual([...video.values()]);
    expect(questions).toHaveLength(video.size + 2);
    for (const q of questions) {
      const right = q.options.find((o) => o.is_correct)!;
      for (const o of q.options) expect(video.has(o.label)).toBe(true);
      if (q.kind === "meaning_choice") expect(video.get(right.label)).toBe(q.video_url);
      else {
        expect(q.prompt).toBe(`Mana video “${right.label}”?`);
        for (const o of q.options) expect(o.video_url).toBe(video.get(o.label));
      }
    }
  }
});

it("015 can run again, keeps an admin's changes and touches no learner data", async () => {
  const used = await openDatabase("015");
  await addUser(used, LEARNER);
  const letters = lessons().find((l) => l.slug === "abjad-a-e")!.id;
  await playQuiz(used, LEARNER, { lesson: letters });
  await callAs(used, LEARNER, "complete_lesson_secure", [letters, 60]);
  const before = await everything(used);
  await applyMigration(used, "015");
  const after = await everything(used);
  const changed = Object.keys(after).filter((table) => after[table].join() !== before[table].join());
  expect(changed).toEqual(["courses", "learning_cards", "lessons", "modules", "quiz_options", "quiz_questions"]);
  for (const table of changed) expect(after[table]).toEqual(expect.arrayContaining(before[table]));

  await used.exec("delete from public.learning_cards where term = 'Pulang'; delete from public.lessons where slug = 'kata-menyapa'");
  const edited = await everything(used);
  await applyMigration(used, "015");
  expect(await everything(used)).toEqual(edited);
  await used.close();
}, 30_000);

it("016 announces the sentences again, keeps learner data, and leaves a lesson with the team's videos open", async () => {
  const used = await openDatabase("016");
  await addUser(used, LEARNER);
  const sentences = lessons().find((l) => l.slug === "kalimat-kenalan")!.id;
  await playQuiz(used, LEARNER, { lesson: sentences });
  await callAs(used, LEARNER, "complete_lesson_secure", [sentences, 60]);
  const before = await everything(used);
  await applyMigration(used, "016");
  const after = await everything(used);
  expect(Object.keys(after).filter((table) => after[table].join() !== before[table].join())).toEqual(["lessons"]);
  const { rows } = await used.query(`
    select c.slug, count(*)::int as lessons, bool_and(l.is_coming_soon) as announced
    from public.lessons l join public.modules m on m.id = l.module_id join public.courses c on c.id = m.course_id
    where c.slug in ('kosakata-interaksi-harian', 'ekspresi-dan-umpan-balik', 'kosakata-dasar') group by 1 order by 1`);
  expect(rows).toEqual([
    { slug: "ekspresi-dan-umpan-balik", lessons: 2, announced: true },
    { slug: "kosakata-dasar", lessons: 4, announced: false },
    { slug: "kosakata-interaksi-harian", lessons: 4, announced: true },
  ]);
  await expect(callAs(used, LEARNER, "start_quiz_secure", [sentences, null, false])).rejects.toThrow(/Belum ada soal/);

  await used.query("update public.learning_cards set video_url = '/videos/kalimat.mp4' where lesson_id = $1", [sentences]);
  await used.query("update public.lessons set is_coming_soon = false where id = $1", [sentences]);
  const opened = await everything(used);
  await applyMigration(used, "016");
  expect(await everything(used)).toEqual(opened);
  await used.close();
}, 30_000);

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
