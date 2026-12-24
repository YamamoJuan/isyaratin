import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import {
  getSafeRedirectPath,
  loginSchema,
  magicLinkSchema,
  registerSchema,
} from "@/lib/validation/auth";
import { isAuthRoute, isProtectedRoute } from "@/lib/supabase/middleware";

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
    expect(getSafeRedirectPath("https://evil.example")).toBe("/dashboard");
    expect(getSafeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(getSafeRedirectPath(null)).toBe("/dashboard");
  });

  it("identifies protected and auth routes accurately", () => {
    expect(isProtectedRoute("/dashboard")).toBe(true);
    expect(isProtectedRoute("/belajar/sapaan-halo")).toBe(true);
    expect(isProtectedRoute("/admin")).toBe(true);
    expect(isProtectedRoute("/praktik")).toBe(true);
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
