"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  LogOut,
  Menu,
  Shield,
  User as UserIcon,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Container } from "./Container";
import { useAuth } from "@/lib/context/AuthContext";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/kursus", label: "Kursus", matchPrefix: "/kursus" },
  { href: "/alfabet", label: "Alfabet", matchPrefix: "/alfabet" },
  { href: "/praktik", label: "Praktik", matchPrefix: "/praktik" },
  { href: "/kuis", label: "Kuis", matchPrefix: "/kuis" },
  { href: "/leaderboard", label: "Peringkat", matchPrefix: "/leaderboard" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, signOut, isConfigured } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (link: (typeof NAV_LINKS)[number]) => {
    if (link.href === "/") return pathname === "/";
    if (link.matchPrefix) return pathname.startsWith(link.matchPrefix);
    return false;
  };

  const handleLogout = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  const isAdmin = profile?.role === "admin";
  const displayName =
    profile?.full_name || user?.email?.split("@")[0] || "Pemelajar";

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-colors duration-300",
        scrolled
          ? "border-b border-ivory-border bg-ivory/95 backdrop-blur-md"
          : "border-b border-transparent bg-ivory/80 backdrop-blur-sm"
      )}
    >
      <Container>
        <div className="flex h-16 items-center justify-between md:h-[72px]">
          {/* Brand Wordmark */}
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus-visible:outline-none"
            aria-label="IsyaratIN Beranda"
          >
            <span className="relative flex h-9 w-9 items-center justify-center rounded-sharp bg-cobalt text-white transition-transform duration-200 group-hover:-translate-y-0.5">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 11V6a2 2 0 0 0-4 0" />
                <path d="M14 10V4a2 2 0 0 0-4 0v6" />
                <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
                <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
              </svg>
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-ink">
              Isyarat<span className="text-cobalt">IN</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            className="hidden items-center gap-1 lg:flex"
            aria-label="Navigasi utama"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "text-cobalt"
                      : "text-ink-secondary hover:text-ink"
                  )}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      className="absolute inset-x-3 -bottom-[1px] h-[2px] bg-cobalt"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                href="/admin"
                className={cn(
                  "inline-flex items-center gap-1 px-3 py-2 text-sm font-medium transition-colors",
                  pathname.startsWith("/admin")
                    ? "text-cobalt"
                    : "text-ink-secondary hover:text-ink"
                )}
              >
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                Admin
              </Link>
            )}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-2.5 lg:flex">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  className={cn(
                    "rounded-sharp px-3 py-2 text-sm font-semibold transition-colors",
                    pathname === "/dashboard"
                      ? "bg-cobalt-soft text-cobalt"
                      : "text-ink-secondary hover:text-ink"
                  )}
                >
                  Dasbor
                </Link>
                <Link
                  href="/profil"
                  className="inline-flex items-center gap-2 rounded-sharp border border-ivory-border bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-cobalt"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-sharp bg-cobalt text-[11px] font-bold text-white">
                    {displayName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-[110px] truncate">{displayName}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-sharp border border-ivory-border bg-white text-ink-secondary transition-colors hover:border-tangerine hover:text-[#C24518]"
                  aria-label="Keluar dari akun"
                  title="Keluar"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/masuk"
                  className="px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
                >
                  Masuk
                </Link>
                <Link
                  href={isConfigured ? "/daftar" : "/dashboard"}
                  className="inline-flex items-center gap-1.5 rounded-sharp bg-cobalt px-4 py-2.5 text-sm font-semibold text-white shadow-tactile-cobalt transition-all hover:bg-cobalt-electric active:translate-y-[1px]"
                >
                  Mulai Belajar
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sharp border border-ivory-border bg-white text-ink lg:hidden"
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </Container>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-ivory-border bg-ivory lg:hidden"
          >
            <Container className="py-5">
              <nav className="flex flex-col gap-1" aria-label="Navigasi seluler">
                {NAV_LINKS.map((link) => {
                  const active = isActive(link);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={cn(
                        "rounded-sharp px-3 py-2.5 text-base font-medium transition-colors",
                        active
                          ? "bg-cobalt-soft text-cobalt"
                          : "text-ink-secondary hover:bg-ivory-deep hover:text-ink"
                      )}
                    >
                      {link.label}
                    </Link>
                  );
                })}
                <Link
                  href="/dashboard"
                  className="rounded-sharp px-3 py-2.5 text-base font-medium text-ink-secondary hover:bg-ivory-deep hover:text-ink"
                >
                  Dasbor Belajar
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="rounded-sharp px-3 py-2.5 text-base font-medium text-cobalt hover:bg-cobalt-soft"
                  >
                    Panel Admin CMS
                  </Link>
                )}
              </nav>

              <div className="mt-4 flex flex-col gap-2.5 border-t border-ivory-border pt-4">
                {user ? (
                  <>
                    <Link
                      href="/profil"
                      className="flex items-center justify-center gap-2 rounded-sharp border border-ivory-border bg-white px-4 py-2.5 text-sm font-semibold text-ink"
                    >
                      <UserIcon className="h-4 w-4" />
                      Profil ({displayName})
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center justify-center gap-2 rounded-sharp bg-ink px-4 py-2.5 text-sm font-semibold text-white"
                    >
                      <LogOut className="h-4 w-4" />
                      Keluar
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/masuk"
                      className="flex items-center justify-center rounded-sharp border border-ivory-border bg-white px-4 py-2.5 text-sm font-semibold text-ink"
                    >
                      Masuk
                    </Link>
                    <Link
                      href="/daftar"
                      className="flex items-center justify-center gap-1.5 rounded-sharp bg-cobalt px-4 py-2.5 text-sm font-semibold text-white"
                    >
                      Daftar & Mulai Belajar
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </>
                )}
              </div>
            </Container>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
