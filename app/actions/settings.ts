"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SettingsState = { error?: string; success?: string; displayName?: string };

function publicName(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return { error: "Enter a display name or leave it blank." };
  if (/[\p{Cc}\p{Cf}]/u.test(value)) return { error: "Use at most 60 visible characters on one line." };
  const name = value.trim().replace(/\s+/g, " ");
  if (Array.from(name).length > 60) {
    return { error: "Use at most 60 visible characters on one line." };
  }
  return { value: name || null };
}

export async function saveDisplayName(_previous: SettingsState, form: FormData): Promise<SettingsState> {
  const parsed = publicName(form.get("displayName"));
  if (parsed.error) return { error: parsed.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return { error: "Your session has expired. Log in and try again." };
    const { data: profile, error: profileError } = await supabase.from("profiles")
      .select("account_status").eq("id", user.id).maybeSingle();
    if (profileError || !profile || profile.account_status !== "active") return { error: "Account settings are unavailable." };

    // Authenticated users have an UPDATE grant for this column alone.
    const { data, error } = await supabase.from("profiles")
      .update({ display_name: parsed.value }).eq("id", user.id)
      .select("display_name").single();
    if (error || !data) return { error: "Could not save your display name. Please try again." };
    return { success: "Display name saved. Existing published bylines stay as approved.", displayName: data.display_name ?? "" };
  } catch {
    return { error: "Could not save your display name. Please try again." };
  }
}
