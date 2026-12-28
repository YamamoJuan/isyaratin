"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Dumbbell, House, Trophy } from "lucide-react";
import { ProfileLink } from "@/components/profile/ProfileLink";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", label: "Beranda", icon: House, also: [] },
  { href: "/kursus", label: "Kursus", icon: BookOpen, also: ["/alfabet", "/ujian"] },
  { href: "/kuis", label: "Latihan", icon: Dumbbell, also: ["/praktik"] },
  { href: "/leaderboard", label: "Peringkat", icon: Trophy, also: [] },
];

/** A bar on top with the profile in its corner, and on phones the same four links at the bottom, within reach of the thumb. */
export function AppNav() {
  const pathname = usePathname();
  return (
    <header className="border-line sm:border-b sm:bg-card">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-5 pt-2 sm:py-2">
        <Logo />
        <nav
          aria-label="Menu utama"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] sm:static sm:ml-auto sm:mr-3 sm:border-0 sm:bg-transparent sm:pb-0"
        >
          <ul className="flex justify-around sm:gap-1">
            {LINKS.map(({ href, label, icon: Icon, also }) => {
              const active = [href, ...also].some((path) => pathname === path || pathname.startsWith(`${path}/`));
              return (
                <li key={href} className="flex-1 sm:flex-none">
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-14 flex-col items-center justify-center gap-0.5 text-sm font-semibold transition-colors sm:min-h-11 sm:rounded-xl sm:px-4 sm:text-base",
                      active ? "text-primary sm:bg-primary-soft" : "text-ink-soft hover:text-ink"
                    )}
                  >
                    <Icon className="h-6 w-6 sm:hidden" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <ProfileLink />
      </div>
    </header>
  );
}
