import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export function AuthPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-sm px-5 py-10 sm:px-0 sm:py-16">
      {isSupabaseConfigured() ? (
        <>
          <h1 className="mb-6 text-title">{title}</h1>
          {children}
        </>
      ) : (
        <>
          <h1 className="text-title">Belajar tanpa akun</h1>
          <p className="mt-3 text-ink-soft">
            Akun belum tersedia di sini. Kemajuan belajarmu disimpan di browser ini saja.
          </p>
          <ButtonLink href="/dashboard" className="mt-6 w-full">
            Mulai belajar
          </ButtonLink>
        </>
      )}
    </div>
  );
}

/** The one way out below a form. */
export function AuthLink({ text, href, children }: { text?: string; href: string; children: React.ReactNode }) {
  return (
    <p className="mt-4 flex min-h-11 flex-wrap items-center justify-center gap-x-1.5 text-ink-soft">
      {text}
      <Link href={href} className="inline-flex min-h-11 items-center font-semibold text-primary hover:text-primary-dark">
        {children}
      </Link>
    </p>
  );
}
