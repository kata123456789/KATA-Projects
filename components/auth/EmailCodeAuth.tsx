"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { requestEmailCode, signInWithGoogle, verifyEmailCode, type EmailCodeState } from "@/app/actions/auth";
import { useCloseAuthModal } from "./AuthModal";

const RESEND_COOLDOWN_SECONDS = 60;
const initial: EmailCodeState = {};

function Continue({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return <>
    <button type="submit" disabled={disabled || pending} aria-busy={pending} className="code-auth-submit">{pending ? "Please wait…" : "Continue"}</button>
    <span role="status" className="sr-only">{pending ? "Please wait…" : ""}</span>
  </>;
}

function GoogleButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} aria-busy={pending} className="code-auth-secondary">
    <svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
    {pending ? "Opening Google…" : "Continue with Google"}
  </button>;
}

function ResendButton({ secondsLeft }: { secondsLeft: number }) {
  const { pending } = useFormStatus();
  const waiting = secondsLeft > 0;
  return <button type="submit" disabled={pending || waiting} className="code-auth-link">
    {pending ? "Sending…" : waiting ? `Resend the code in ${secondsLeft}s` : "Resend the verification code email"}
  </button>;
}

function ErrorMessage({ state }: { state: EmailCodeState }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (state.error) ref.current?.focus(); }, [state]);
  if (!state.error) return null;
  return <p id="code-auth-error" ref={ref} tabIndex={-1} role="alert" className="code-auth-error">
    {state.error}
    {state.adminPortal && <> <Link href="/admin/login">Go to administrator sign in</Link></>}
  </p>;
}

/** The code step. Keyed by send time, so a resend clears the typed code and any error. */
function CodeForm({ email, next }: { email: string; next: string }) {
  const [state, action] = useActionState(verifyEmailCode, initial);
  const [code, setCode] = useState("");
  return <form action={action} className="code-auth-form" noValidate>
    <input type="hidden" name="next" value={next} />
    <input type="hidden" name="email" value={email} />
    <label htmlFor="code-auth-code" className="sr-only">Verification code</label>
    <input id="code-auth-code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={10} required autoFocus placeholder="Enter the 6 digit code"
      value={code} onChange={event => setCode(event.target.value.replace(/\D/g, ""))}
      aria-invalid={state.field === "code" || undefined} aria-describedby={state.error ? "code-auth-error" : undefined} />
    <ErrorMessage state={state} />
    <Continue disabled={code.length < 6} />
  </form>;
}

/**
 * Passwordless student sign-in and sign-up in one card: email → one-time code
 * (the same email also carries a sign-in link), with optional Google.
 */
export function EmailCodeAuth({ next = "/dashboard", google = false, initialError, variant = "page" }: { next?: string; google?: boolean; initialError?: EmailCodeState; variant?: "page" | "modal" }) {
  const closeModal = useCloseAuthModal();
  // A failed resend keeps the student on the code step with the earlier send time.
  const [requestState, requestAction] = useActionState(async (previous: EmailCodeState, form: FormData) => {
    const result = await requestEmailCode(previous, form);
    // Stamp with the browser clock so the resend countdown ignores server clock skew.
    if (result.email) return { ...result, sentAt: Date.now() };
    return form.get("resend") ? { ...result, email: previous.email, sentAt: previous.sentAt } : result;
  }, initialError ?? initial);
  const [email, setEmail] = useState("");
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const sent = requestState.email && requestState.sentAt && requestState.sentAt !== dismissedAt
    ? { email: requestState.email, at: requestState.sentAt } : null;

  const secondsLeft = sent ? Math.max(0, RESEND_COOLDOWN_SECONDS - Math.floor(Math.max(0, now - sent.at) / 1000)) : 0;
  useEffect(() => {
    if (secondsLeft === 0) return;
    const timer = window.setTimeout(() => setNow(Date.now()), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft, now]);

  const closeIcon = <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>;
  const close = variant === "modal" && closeModal
    ? <button type="button" onClick={closeModal} className="code-auth-close" aria-label="Close">{closeIcon}</button>
    : <Link href="/" className="code-auth-close" aria-label="Close and go to the homepage">{closeIcon}</Link>;

  const card = <section className="code-auth-card" aria-labelledby="code-auth-title">
      {close}
      {!sent ? <>
        <h1 id="code-auth-title">Log in or sign up</h1>
        <form action={requestAction} className="code-auth-form" noValidate>
          <input type="hidden" name="next" value={next} />
          <label htmlFor="code-auth-email">Email</label>
          <input id="code-auth-email" name="email" type="email" inputMode="email" autoComplete="email" required maxLength={254} placeholder="name@email.com"
            value={email} onChange={event => setEmail(event.target.value)}
            aria-invalid={(!requestState.sentAt && requestState.field === "email") || undefined} aria-describedby={!requestState.sentAt && requestState.error ? "code-auth-error" : undefined} />
          {!requestState.sentAt && <ErrorMessage state={requestState} />}
          <Continue disabled={!email.trim()} />
        </form>
        {google && <>
          <p className="code-auth-divider"><span>or</span></p>
          <form action={signInWithGoogle}>
            <input type="hidden" name="next" value={next} />
            <GoogleButton />
          </form>
        </>}
        <p className="code-auth-note">New here? Continuing creates a free student account. See our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy</Link>.</p>
      </> : <>
        <div className="code-auth-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></svg>
        </div>
        <h1 id="code-auth-title">Check your email</h1>
        <p className="code-auth-lede">We have sent a verification code to <strong>{sent.email}</strong>. You can also use the link in the email.</p>
        <CodeForm key={sent.at} email={sent.email} next={next} />
        <div className="code-auth-resend">
          <p>Didn’t get the email?</p>
          <form action={requestAction}>
            <input type="hidden" name="next" value={next} />
            <input type="hidden" name="email" value={sent.email} />
            <input type="hidden" name="resend" value="1" />
            <ResendButton secondsLeft={secondsLeft} />
          </form>
          {requestState.error && <p role="alert" className="code-auth-error">{requestState.error}</p>}
          <button type="button" className="code-auth-link code-auth-muted" onClick={() => setDismissedAt(sent.at)}>Use a different email</button>
        </div>
      </>}
    </section>;

  if (variant === "modal") return card;
  return <div className="code-auth-page">
    <Link href="/" className="auth-logo" aria-label="The Ambition Archive, home">
      <Image src="/logo/black_app_logo.svg" alt="" width={251} height={399} unoptimized loading="eager" />
    </Link>
    {card}
  </div>;
}
