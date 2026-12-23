"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { logIn, requestPasswordReset, signInWithGoogle, signUp, updatePassword, type AuthFormState } from "@/app/actions/auth";
import { adminLogIn } from "@/app/actions/admin-auth";

type Mode = "signup" | "login" | "admin-login" | "forgot" | "reset";
const initial: AuthFormState = {};

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <><button type="submit" disabled={pending} aria-busy={pending} className="auth-submit min-h-11 w-full rounded-sm bg-primary px-4 py-2.5 font-medium text-primary-foreground hover:bg-primary-hover">{pending ? "Please wait…" : label}</button><span role="status" className="sr-only">{pending ? `${label} in progress…` : ""}</span></>;
}

function GoogleSubmit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} aria-busy={pending} className="auth-google">
    <svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
    {pending ? "Opening Google…" : label}
  </button>;
}

export function AuthForm({ mode, next = "/dashboard", google = false, initialState }: { mode: Mode; next?: string; google?: boolean; initialState?: AuthFormState }) {
  const action = mode === "signup" ? signUp : mode === "login" ? logIn : mode === "admin-login" ? adminLogIn : mode === "forgot" ? requestPasswordReset : updatePassword;
  const isLogin = mode === "login" || mode === "admin-login";
  const showGoogle = google && (mode === "login" || mode === "signup");
  const [state, formAction] = useActionState(action, initialState ?? initial);
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (state.error) errorRef.current?.focus(); }, [state]);
  const titles = { signup: "Ready to get started?", login: "Log in", "admin-login": "Administrator sign in", forgot: "Reset your password", reset: "Set a new password" };
  const subtitles = {
    signup: "Create an account to share your science project with the archive.",
    login: "Welcome back to the archive.",
    "admin-login": "Archive administration only. Students log in on the main site.",
    forgot: "Enter your email and we’ll send a reset link if an account exists.",
    reset: "Choose a new password for your account.",
  };
  const showEmail = mode !== "reset";
  const showPassword = mode !== "forgot";
  const showConfirm = mode === "signup" || mode === "reset";

  return <div className="auth-split">
    <Link href="/" className="auth-logo" aria-label="The Ambition Archive, home">
      <Image src="/logo/black_app_logo.svg" alt="" width={251} height={399} unoptimized loading="eager" />
    </Link>
    <div className="auth-shell">
    <h1>{titles[mode]}</h1>
    <p className="auth-subtitle">{subtitles[mode]}</p>
    {showGoogle && <>
      <form action={signInWithGoogle} className="mt-8">
        <input type="hidden" name="next" value={next} />
        <GoogleSubmit label={mode === "signup" ? "Sign up with Google" : "Continue with Google"} />
      </form>
      <p className="auth-divider"><span>or use your email</span></p>
    </>}
    <form action={formAction} className="auth-form mt-8 space-y-5" noValidate>
      {(mode === "signup" || isLogin) && <input type="hidden" name="next" value={next} />}
      {showEmail && <div><label htmlFor="auth-email" className="mb-2 block text-sm font-medium">Email</label><input id="auth-email" name="email" type="email" autoComplete="email" required maxLength={254} aria-invalid={state.field === "email" || undefined} aria-describedby={state.field === "email" ? "auth-error" : undefined} className="min-h-12 w-full rounded-md border border-border bg-surface-subtle px-3 outline-none focus-visible:outline-2 focus-visible:outline-focus" /></div>}
      {showPassword && <div><div className="mb-2 flex flex-wrap items-center justify-between gap-x-3"><label htmlFor="auth-password" className="text-sm font-medium">{mode === "reset" ? "New password" : "Password"}</label>{isLogin && <Link href="/forgot-password" className="inline-flex min-h-11 items-center text-sm underline underline-offset-2">Forgot password?</Link>}</div><input id="auth-password" name="password" type="password" autoComplete={isLogin ? "current-password" : "new-password"} required minLength={isLogin ? undefined : 8} maxLength={128} aria-invalid={state.field === "password" || undefined} aria-describedby={[!isLogin ? "auth-password-hint" : null, state.field === "password" ? "auth-error" : null].filter(Boolean).join(" ") || undefined} className="min-h-12 w-full rounded-md border border-border bg-surface-subtle px-3 outline-none focus-visible:outline-2 focus-visible:outline-focus" />{!isLogin && <p id="auth-password-hint" className="mt-1 text-xs text-muted-foreground">Use at least 8 characters.</p>}</div>}
      {showConfirm && <div><label htmlFor="auth-confirm" className="mb-2 block text-sm font-medium">Confirm password</label><input id="auth-confirm" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} aria-invalid={state.field === "confirmPassword" || undefined} aria-describedby={state.field === "confirmPassword" ? "auth-error" : undefined} className="min-h-12 w-full rounded-md border border-border bg-surface-subtle px-3 outline-none focus-visible:outline-2 focus-visible:outline-focus" /></div>}
      {state.error && <p id="auth-error" ref={errorRef} tabIndex={-1} role="alert" className="rounded-md bg-danger-surface px-3 py-2 text-sm text-danger">{state.error}{mode === "reset" && state.error.includes("expired") && <> <Link href="/forgot-password" className="underline underline-offset-2">Request a new reset link</Link></>}{state.adminPortal && <> <Link href="/admin/login" className="underline underline-offset-2">Go to administrator sign in</Link></>}</p>}
      {state.success && <p role="status" className="rounded-md bg-surface-subtle px-3 py-2 text-sm">{state.success}</p>}
      <Submit label={mode === "signup" ? "Create account" : isLogin ? "Log in" : mode === "forgot" ? "Send reset link" : "Update password"} />
    </form>
    <p className="mt-7 text-center text-sm text-muted-foreground">{mode === "signup" ? <>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-2">Log in</Link></> : mode === "login" ? <>New to the archive? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-2">Create an account</Link></> : mode === "admin-login" ? <>Not an administrator? <Link href="/login" className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-2">Log in to the archive</Link></> : <Link href="/login" className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-2">Back to log in</Link>}</p>
  </div>
  <div className="auth-panel" aria-hidden="true">
    <Image src="/design/hero-earth-africa.png" alt="" width={343} height={384} className="auth-panel-art auth-panel-earth" />
    <Image src="/design/hero-satellite-cutout.png" alt="" width={381} height={481} className="auth-panel-art auth-panel-satellite" />
    <p className="auth-panel-script">Curiosity<br />Creates<br />Ideas</p>
    <p className="auth-panel-caption">The Ambition Archive · Student science projects from Zimbabwe</p>
  </div>
  </div>;
}
