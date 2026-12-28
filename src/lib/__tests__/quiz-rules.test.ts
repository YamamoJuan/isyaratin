import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { GET, POST } from "@/app/api/quiz/demo/route";
import bank from "@/lib/server/quiz-bank.json";
import type { QuizQuestion, Verdict } from "@/lib/quiz/client";
import { addUser, answerFor, asUser, callAs, openDatabase, playQuiz, totalXp, type QuizOutcome } from "./database";

const NUMBERS = "44444444-4444-4444-8444-000000000005"; // every kind but true_false
const NO_LESSON = "00000000-0000-4000-8000-000000000000";
const ofLesson = (id: string) => bank.filter((q) => q.lesson_id === id);

interface Quiz {
  attempt_id: string;
  questions: QuizQuestion[];
}

let db: PGlite;
beforeAll(async () => {
  db = await openDatabase();
}, 30_000);
afterAll(() => db.close());

/** Whatever a question sends before the answer must not contain it. */
function expectNoKey(questions: QuizQuestion[]) {
  expect(JSON.stringify(questions)).not.toMatch(/is_correct|explanation|sort_order|target_word/);
  for (const q of questions) {
    const labels = q.options.map((o) => o.label);
    if (q.kind === "sign_choice" || q.kind === "matching") expect(labels.every((l) => l === null)).toBe(true);
    if (q.kind === "ordering") expect(q.options.every((o) => o.pose_id === null || o.label === null)).toBe(true);
    if (q.kind === "fill_blank") expect(q.options).toEqual([]);
    if (q.kind === "matching") expect(q.labels).toEqual([...q.labels].sort());
  }
}

