import Link from "next/link";
import type { ReactNode } from "react";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[var(--border)] bg-white">
        <div className="mx-auto flex h-18 max-w-[1512px] items-center px-5 sm:px-8 lg:px-12">
          <Link className="text-sm font-semibold tracking-tight sm:text-base" href="/">
            Zim Science Projects Archive
          </Link>
        </div>
      </header>
      <main className="flex-1" id="main-content">
        {children}
      </main>
      <footer className="border-t border-[var(--border)] px-5 py-6 text-center text-sm text-[var(--muted-foreground)]">
        Zim Science Projects Archive
      </footer>
    </div>
  );
}
