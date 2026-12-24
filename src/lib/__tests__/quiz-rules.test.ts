import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { GET, POST } from "@/app/api/quiz/demo/route";
import bank from "@/lib/server/quiz-bank.json";
import type { QuizQuestion, Verdict } from "@/lib/quiz/client";
import { addUser, asUser, callAs, openDatabase } from "./database";

const HALO = "44444444-4444-4444-8444-000000000001";
const NO_LESSON = "00000000-0000-4000-8000-000000000000";

interface Quiz {
  attempt_id: string;
  questions: QuizQuestion[];
}
interface Result {
  correct_count: number;
  total_questions: number;
  score_percent: number;
  xp_awarded: number;
  current_streak: number;
  newly_unlocked_achievements: { code: string }[];
}

/** An option id that is right or wrong for this question. */
const pick = (questionId: string, right: boolean) =>
  bank.find((q) => q.id === questionId)!.options.find((o) => o.is_correct === right)!.id;

const KEY_FREE = {
  id: expect.any(String),
  prompt: expect.any(String),
  target_word: expect.any(String),
  options: Array(4).fill({ id: expect.any(String), pose_id: expect.any(String), description: expect.any(String) }),
};

describe("saved quizzes", () => {
  let db: PGlite;
  let user: string;
  let count = 0;

  beforeAll(async () => {
    db = await openDatabase();
  }, 30_000);
  afterAll(() => db.close());
  beforeEach(async () => {
    user = `bbbbbbbb-0000-4000-8000-${String(++count).padStart(12, "0")}`;
    await addUser(db, user);
  });

  const start = (lesson: string | null = null) => callAs<Quiz>(db, user, "start_quiz_secure", [lesson]);
  const answer = (quiz: Quiz, questionId: string, optionId: string, as = user) =>
    callAs<Verdict>(db, as, "answer_quiz_secure", [quiz.attempt_id, questionId, optionId]);
  const finish = (quiz: Quiz, as = user) => callAs<Result>(db, as, "finish_quiz_secure", [quiz.attempt_id]);
  /** A whole quiz with the first `right` questions answered correctly. */
  const play = async (right: number, lesson: string | null = null) => {
    const quiz = await start(lesson);
    for (const [i, q] of quiz.questions.entries()) await answer(quiz, q.id, pick(q.id, i < right));
    return finish(quiz);
  };
  const countRows = async (table: string) =>
    (await db.query<{ n: number }>(`select count(*)::int as n from public.${table} where user_id = $1`, [user])).rows[0].n;

  it("starts with every question or one lesson's, without the key", async () => {
    const all = await start();
    expect(all.questions).toEqual(Array(bank.length).fill(KEY_FREE));
    expect(JSON.stringify(all)).not.toMatch(/is_correct|explanation/);
    expect((await start(HALO)).questions.map((q) => q.id)).toEqual(
      bank.filter((q) => q.lesson_id === HALO).map((q) => q.id)
    );
    await expect(start(NO_LESSON)).rejects.toThrow(/Belum ada soal/);
  });

  it("varies the order of the options", async () => {
    const orders = new Set<string>();
    for (let i = 0; i < 12; i++) orders.add((await start(HALO)).questions[0].options.map((o) => o.id).join());
    expect(orders.size).toBeGreaterThan(1);
  });

  it("starting again drops the abandoned attempt with the same scope only", async () => {
    const mixed = await start();
    await play(1, HALO);
    const first = await start(HALO);
    const second = await start(HALO);
    const { rows } = await db.query<{ id: string }>(
      "select id from public.quiz_attempts where user_id = $1 and status = 'open'",
      [user]
    );
    expect(rows.map((r) => r.id).sort()).toEqual([mixed.attempt_id, second.attempt_id].sort());
    await expect(answer(first, first.questions[0].id, pick(first.questions[0].id, true))).rejects.toThrow(/tidak ditemukan/);
    expect(await countRows("quiz_attempts")).toBe(3);
  });

  it("reveals the key after answering, and keeps the first answer", async () => {
    const quiz = await start(HALO);
    const { id } = quiz.questions[0];
    const verdict = await answer(quiz, id, pick(id, false));
    expect(verdict).toEqual({
      is_correct: false,
      correct_option_id: pick(id, true),
      explanation: bank.find((q) => q.id === id)!.explanation,
    });
    expect(await answer(quiz, id, pick(id, true))).toEqual(verdict);
    expect(await finish(quiz)).toMatchObject({ correct_count: 0, total_questions: 1, xp_awarded: 0 });
  });

  it("refuses answers that do not belong", async () => {
    const quiz = await start(HALO);
    const [own, other] = [quiz.questions[0].id, bank.find((q) => q.lesson_id !== HALO)!.id];
    await expect(answer(quiz, own, pick(other, true))).rejects.toThrow(/Pilihan/);
    await expect(answer(quiz, other, pick(other, true))).rejects.toThrow(/Soal/);

    const stranger = user.replace("bbbbbbbb", "cccccccc");
    await addUser(db, stranger);
    await expect(answer(quiz, own, pick(own, true), stranger)).rejects.toThrow(/tidak ditemukan/);
    await expect(finish(quiz, stranger)).rejects.toThrow(/tidak ditemukan/);
    expect(await asUser(db, stranger, "select id from public.quiz_attempts")).toEqual([]);

    await answer(quiz, own, pick(own, true));
    await finish(quiz);
    await expect(answer(quiz, own, pick(own, true))).rejects.toThrow(/sudah selesai/);
  });

  it("keeps the questions it started with when the quiz changes meanwhile", async () => {
    const quiz = await start();
    await db.query("update public.quiz_questions set is_published = false where id = $1", [quiz.questions[0].id]);
    try {
      for (const q of quiz.questions) await answer(quiz, q.id, pick(q.id, true));
      expect(await finish(quiz)).toMatchObject({ correct_count: bank.length, total_questions: bank.length });
    } finally {
      await db.query("update public.quiz_questions set is_published = true where id = $1", [quiz.questions[0].id]);
    }
  });

  it("cannot finish early; unfinished quizzes earn nothing", async () => {
    const quiz = await start();
    await expect(finish(quiz)).rejects.toThrow(/semua soal/);
    for (const q of quiz.questions.slice(1)) await answer(quiz, q.id, pick(q.id, true));
    await expect(finish(quiz)).rejects.toThrow(/semua soal/);
    for (const table of ["xp_transactions", "user_achievements", "learning_activity"]) expect(await countRows(table)).toBe(0);
  });

  it("pays a question once, ever, whatever quiz it is in and whichever day it is", async () => {
    const perfect = { correct_count: bank.length, score_percent: 100 };
    expect(await play(1)).toMatchObject({ correct_count: 1, score_percent: Math.round(100 / bank.length), xp_awarded: 25, newly_unlocked_achievements: [] });
    const second = await play(bank.length);
    expect(second).toMatchObject({ ...perfect, xp_awarded: 25 * (bank.length - 1), current_streak: 1 });
    expect(second.newly_unlocked_achievements).toMatchObject([{ code: "quiz-master" }]);
    await db.query("update public.xp_transactions set created_at = created_at - interval '9 days' where user_id = $1", [user]);
    expect(await play(bank.length)).toMatchObject({ ...perfect, xp_awarded: 0, newly_unlocked_achievements: [] });
    expect(await play(1, HALO)).toMatchObject({ xp_awarded: 0 });
  });

  it("finishing twice returns the same result and adds nothing", async () => {
    const quiz = await start(HALO);
    await answer(quiz, quiz.questions[0].id, pick(quiz.questions[0].id, true));
    const first = await finish(quiz);
    const rows = async () => [await countRows("xp_transactions"), await countRows("learning_activity")];
    const before = await rows();
    expect(await finish(quiz)).toEqual({ ...first, newly_unlocked_achievements: [] });
    expect(await rows()).toEqual(before);
  });

  it("uses each question's own reward", async () => {
    await db.query("update public.quiz_questions set xp_reward = 7 where lesson_id = $1", [HALO]);
    expect(await play(1, HALO)).toMatchObject({ xp_awarded: 7 });
    await db.query("update public.quiz_questions set xp_reward = 25 where lesson_id = $1", [HALO]);
  });
});

