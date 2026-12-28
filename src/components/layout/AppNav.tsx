"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Dumbbell, House, Trophy, User } from "lucide-react";
import { Avatar } from "@/components/profile/Avatar";
import { useAuth } from "@/lib/context/AuthContext";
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
  const { profile } = useAuth();
  const isAt = (...paths: string[]) => paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const atProfile = isAt("/profil", "/admin");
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
              const active = isAt(href, ...also);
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
        <Link
          href="/profil"
          aria-label="Profil"
          title="Profil"
          aria-current={atProfile ? "page" : undefined}
          className={cn("rounded-full p-0.5 ring-2 transition-shadow", atProfile ? "ring-primary" : "ring-transparent hover:ring-line")}
        >
          {profile ? (
            <Avatar name={profile.full_name} seed={profile.avatar_seed} />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary">
              <User className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
