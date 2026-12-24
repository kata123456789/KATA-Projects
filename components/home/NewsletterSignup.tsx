"use client";

import { useActionState } from "react";
import Link from "next/link";
import { subscribeToNewsletter, type NewsletterState } from "@/app/actions/newsletter";

const initial: NewsletterState = { status: "idle" };

/** Homepage newsletter sign-up. Shown only when NEWSLETTER_ENABLED is true. */
export function NewsletterSignup() {
  const [state, action, pending] = useActionState(subscribeToNewsletter, initial);
  const done = state.status === "success";
  return <section className="home-newsletter" aria-labelledby="home-newsletter-title">
    <div className="home-newsletter-copy">
      <h2 id="home-newsletter-title">Get new guides and opportunities by email</h2>
      <p>An occasional email when the archive team publishes new research guides and competitions you can enter.</p>
    </div>
    {done
      ? <p className="home-newsletter-done" role="status">{state.message}</p>
      : <form action={action} className="home-newsletter-form" noValidate>
        <div className="home-newsletter-row">
          <label htmlFor="newsletter-email" className="sr-only">Email address</label>
          <input id="newsletter-email" name="email" type="email" autoComplete="email" inputMode="email" maxLength={254} required
            placeholder="Your email address" aria-invalid={state.status === "error" || undefined}
            aria-describedby={state.status === "error" ? "newsletter-error newsletter-note" : "newsletter-note"} />
          {/* Off-screen trap field for bots; hidden from people and assistive technology. */}
          <div className="home-newsletter-trap" aria-hidden="true">
            <label htmlFor="newsletter-website">Leave this empty</label>
            <input id="newsletter-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <button type="submit" className="blog-green-button" disabled={pending}>{pending ? "Signing up…" : "Sign up"}</button>
        </div>
        {state.status === "error" && <p id="newsletter-error" className="home-newsletter-error" role="alert">{state.message}</p>}
        <p id="newsletter-note" className="home-newsletter-note">Every email has an unsubscribe link. See our <Link href="/privacy">privacy page</Link>.</p>
      </form>}
  </section>;
}
