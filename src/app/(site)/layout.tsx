import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { ButtonLink } from "@/components/ui/Button";

const LINKS = [
  { href: "/#cara", label: "Cara belajar" },
  { href: "/kursus", label: "Kursus" },
  { href: "/alfabet", label: "Alfabet" },
];

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const links = LINKS.map(({ href, label }) => (
    <Link key={href} href={href} className="inline-flex min-h-11 items-center font-semibold text-ink-soft hover:text-ink">
      {label}
    </Link>
  ));
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-3 lg:px-0">
        <Logo />
        <div className="flex items-center gap-6">
          <nav aria-label="Menu" className="hidden gap-6 sm:flex">
            {links}
          </nav>
          <ButtonLink href="/masuk" variant="secondary">
            Masuk
          </ButtonLink>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-6 text-sm lg:px-0">
          <p className="text-ink-soft">IsyaratIN, tempat belajar BISINDO</p>
          <nav aria-label="Menu bawah" className="flex flex-wrap gap-x-6">
            {links}
          </nav>
        </div>
      </footer>
    </div>
  );
}
