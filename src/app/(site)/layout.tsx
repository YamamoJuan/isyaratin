import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { ButtonLink } from "@/components/ui/Button";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-2 lg:px-0">
        <Logo />
        <ButtonLink href="/masuk" variant="quiet" className="-mr-5">
          Masuk
        </ButtonLink>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4 text-sm text-ink-soft lg:px-0">
        <p>IsyaratIN, belajar dari bentuk tangan</p>
        <Link href="/alfabet" className="inline-flex min-h-11 items-center font-semibold hover:text-ink">
          Alfabet
        </Link>
      </footer>
    </div>
  );
}
