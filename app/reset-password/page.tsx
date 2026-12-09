import Link from "next/link";
import { AuthForm } from "@/components/auth/AuthForm";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (error || !process.env.NEXT_PUBLIC_SUPABASE_URL) return <Expired />;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return <Expired />;
  return <AuthForm mode="reset" />;
}

function Expired() {
  return <div className="mx-auto max-w-[440px] px-5 py-24"><h1 className="text-3xl font-semibold">Reset link unavailable</h1><p className="mt-3 text-muted-foreground">This link has expired or is invalid. Request a new password reset email.</p><Link href="/forgot-password" className="mt-7 inline-flex min-h-11 items-center rounded-sm bg-primary px-5 text-primary-foreground">Request a new link</Link></div>;
}
