import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/context/AuthContext";
import { LearningProvider } from "@/lib/context/LearningContext";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "IsyaratIN — Belajar BISINDO secara Interaktif dalam 3D",
  description:
    "Platform pembelajaran Bahasa Isyarat Indonesia (BISINDO) dengan autentikasi aman, kurikulum terstruktur, pelacakan progres persisten, dan visualisasi tangan 3D interaktif.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen font-sans text-ink antialiased">
        <AuthProvider>
          <LearningProvider>
            <div className="flex min-h-screen flex-col">
              <Navbar />
              <main className="flex-1">{children}</main>
              <Footer />
            </div>
          </LearningProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
