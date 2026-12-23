"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeReturnPath } from "@/lib/auth/return-path";
import { googleSignInEnabled, LOGIN_ERROR_MESSAGES } from "@/lib/auth/google";
import { admitStudentSession } from "@/lib/auth/student-gate";

export type AuthFormState = { error?: string; success?: string; field?: "email" | "password" | "confirmPassword"; adminPortal?: boolean };

function emailFrom(form: FormData) {
  const email = form.get("email");
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return null;
  return email.trim().toLowerCase();
}

function passwordFrom(form: FormData) {
  const password = form.get("password");
  return typeof password === "string" && password.length >= 8 && password.length <= 128 ? password : null;
}

async function siteOrigin() {
  const configured = process.env.APP_URL;
  if (configured) return new URL(configured).origin;
  if (process.env.NODE_ENV !== "development") throw new Error("APP_URL must be configured for email links.");
  const origin = (await headers()).get("origin");
  if (origin) {
    const parsed = new URL(origin);
    if (parsed.protocol === "https:" || (parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname))) return parsed.origin;
  }
  throw new Error("APP_URL must be configured for email links.");
}

export async function signUp(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = emailFrom(form);
  const password = passwordFrom(form);
  if (!email) return { error: "Enter a valid email address.", field: "email" };
  if (!password) return { error: "Use a password with 8 to 128 characters.", field: "password" };
  if (form.get("confirmPassword") !== password) return { error: "Passwords do not match.", field: "confirmPassword" };
  const next = safeReturnPath(form.get("next"));
  const supabase = await createSupabaseServerClient();
  let hasSession = false;
  try {
    const origin = await siteOrigin();
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` } });
    if (error) {
      if (error.code === "weak_password") return { error: "Choose a stronger password." };
      return { error: "Unable to create an account right now. Please try again." };
    }
    hasSession = !!data.session;
  } catch {
    return { error: "Unable to create an account right now. Please try again." };
  }
  if (hasSession) redirect(next);
  return { success: "If this address can be registered, check your email for a confirmation link. You can then log in." };
}

export async function logIn(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = emailFrom(form);
  const password = form.get("password");
  if (!email || typeof password !== "string" || !password) return { error: "Enter your email and password.", field: !email ? "email" : "password" };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Could not log in. Check your details or confirm your email, then try again." };
  // Administrators never hold a student session; they use the separate admin portal.
  const refusal = await admitStudentSession(supabase, data.user.id);
  if (refusal) return { error: LOGIN_ERROR_MESSAGES[refusal], adminPortal: refusal === "admin" || undefined };
  redirect(safeReturnPath(form.get("next")));
}

/**
 * Starts Google OAuth (PKCE). The code verifier is stored in the student cookie
 * jar; /auth/callback exchanges the code and applies the same student gate.
 */
export async function signInWithGoogle(form: FormData) {
  const next = safeReturnPath(form.get("next"));
  let providerUrl: string | null = null;
  if (googleSignInEnabled()) {
    try {
      const origin = await siteOrigin();
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/auth/callback?flow=oauth&next=${encodeURIComponent(next)}`,
          queryParams: { prompt: "select_account" },
        },
      });
      if (!error && data.url) providerUrl = data.url;
    } catch {
      // Fall through to the generic Google error on /login.
    }
  }
  redirect(providerUrl ?? `/login?error=google&next=${encodeURIComponent(next)}`);
}

export async function requestPasswordReset(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = emailFrom(form);
  if (!email) return { error: "Enter a valid email address.", field: "email" };
  try {
    const origin = await siteOrigin();
    const supabase = await createSupabaseServerClient();
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/reset-password` });
  } catch {
    // Avoid disclosing whether an account exists or a reset email was sent.
  }
  return { success: "If an account exists for that address, a password reset link will arrive by email." };
}

export async function updatePassword(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const password = passwordFrom(form);
  if (!password) return { error: "Use a password with 8 to 128 characters.", field: "password" };
  if (form.get("confirmPassword") !== password) return { error: "Passwords do not match.", field: "confirmPassword" };
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { error: "This reset link has expired or is invalid. Request a new one." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Unable to update your password. Request a new link and try again." };
  await supabase.auth.signOut();
  return { success: "Password updated. You can now log in with your new password." };
}

export async function logOut() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error("Unable to log out. Please try again.");
  }
  redirect("/login");
}
