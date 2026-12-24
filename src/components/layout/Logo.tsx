import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="inline-flex min-h-11 items-center text-xl font-extrabold tracking-tight">
      Isyarat<span className="text-primary">IN</span>
    </Link>
  );
}
