import { describe, expect, it, vi } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { GET } from "@/app/auth/callback/route";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getSafeRedirectPath,
  loginSchema,
  magicLinkSchema,
  registerSchema,
  translateSupabaseAuthError,
} from "@/lib/validation/auth";
import { isAuthRoute, isProtectedRoute, updateSession } from "@/lib/supabase/middleware";

vi.mock("@supabase/ssr", () => ({
  // A session that is refreshed on this very request.
  createServerClient: (_url: string, _key: string, { cookies }: { cookies: { setAll: (c: object[]) => void } }) => ({
    auth: {
      getUser: async () => {
        cookies.setAll([{ name: "sb-token", value: "new", options: { path: "/" } }]);
        return { data: { user: { id: "x" } } };
      },
    },
  }),
}));
vi.mock("@/lib/supabase/server", () => ({ createServerSupabaseClient: vi.fn() }));

describe("Authentication Validation & Route Protection", () => {
  it("validates registration inputs and password rules", () => {
    const weak = registerSchema.safeParse({
      fullName: "Nadia",
      email: "nadia@example.com",
      password: "password",
      confirmPassword: "password",
      acceptedTerms: true,
    });
    expect(weak.success).toBe(false);

    const mismatch = registerSchema.safeParse({
      fullName: "Nadia",
      email: "nadia@example.com",
      password: "Password123",
      confirmPassword: "Password999",
      acceptedTerms: true,
    });
    expect(mismatch.success).toBe(false);

    const valid = registerSchema.safeParse({
      fullName: "Nadia Pratama",
      email: "nadia@example.com",
      password: "Password123",
      confirmPassword: "Password123",
      acceptedTerms: true,
    });
    expect(valid.success).toBe(true);
  });

  it("validates login and magic link schemas", () => {
    expect(
      loginSchema.safeParse({ email: "invalid", password: "123" }).success
    ).toBe(false);
    expect(
      magicLinkSchema.safeParse({ email: "nadia@example.com" }).success
    ).toBe(true);
  });

  it("prevents open redirects after authentication", () => {
    expect(getSafeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(getSafeRedirectPath("/kursus/dasar-dasar-bisindo")).toBe(
      "/kursus/dasar-dasar-bisindo"
    );
    expect(getSafeRedirectPath("/kuis?pelajaran=1")).toBe("/kuis?pelajaran=1");
    for (const unsafe of [
      null,
      "",
      "https://evil.example",
      "javascript:alert(1)",
      "//evil.example",
      "/\\evil.example",
      "\\\\evil.example",
      "/\t/evil.example",
      "/\n/evil.example",
      "/\u0000/evil.example",
      "/.//evil.example",
    ]) {
      expect(getSafeRedirectPath(unsafe)).toBe("/dashboard");
    }
  });

  it("never sends the auth callback to another host", async () => {
    vi.mocked(createServerSupabaseClient).mockResolvedValue({
      auth: { exchangeCodeForSession: async () => ({ error: null }) },
    } as never);
    const location = async (next: string) => {
      const url = `https://isyaratin.example/auth/callback?code=x&next=${encodeURIComponent(next)}`;
      return (await GET(new NextRequest(url))).headers.get("location");
    };
    expect(await location("/kuis")).toBe("https://isyaratin.example/kuis");
    expect(await location("/\\evil.example")).toBe("https://isyaratin.example/dashboard");
  });

  it("keeps a session that was refreshed during a redirect", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test");
    const answer = await updateSession(new NextRequest("https://isyaratin.example/masuk"));
    vi.unstubAllEnvs();
    expect(answer.headers.get("location")).toBe("https://isyaratin.example/dashboard");
    expect(answer.cookies.get("sb-token")?.value).toBe("new");
  });

  it("shows no raw English error to the learner", () => {
    expect(translateSupabaseAuthError("Failed to fetch")).toContain("internet");
    expect(translateSupabaseAuthError("Database error saving new user")).toContain("Terjadi kendala");
  });

  it("identifies protected and auth routes accurately", () => {
    expect(isProtectedRoute("/dashboard")).toBe(true);
    expect(isProtectedRoute("/belajar/sapaan-halo")).toBe(true);
    expect(isProtectedRoute("/admin")).toBe(true);
    expect(isProtectedRoute("/praktik")).toBe(true);
    expect(isProtectedRoute("/kartu")).toBe(true);
    expect(isProtectedRoute("/ujian/dasar-dasar-bisindo")).toBe(true);
    expect(isProtectedRoute("/kursus")).toBe(false);
    expect(isProtectedRoute("/")).toBe(false);
    expect(isProtectedRoute("/alfabet")).toBe(false);

    expect(isAuthRoute("/masuk")).toBe(true);
    expect(isAuthRoute("/daftar")).toBe(true);
    expect(isAuthRoute("/dashboard")).toBe(false);
  });

  it("enforces RLS, anti-self-escalation, and idempotent XP in SQL migrations", () => {
    const migrationsDir = path.resolve(process.cwd(), "supabase/migrations");
    const schemaSql = fs.readFileSync(
      path.join(migrationsDir, "001_initial_schema.sql"),
      "utf8"
    );
    const rlsSql = fs.readFileSync(
      path.join(migrationsDir, "002_rls_policies.sql"),
      "utf8"
    );
    const rpcSql = fs.readFileSync(
      path.join(migrationsDir, "003_gamification_rpc.sql"),
      "utf8"
    );

    expect(schemaSql).toContain("prevent_role_self_escalation");
    expect(rlsSql).toContain("alter table public.profiles enable row level security");
    expect(rlsSql).toContain(
      "alter table public.xp_transactions enable row level security"
    );
    expect(rlsSql).toContain("public.is_admin()");
    expect(rpcSql).toContain("on conflict (idempotency_key) do nothing");
    expect(rpcSql).toContain("complete_lesson_secure");
    expect(rpcSql).toContain("submit_quiz_attempt_secure");
  });
});
