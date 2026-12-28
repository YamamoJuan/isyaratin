import http from "http";
import { createHash } from "crypto";
import type { PGlite } from "@electric-sql/pglite";
import { addUser, asUser, callAs, openDatabase, playQuiz } from "../src/lib/__tests__/database";

/**
 * Speaks as much of Supabase's HTTP API as this app uses, on top of the real migrations, functions and row level
 * security in an in-memory Postgres. Any email and password signs in. Does not test PostgREST's own query parsing.
 */
export const SUPABASE_PORT = 54399;

const idFor = (email: string) =>
  createHash("md5").update(email).digest("hex").replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/, "$1-$2-4$3-8$4-$5");

const user = (id: string, email: string) => ({
  id,
  email,
  aud: "authenticated",
  role: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: "2026-01-01T00:00:00Z",
});

function session(email: string) {
  const id = idFor(email);
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const expires_at = Math.floor(Date.now() / 1000) + 3600;
  const access_token = `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: id, email, exp: expires_at, role: "authenticated" })}.test`;
  return { access_token, refresh_token: email, token_type: "bearer", expires_in: 3600, expires_at, user: user(id, email) };
}

/** learning_paths with everything below it, as fetchLearningPaths asks for. */
const CURRICULUM = `
  select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object('courses', (
    select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('assessment', (
      select to_jsonb(a) from practical_assessments a where a.course_id = c.id
    ), 'modules', (
      select coalesce(jsonb_agg(to_jsonb(m) || jsonb_build_object('lessons', (
        select coalesce(jsonb_agg(to_jsonb(l) || jsonb_build_object(
          'contents', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from lesson_contents x where x.lesson_id = l.id),
          'cards', (select coalesce(jsonb_agg(to_jsonb(k)), '[]') from learning_cards k where k.lesson_id = l.id),
          'quiz_questions', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id)), '[]') from quiz_questions q where q.lesson_id = l.id)
        )), '[]') from lessons l where l.module_id = m.id)
      )), '[]') from modules m where m.course_id = c.id)
    )), '[]') from courses c where c.learning_path_id = p.id)
  ) order by p.sort_order), '[]') as r from learning_paths p`;

const name = (value: string) => {
  if (!/^\w+$/.test(value)) throw new Error(`Unexpected name ${value}`);
  return value;
};

const NUMBERS_COURSE = "22222222-2222-4222-8222-000000000002";
/** Whoever signs in with this address has already done everything the numbers exam asks for. */
export const READY_FOR_EXAM = "siap-ujian@example.com";

async function finishNumbers(db: PGlite, uid: string) {
  const { rows } = await db.query<{ id: string }>(
    `select l.id from lessons l join modules m on m.id = l.module_id
     where m.course_id = $1 and not l.is_coming_soon order by m.sort_order, l.sort_order`,
    [NUMBERS_COURSE]
  );
  for (const { id } of rows) {
    await playQuiz(db, uid, { lesson: id });
    await callAs(db, uid, "complete_lesson_secure", [id, 60]);
  }
  await playQuiz(db, uid, { course: NUMBERS_COURSE });
}

