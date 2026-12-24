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
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: id, role })]);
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
