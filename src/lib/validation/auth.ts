import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const magicLinkSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter.")
      .max(80, "Nama lengkap maksimal 80 karakter."),
    email: z
      .string()
      .trim()
      .min(1, "Email wajib diisi.")
      .email("Format email tidak valid."),
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter.")
      .regex(/[A-Za-z]/, "Kata sandi harus mengandung huruf.")
      .regex(/[0-9]/, "Kata sandi harus mengandung angka."),
    confirmPassword: z.string().min(1, "Ulangi kata sandimu."),
    acceptedTerms: z.boolean().refine((val) => val === true, {
      message: "Setujui ketentuan dan kebijakan privasi untuk membuat akun.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Kedua kata sandi belum sama.",
    path: ["confirmPassword"],
  });

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Kata sandi baru minimal 8 karakter.")
      .regex(/[A-Za-z]/, "Kata sandi harus mengandung huruf.")
      .regex(/[0-9]/, "Kata sandi harus mengandung angka."),
    confirmPassword: z.string().min(1, "Ulangi kata sandimu."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Kedua kata sandi belum sama.",
    path: ["confirmPassword"],
  });

export const profileUpdateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(80, "Nama maksimal 80 karakter."),
  daily_goal_kind: z.enum(["xp", "lessons", "questions"]),
  daily_goal_target: z.coerce.number().int().min(1, "Target minimal 1.").max(500, "Target maksimal 500."),
  avatar_seed: z.enum(["cobalt", "tangerine", "lime", "lavender", "ink"]),
  show_on_leaderboard: z.boolean(),
});

/** Browsers read a backslash as "/" and drop tabs and newlines, so each of these can turn a path into another host. */
export function getSafeRedirectPath(input: string | null | undefined): string {
  return input?.startsWith("/") && !/\/\/|\\|\p{Cc}/u.test(input) ? input : "/dashboard";
}

export function translateSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();

  if (lower.includes("email not confirmed")) {
    return "Email belum diverifikasi. Buka tautan verifikasi di emailmu.";
  }
  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah.";
  }
  if (lower.includes("user already registered")) {
    return "Email ini sudah terdaftar. Masuk dengan email itu.";
  }
  if (
    lower.includes("rate limit") ||
    lower.includes("only request this after") ||
    lower.includes("too many requests")
  ) {
    return "Terlalu banyak permintaan. Tunggu satu menit, lalu coba lagi.";
  }
  if (lower.includes("signups not allowed")) {
    return "Pendaftaran akun baru sedang ditutup.";
  }
  if (lower.includes("auth session missing")) {
    return "Tautan sudah kedaluwarsa. Minta tautan baru.";
  }
  if (lower.includes("new password should be different")) {
    return "Kata sandi baru harus berbeda dari yang lama.";
  }
  if (lower.includes("password should be at least")) {
    return "Kata sandi minimal 8 karakter, ada huruf dan angka.";
  }
  if (lower.includes("unable to validate email address") || lower.includes("invalid email")) {
    return "Format email tidak valid.";
  }
  if (lower.includes("fetch") || lower.includes("network")) {
    return "Tidak bisa terhubung. Periksa internetmu, lalu coba lagi.";
  }

  return "Terjadi kendala. Coba lagi sebentar lagi.";
}