describe("saved quizzes", () => {
  let user: string;
  let count = 0;

  beforeEach(async () => {
    user = `bbbbbbbb-0000-4000-8000-${String(++count).padStart(12, "0")}`;
    await addUser(db, user);
  });

  const start = (lesson: string | null = null, course: string | null = null, daily = false) =>
    callAs<Quiz>(db, user, "start_quiz_secure", [lesson, course, daily]);
  const answer = (quiz: Quiz, questionId: string, value: unknown, as = user) =>
    callAs<Verdict>(db, as, "answer_quiz_secure", [quiz.attempt_id, questionId, JSON.stringify(value)]);
  const finish = (quiz: Quiz, as = user) => callAs<QuizOutcome>(db, as, "finish_quiz_secure", [quiz.attempt_id]);
  const play = (right: number, lesson: string | null = null) => playQuiz(db, user, { lesson, right });
  const countRows = async (table: string) =>
    (await db.query<{ n: number }>(`select count(*)::int as n from public.${table} where user_id = $1`, [user])).rows[0].n;

  it("starts a mix of ten or one lesson's questions, without the key", async () => {
    const mixed = await start();
    expect(mixed.questions).toHaveLength(10);
    const lesson = await start(NUMBERS);
    expect(lesson.questions.map((q) => q.id)).toEqual(ofLesson(NUMBERS).map((q) => q.id));
    expectNoKey([...mixed.questions, ...lesson.questions]);
    await expect(start(NO_LESSON)).rejects.toThrow(/Belum ada soal/);
    await expect(start(NUMBERS, NO_LESSON)).rejects.toThrow(/satu kuis/);
  });

  it("asks about finished lessons first in a mix", async () => {
    await db.query("insert into public.lesson_progress (user_id, lesson_id, status) values ($1, $2, 'completed')", [user, NUMBERS]);
    const finished = ofLesson(NUMBERS).map((q) => q.id);
    const first = (await start()).questions.slice(0, finished.length).map((q) => q.id);
    expect(finished).toEqual(expect.arrayContaining(first));
  });

  it("varies the order of the options", async () => {
    const orders = new Set<string>();
    for (let i = 0; i < 8; i++) orders.add((await start(NUMBERS)).questions[0].options.map((o) => o.id).join());
    expect(orders.size).toBeGreaterThan(1);
  });

  it("starting again drops the abandoned attempt with the same scope only", async () => {
    const mixed = await start();
    const daily = await start(null, null, true);
    const first = await start(NUMBERS);
    const second = await start(NUMBERS);
    const { rows } = await db.query<{ id: string }>("select id from public.quiz_attempts where user_id = $1", [user]);
    expect(rows.map((r) => r.id).sort()).toEqual([mixed.attempt_id, daily.attempt_id, second.attempt_id].sort());
    await expect(answer(first, first.questions[0].id, "x")).rejects.toThrow(/tidak ditemukan/);
  });

  it.each(["sign_choice", "meaning_choice", "true_false", "fill_blank", "matching", "ordering"])(
    "grades %s, reveals the key after answering, and keeps the first answer",
    async (kind) => {
      const question = bank.find((q) => q.kind === kind)!;
      const quizFor = async () => {
        const quiz = await start();
        await db.query("update public.quiz_attempts set question_ids = $2 where id = $1", [quiz.attempt_id, [question.id]]);
        return quiz;
      };
      const right = await answerFor(db, question.id, true);
      const wrong = await answerFor(db, question.id, false);
      expect(await answer(await quizFor(), question.id, right)).toMatchObject({ is_correct: true });
      const quiz = await quizFor();
      const verdict = await answer(quiz, question.id, wrong);
      expect(verdict).toEqual({ is_correct: false, correct_answer: right, explanation: question.explanation });
      expect(await answer(quiz, question.id, right)).toEqual(verdict);
    }
  );

  it("reads a typed answer without caring about capitals and spaces", async () => {
    const quiz = await start(NUMBERS);
    const { id } = quiz.questions.find((q) => q.kind === "fill_blank")!;
    expect(await answer(quiz, id, "  Angka   DUA ")).toMatchObject({ is_correct: true });
  });

  it("refuses answers that do not fit or do not belong", async () => {
    const quiz = await start(NUMBERS);
    const of = (kind: string) => quiz.questions.find((q) => q.kind === kind)!;
    const [choice, match, order, blank] = [of("sign_choice"), of("matching"), of("ordering"), of("fill_blank")];
    const other = bank.find((q) => q.lesson_id !== NUMBERS)!.id;
    await expect(answer(quiz, other, "x")).rejects.toThrow(/Soal/);
    for (const bad of ["x", null, {}, match.options[0].id]) await expect(answer(quiz, choice.id, bad)).rejects.toThrow(/Pilihan/);
    for (const bad of ["x", [], {}, { [match.options[0].id]: "Angka 3" }]) await expect(answer(quiz, match.id, bad)).rejects.toThrow(/lengkap/);
    const twice = order.options.map(() => order.options[0].id);
    for (const bad of ["x", {}, [], twice]) await expect(answer(quiz, order.id, bad)).rejects.toThrow(/lengkap/);
    for (const bad of ["", "  ", null, ["dua"], "x".repeat(101)]) await expect(answer(quiz, blank.id, bad)).rejects.toThrow(/Isi/);

    const stranger = user.replace("bbbbbbbb", "cccccccc");
    await addUser(db, stranger);
    await expect(answer(quiz, choice.id, choice.options[0].id, stranger)).rejects.toThrow(/tidak ditemukan/);
    await expect(finish(quiz, stranger)).rejects.toThrow(/tidak ditemukan/);
    expect(await asUser(db, stranger, "select id from public.quiz_attempts")).toEqual([]);
  });

  it("keeps the questions it started with when the quiz changes meanwhile", async () => {
    const quiz = await start(NUMBERS);
    const hide = (value: boolean) =>
      db.query("update public.quiz_questions set is_published = $2 where id = $1", [quiz.questions[0].id, value]);
    await hide(false);
    try {
      for (const q of quiz.questions) await answer(quiz, q.id, await answerFor(db, q.id, true));
      expect(await finish(quiz)).toMatchObject({ score_percent: 100 });
    } finally {
      await hide(true);
    }
  });

  it("cannot finish early; unfinished quizzes earn nothing", async () => {
    const quiz = await start(NUMBERS);
    for (const q of quiz.questions.slice(1)) await answer(quiz, q.id, await answerFor(db, q.id, true));
    await expect(finish(quiz)).rejects.toThrow(/semua soal/);
    for (const table of ["xp_transactions", "user_achievements", "learning_activity"]) expect(await countRows(table)).toBe(0);
  });

  it("pays for passing once and for a perfect score once, ever", async () => {
    const total = ofLesson(NUMBERS).length;
    expect(await play(1, NUMBERS)).toMatchObject({ correct_count: 1, passed: false, xp_awarded: 0, newly_unlocked_achievements: [] });
    expect(await play(total - 1, NUMBERS)).toMatchObject({ passed: true, xp_awarded: 10, newly_unlocked_achievements: [{ code: "quiz-master" }] });
    expect(await play(total, NUMBERS)).toMatchObject({ xp_awarded: 10, newly_unlocked_achievements: [{ code: "perfect-quiz" }] });
    await db.query("update public.xp_transactions set created_at = created_at - interval '9 days' where user_id = $1", [user]);
    expect(await play(total, NUMBERS)).toMatchObject({ score_percent: 100, xp_awarded: 0, newly_unlocked_achievements: [] });
    // Another quiz is another reward, once.
    expect(await play(10)).toMatchObject({ xp_awarded: 20 });
    expect(await play(10)).toMatchObject({ xp_awarded: 0 });
  });

  it("finishing twice returns the same result and adds nothing", async () => {
    const quiz = await start(NUMBERS);
    for (const q of quiz.questions) await answer(quiz, q.id, await answerFor(db, q.id, true));
    const first = await finish(quiz);
    const rows = async () => [await countRows("xp_transactions"), await countRows("learning_activity")];
    const before = await rows();
    expect(await finish(quiz)).toEqual({ ...first, newly_unlocked_achievements: [] });
    expect(await rows()).toEqual(before);
  });

  it("the reward follows xp_rules", async () => {
    await db.exec("update public.xp_rules set amount = 7 where key = 'quiz_complete'");
    expect(await play(ofLesson(NUMBERS).length - 1, NUMBERS)).toMatchObject({ xp_awarded: 7 });
    await db.exec("update public.xp_rules set amount = 10 where key = 'quiz_complete'");
  });

  it("the daily challenge has the same five questions all day, and pays once a day for passing", async () => {
    const ids = async () => (await start(null, null, true)).questions.map((q) => q.id);
    const today = await ids();
    expect(today).toHaveLength(5);
    expect(await ids()).toEqual(today);
    expect(await playQuiz(db, user, { daily: true, right: 2 })).toMatchObject({ xp_awarded: 0 });
    const won = await playQuiz(db, user, { daily: true });
    expect(won).toMatchObject({ xp_awarded: 30 });
    expect(won.newly_unlocked_achievements.map((a) => a.code)).toContain("first-challenge");
    expect(await playQuiz(db, user, { daily: true })).toMatchObject({ xp_awarded: 0 });
    // As if that was yesterday.
    await db.query(
      `update public.xp_transactions set idempotency_key = idempotency_key || 'x', source_id = 'x' where user_id = $1 and source_type = 'daily_challenge'`,
      [user]
    );
    expect(await playQuiz(db, user, { daily: true })).toMatchObject({ xp_awarded: 30 });
  });

  it("counts today, the week and passed quizzes", async () => {
    await play(ofLesson(NUMBERS).length, NUMBERS);
    const stats = await callAs<Record<string, unknown>>(db, user, "get_learning_stats_secure");
    const xp = await totalXp(db, user);
    const total = ofLesson(NUMBERS).length;
    expect(stats).toMatchObject({
      xp,
      today: { xp, lessons: 0, questions: total },
      answered: total,
      correct: total,
      challenge_done: false,
      passed_quizzes: [NUMBERS],
      certificates: [],
    });
    const week = stats.week as { xp: number }[];
    expect(week.map((d) => d.xp)).toEqual([0, 0, 0, 0, 0, 0, xp]);
    // 23:30 UTC yesterday is this morning in Jakarta; 16:30 UTC yesterday was still yesterday there.
    const { rows } = await db.query(
      "select public.jakarta_day('2026-03-01 23:30+00')::text as a, public.jakarta_day('2026-03-01 16:30+00')::text as b"
    );
    expect(rows).toEqual([{ a: "2026-03-02", b: "2026-03-01" }]);
  });
});

