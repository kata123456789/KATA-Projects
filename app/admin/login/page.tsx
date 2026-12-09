import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { getAdminAccess } from "@/lib/auth/admin";
import { safeAdminReturnPath } from "@/lib/auth/return-path";

export const metadata: Metadata = { title: "Administrator Sign In | Zim Science Projects Archive", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeAdminReturnPath((await searchParams).next);
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    if ((await getAdminAccess()).kind === "admin") redirect(next);
  }
  return <AuthForm mode="admin-login" next={next} />;
}
