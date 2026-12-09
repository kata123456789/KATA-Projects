import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountSettingsForm } from "@/components/auth/AccountSettingsForm";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account Settings | Zim Science Projects Archive", robots: { index: false } };

export default async function SettingsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=/settings");

  const { data: profile, error: profileError } = await supabase.from("profiles")
    .select("display_name, account_status").eq("id", user.id).maybeSingle();
  if (profileError || !profile || profile.account_status !== "active") {
    return <div className="settings-page"><h1>Account Settings</h1><p role="alert">Your account settings are unavailable. Please contact the archive team.</p></div>;
  }

  return <div className="settings-page">
    <header className="settings-intro">
      <h1>Account Settings</h1>
      <p>Manage your public name and sign-in details.</p>
    </header>
    <nav className="dashboard-section-tabs settings-tabs" aria-label="Student area">
      <Link href="/dashboard">My Projects</Link>
      <Link href="/dashboard/saved">Saved Projects</Link>
      <Link href="/settings" aria-current="page">Settings</Link>
    </nav>
    <AccountSettingsForm displayName={profile.display_name ?? ""} email={user.email ?? ""} />
  </div>;
}
