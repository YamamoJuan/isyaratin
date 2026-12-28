"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { User } from "lucide-react";
import { Avatar } from "@/components/profile/Avatar";
import { ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/lib/context/AuthContext";
import { cn } from "@/lib/utils";

/** The learner's avatar in the corner of a page, leading to the profile. */
export function ProfileLink() {
  const pathname = usePathname();
  const { profile } = useAuth();
  const active = ["/profil", "/admin"].some((path) => pathname === path || pathname.startsWith(`${path}/`));
  return (
    <Link
      href="/profil"
      aria-label="Profil"
      title="Profil"
      aria-current={active ? "page" : undefined}
      className={cn("rounded-full p-0.5 ring-2 transition-shadow", active ? "ring-primary" : "ring-transparent hover:ring-line")}
    >
      {profile ? (
        <Avatar name={profile.full_name} seed={profile.avatar_seed} />
      ) : (
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary">
          <User className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
    </Link>
  );
}

/** For pages that visitors see too: a way in, or the avatar of who is signed in. */
export function SignInOrProfile() {
  const { user, loading } = useAuth();
  if (user) return <ProfileLink />;
  // Keeps its place while the session is checked, so a signed-in learner never sees "Masuk".
  return (
    <ButtonLink href="/masuk" variant="secondary" className={cn(loading && "invisible")}>
      Masuk
    </ButtonLink>
  );
}