describe("demo quiz route", () => {
  const url = "http://localhost/api/quiz/demo";
  const post = (body: string) => POST(new Request(url, { method: "POST", body }));

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("does not exist when Supabase is configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "key");
    const answer = { question_id: bank[0].id, option_id: bank[0].options[0].id };
    expect((await GET(new Request(url))).status).toBe(404);
    expect((await post(JSON.stringify(answer))).status).toBe(404);
  });

  it("gives questions without the key", async () => {
    const all = await (await GET(new Request(url))).json();
    expect(all).toEqual({ questions: Array(bank.length).fill(KEY_FREE) });
    expect(JSON.stringify(all)).not.toMatch(/is_correct|explanation/);
    const lesson = await (await GET(new Request(`${url}?lesson=${HALO}`))).json();
    expect(lesson.questions).toHaveLength(1);
    expect((await GET(new Request(`${url}?lesson=${NO_LESSON}`))).status).toBe(404);
  });

  it.each([true, false])("grades an answer that is %s", async (right) => {
    const { id, explanation } = bank[0];
    const response = await post(JSON.stringify({ question_id: id, option_id: pick(id, right) }));
    expect(await response.json()).toEqual({ is_correct: right, correct_option_id: pick(id, true), explanation });
  });

  it.each([
    ["no JSON", "x"],
    ["missing fields", "{}"],
    ["no uuid", JSON.stringify({ question_id: "1", option_id: "2" })],
    ["unknown question", JSON.stringify({ question_id: NO_LESSON, option_id: bank[0].options[0].id })],
    ["another question's option", JSON.stringify({ question_id: bank[0].id, option_id: bank[1].options[0].id })],
  ])("refuses %s", async (_name, body) => {
    expect((await post(body)).status).toBe(422);
  });
});
