import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudentAreaShell } from "@/components/layout/StudentAreaNav";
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
    return <StudentAreaShell current="/settings" displayName="" title="Account Settings" description="Manage your public name and sign-in details.">
      <p role="alert">Your account settings are unavailable. Please contact the archive team.</p>
    </StudentAreaShell>;
  }

  return <StudentAreaShell current="/settings" displayName={profile.display_name ?? ""} title="Account Settings" description="Manage your public name and sign-in details.">
    <AccountSettingsForm displayName={profile.display_name ?? ""} email={user.email ?? ""} />
  </StudentAreaShell>;
}
