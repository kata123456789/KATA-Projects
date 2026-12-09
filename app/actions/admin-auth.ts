"use server";

import { redirect } from "next/navigation";
import { createAdminSessionClient } from "@/lib/supabase/admin-session";
import { safeAdminReturnPath } from "@/lib/auth/return-path";
import type { AuthFormState } from "./auth";

const GENERIC_ERROR = "Could not sign in. Check your details, then try again.";

export async function adminLogIn(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const rawEmail = form.get("email");
  const password = form.get("password");
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address.", field: "email" };
  if (typeof password !== "string" || !password || password.length > 128) return { error: "Enter your password.", field: "password" };

  const supabase = await createAdminSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: GENERIC_ERROR };

  // Only active administrators may hold an admin session. Anyone else is signed
  // straight back out of this cookie and receives the same generic error.
  const { data: profile, error: profileError } = await supabase.from("profiles")
    .select("role,account_status").eq("id", data.user.id).maybeSingle();
  if (profileError || profile?.role !== "admin" || profile.account_status !== "active") {
    await supabase.auth.signOut({ scope: "local" });
    return { error: GENERIC_ERROR };
  }
  redirect(safeAdminReturnPath(form.get("next")));
}

export async function adminLogOut() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    const supabase = await createAdminSessionClient();
    // Local scope ends only this admin session, never the user's other sessions.
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw new Error("Unable to sign out. Please try again.");
  }
  redirect("/admin/login");
}
