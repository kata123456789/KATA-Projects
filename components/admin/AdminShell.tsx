import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { adminLogOut } from "@/app/actions/admin-auth";
import { AdminNav } from "./AdminNav";

/**
 * The admin portal's own chrome. It replaces the public site header/footer and
 * carries no student features (search, Publish, saved projects, account menu).
 * Presentation only: every admin page and API route authorizes on its own.
 */
export function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  return <div className="admin-shell">
    <header className="admin-shell-bar">
      <Link href="/admin/reviews" className="admin-shell-brand" aria-label="Archive administration, review queue">
        <Image src="/logo/black_app_logo.svg" alt="" width={251} height={399} unoptimized loading="eager" className="h-9 w-auto" />
        <span>Archive administration</span>
      </Link>
      <div className="admin-shell-actions">
        {email && <span className="admin-shell-account" title={email}>{email}</span>}
        <Link href="/" className="admin-shell-link" target="_blank" rel="noopener">View public site</Link>
        <form action={adminLogOut}><button type="submit" className="admin-shell-logout">Sign out</button></form>
      </div>
    </header>
    <AdminNav />
    {children}
  </div>;
}
