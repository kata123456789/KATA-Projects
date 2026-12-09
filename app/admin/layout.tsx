import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminAccess } from "@/lib/auth/admin";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Show the admin chrome only to a signed-in administrator. The sign-in page
  // (and any non-admin request that reaches here) renders without it. Each page
  // still performs its own authorization check.
  let email: string | null = null;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    try {
      const access = await getAdminAccess();
      if (access.kind === "admin") email = access.email;
    } catch {
      email = null;
    }
  }
  if (email === null) return children;
  return <AdminShell email={email}>{children}</AdminShell>;
}
