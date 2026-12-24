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
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
    acceptedTerms: z.boolean().refine((val) => val === true, {
      message: "Anda perlu menyetujui ketentuan layanan & privasi.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Kata sandi baru minimal 8 karakter.")
      .regex(/[A-Za-z]/, "Kata sandi harus mengandung huruf.")
      .regex(/[0-9]/, "Kata sandi harus mengandung angka."),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

export const profileUpdateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(80, "Nama maksimal 80 karakter."),
  bio: z.string().max(240, "Bio maksimal 240 karakter."),
  daily_goal_minutes: z.coerce
    .number()
    .int()
    .min(5, "Target minimal 5 menit.")
    .max(120, "Target maksimal 120 menit."),
  timezone: z.string().min(3, "Zona waktu tidak valid."),
  avatar_seed: z.enum(["cobalt", "tangerine", "lime", "lavender", "ink"]),
  show_on_leaderboard: z.boolean(),
});

export function getSafeRedirectPath(input: string | null | undefined): string {
  if (!input || !input.startsWith("/") || input.startsWith("//")) {
    return "/dashboard";
  }
  return input;
}

export function translateSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();

  if (lower.includes("email not confirmed")) {
    return "Email belum diverifikasi. Silakan cek kotak masuk emailmu dan klik tautan verifikasi terlebih dahulu.";
  }
  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi belum sesuai. Periksa kembali atau gunakan Magic Link.";
  }
  if (lower.includes("user already registered")) {
    return "Email ini sudah terdaftar. Silakan masuk atau gunakan fitur lupa kata sandi.";
  }
  if (
    lower.includes("rate limit") ||
    lower.includes("only request this after") ||
    lower.includes("too many requests")
  ) {
    return "Terlalu banyak permintaan dalam waktu singkat. Tunggu beberapa saat lalu coba lagi.";
  }
  if (lower.includes("signups not allowed")) {
    return "Pendaftaran akun baru sedang dinonaktifkan sementara.";
  }
  if (lower.includes("auth session missing")) {
    return "Sesi pemulihan tidak ditemukan atau sudah kedaluwarsa. Ulangi dari tautan email terbaru.";
  }
  if (lower.includes("new password should be different")) {
    return "Kata sandi baru harus berbeda dari kata sandi sebelumnya.";
  }
  if (lower.includes("password should be at least")) {
    return "Kata sandi minimal 8 karakter dengan kombinasi huruf dan angka.";
  }
  if (lower.includes("unable to validate email address") || lower.includes("invalid email")) {
    return "Format alamat email tidak valid. Periksa kembali emailmu.";
  }

  return message;
}