async function rest(db: PGlite, uid: string, isService: boolean, request: http.IncomingMessage, url: URL, body: Record<string, unknown>) {
  const [, , , table, fn] = url.pathname.split("/");
  const role = isService ? "service_role" : uid ? "authenticated" : "anon";
  const run = <T>(sql: string, params: unknown[] = []) => asUser<T>(db, uid, sql, params, role);

  if (table === "rpc") {
    const keys = Object.keys(body);
    const args = keys.map((key, i) => `${name(key)} => $${i + 1}`).join(", ");
    const call = `public.${name(fn)}(${args})`;
    // PostgREST passes jsonb arguments as JSON, also when they are a bare string.
    const values = keys.map((key) => (key === "p_answer" || key === "p_details" ? JSON.stringify(body[key]) : body[key]));
    if (fn === "get_leaderboard") return run(`select * from ${call}`, values);
    return (await run<{ r: unknown }>(`select ${call} as r`, values))[0].r;
  }
  if (table === "learning_paths") return (await run<{ r: unknown }>(CURRICULUM))[0].r;
  if (table === "assessment_attempts") {
    return run(
      `select a.status, to_jsonb(p) as assessment, to_jsonb(r) as result from assessment_attempts a
       join practical_assessments p on p.id = a.assessment_id left join assessment_results r on r.attempt_id = a.id
       where a.id::text = $1`,
      [url.searchParams.get("id")!.slice(3)]
    );
  }
  if (table === "user_achievements") {
    return run("select jsonb_build_object('code', a.code) as achievements from user_achievements u join achievements a on a.id = u.achievement_id");
  }

  const filters = [...url.searchParams].filter(([, value]) => value.startsWith("eq."));
  const values = filters.map(([, value]) => value.slice(3));
  const where = (offset: number) => filters.map(([key], i) => `${name(key)}::text = $${i + 1 + offset}`).join(" and ") || "true";
  if (request.method === "PATCH") {
    const keys = Object.keys(body);
    const set = keys.map((key, i) => `${name(key)} = $${i + 1}`).join(", ");
    return run(`update ${name(table)} set ${set} where ${where(keys.length)}`, [...keys.map((key) => body[key]), ...values]);
  }
  const columns = (url.searchParams.get("select") ?? "*").split(",").map((c) => (c === "*" ? c : name(c.trim())));
  const order = url.searchParams.get("order")?.split(".");
  return run(
    `select ${columns.join(", ")} from ${name(table)} where ${where(0)}` +
      (order ? ` order by ${name(order[0])} ${order[1] === "desc" ? "desc" : "asc"}` : "") +
      ` limit ${Number(url.searchParams.get("limit") ?? 1000)}`,
    values
  );
}

export async function startSupabase() {
  const db = await openDatabase();
  const server = http.createServer(async (request, response) => {
    const send = (status: number, body?: unknown) =>
      response
        .writeHead(status, {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": request.headers.origin ?? "*",
          "Access-Control-Allow-Headers": request.headers["access-control-request-headers"] ?? "*",
          "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE",
        })
        .end(body === undefined ? undefined : JSON.stringify(body));
    if (request.method === "OPTIONS") return send(204);
    try {
      let text = "";
      for await (const chunk of request) text += chunk;
      const body = text ? JSON.parse(text) : {};
      const url = new URL(request.url!, "http://localhost");
      const token = request.headers.authorization?.split(".")[1];
      const claims = token ? JSON.parse(Buffer.from(token, "base64url").toString() || "{}") : {};

      if (url.pathname === "/auth/v1/token") {
        const email: string = body.email ?? body.refresh_token;
        const known = await db.query("select 1 from auth.users where id = $1", [idFor(email)]);
        if (known.rows.length === 0) {
          await addUser(db, idFor(email));
          if (email === READY_FOR_EXAM) await finishNumbers(db, idFor(email));
        }
        return send(200, session(email));
      }
      if (url.pathname === "/auth/v1/signup") {
        const known = await db.query("select 1 from auth.users where id = $1", [idFor(body.email)]);
        if (known.rows.length > 0) return send(422, { code: 422, error_code: "user_already_exists", msg: "User already registered" });
        await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
          idFor(body.email),
          body.email,
          JSON.stringify(body.data ?? {}),
        ]);
        return send(200, session(body.email));
      }
      if (url.pathname === "/auth/v1/user") {
        return claims.sub ? send(200, user(claims.sub, claims.email)) : send(401, { message: "no session" });
      }
      if (url.pathname.startsWith("/auth/v1/logout")) return send(204);

      const data = await rest(db, claims.sub ?? "", claims.role === "service_role", request, url, body);
      const single = request.headers.accept?.includes("vnd.pgrst.object");
      return send(200, single ? (data as unknown[])[0] : data);
    } catch (error) {
      return send(400, { message: error instanceof Error ? error.message : String(error) });
    }
  });
  await new Promise<void>((done) => server.listen(SUPABASE_PORT, "127.0.0.1", done));
  return {
    db,
    close: async () => {
      server.closeAllConnections();
      server.close();
      await db.close();
    },
  };
}