describe("demo quiz route", () => {
  const url = "http://localhost/api/quiz/demo";
  const post = (body: string) => POST(new Request(url, { method: "POST", body }));
  const get = async (query = "") => (await (await GET(new Request(url + query))).json()) as { questions: QuizQuestion[] };

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("does not exist when Supabase is configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "key");
    expect((await GET(new Request(url))).status).toBe(404);
    expect((await post(JSON.stringify({ question_id: bank[0].id, answer: bank[0].options[0].id }))).status).toBe(404);
  });

  it("gives questions without the key, as many as the database does", async () => {
    const { questions } = await get("?scope=mixed");
    expect(questions).toHaveLength(10);
    const lesson = await get(`?scope=lesson&lesson=${NUMBERS}`);
    expect(lesson.questions.map((q) => q.id)).toEqual(ofLesson(NUMBERS).map((q) => q.id));
    expectNoKey([...questions, ...lesson.questions]);
    const daily = async () => (await get("?scope=daily")).questions.map((q) => q.id);
    expect(await daily()).toEqual(await daily());
    expect((await GET(new Request(`${url}?scope=lesson&lesson=${NO_LESSON}`))).status).toBe(404);
  });

  it("grades every question as the database does", async () => {
    for (const { id, explanation } of bank) {
      const right = await answerFor(db, id, true);
      for (const is_correct of [true, false]) {
        const response = await post(JSON.stringify({ question_id: id, answer: await answerFor(db, id, is_correct) }));
        expect(await response.json()).toEqual({ is_correct, correct_answer: right, explanation });
      }
    }
  });

  it.each([
    ["no JSON", "x"],
    ["missing fields", "{}"],
    ["no uuid", JSON.stringify({ question_id: "1", answer: "2" })],
    ["unknown question", JSON.stringify({ question_id: NO_LESSON, answer: bank[0].options[0].id })],
    ["another question's option", JSON.stringify({ question_id: bank[0].id, answer: bank[1].options[0].id })],
    ["an incomplete order", JSON.stringify({ question_id: bank.find((q) => q.kind === "ordering")!.id, answer: [] })],
  ])("refuses %s", async (_name, body) => {
    expect((await post(body)).status).toBe(422);
  });
});
