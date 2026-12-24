import { AppNav } from "@/components/layout/AppNav";

export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppNav />
      <main className="pb-24 sm:pb-12">{children}</main>
    </>
  );
}
