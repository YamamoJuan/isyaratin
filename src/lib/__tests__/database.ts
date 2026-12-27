import fs from "fs";
import path from "path";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

/** The parts of Supabase the migrations rely on: roles, auth.users, auth.uid() and auth.role(). */
const SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
  create function auth.role() returns text language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role' $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

export const MIGRATIONS = path.resolve(process.cwd(), "supabase/migrations");

/** An in-memory Postgres with every migration applied, or only those before `before`. */
export async function openDatabase(before = "999") {
  const db = await PGlite.create({ extensions: { pgcrypto } });
  await db.exec(SUPABASE);
  const files = fs.readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql") && f < before);
  for (const file of files.sort()) await applyMigration(db, file);
  return db;
}

/** Applies the migration whose file name starts with `name`, again if it was applied before. */
export async function applyMigration(db: PGlite, name: string) {
  const file = fs.readdirSync(MIGRATIONS).find((f) => f.startsWith(name));
  await db.exec(fs.readFileSync(path.join(MIGRATIONS, file!), "utf8"));
}

export async function addUser(db: PGlite, id: string) {
  await db.query("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@example.com`]);
}

/** Run a query the way the browser's Supabase client would, as a signed-in user. */
export async function asUser<T>(db: PGlite, id: string, sql: string, params: unknown[] = [], role = "authenticated") {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: id || undefined, role })]);
    await tx.exec(`set local role ${role}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}

/** Call a database function that returns one value, as a signed-in user. */
export async function callAs<T>(db: PGlite, id: string, name: string, params: unknown[] = []) {
  const sql = `select public.${name}(${params.map((_, i) => `$${i + 1}`).join(", ")}) as r`;
  return (await asUser<{ r: T }>(db, id, sql, params))[0].r;
}

export async function totalXp(db: PGlite, id: string) {
  const { rows } = await db.query<{ xp: number }>(
    "select coalesce(sum(amount), 0)::int as xp from public.xp_transactions where user_id = $1",
    [id]
  );
  return rows[0].xp;
}

interface Quiz {
  attempt_id: string;
  questions: { id: string }[];
}

export interface QuizOutcome {
  correct_count: number;
  total_questions: number;
  score_percent: number;
  passed: boolean;
  xp_awarded: number;
  current_streak: number;
  newly_unlocked_achievements: { code: string }[];
}

/** An answer that fits the question and is right or wrong, looked up behind the learner's back. */
export async function answerFor(db: PGlite, questionId: string, right: boolean): Promise<unknown> {
  const { rows } = await db.query<{ kind: string; a: unknown }>(
    "select kind, public.right_answer_internal(id) as a from public.quiz_questions where id = $1",
    [questionId]
  );
  const [{ kind, a }] = rows;
  if (right) return a;
  if (kind === "fill_blank") return "bukan ini";
  if (kind === "ordering") return [...(a as string[])].reverse();
  if (kind === "matching") return Object.fromEntries(Object.keys(a as object).map((id) => [id, "bukan ini"]));
  const wrong = await db.query<{ id: string }>(
    "select id from public.quiz_options where question_id = $1 and not is_correct limit 1",
    [questionId]
  );
  return wrong.rows[0].id;
}

/** Plays a whole quiz, with the first `right` questions answered correctly. */
export async function playQuiz(
  db: PGlite,
  user: string,
  { lesson = null, course = null, daily = false, right = Infinity }: { lesson?: string | null; course?: string | null; daily?: boolean; right?: number }
) {
  const quiz = await callAs<Quiz>(db, user, "start_quiz_secure", [lesson, course, daily]);
  for (const [i, { id }] of quiz.questions.entries()) {
    const answer = JSON.stringify(await answerFor(db, id, i < right));
    await callAs(db, user, "answer_quiz_secure", [quiz.attempt_id, id, answer]);
  }
  return callAs<QuizOutcome>(db, user, "finish_quiz_secure", [quiz.attempt_id]);
}
