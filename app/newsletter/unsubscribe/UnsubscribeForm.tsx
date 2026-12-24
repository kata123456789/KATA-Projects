"use client";

import { useActionState } from "react";
import { unsubscribeFromNewsletter, type UnsubscribeState } from "@/app/actions/newsletter";

const initial: UnsubscribeState = { status: "idle" };

export function UnsubscribeForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(unsubscribeFromNewsletter, initial);
  if (state.status === "done") return <p className="newsletter-unsubscribe-done" role="status">{state.message}</p>;
  return <form action={action} className="newsletter-unsubscribe-form">
    <input type="hidden" name="token" value={token} />
    <button type="submit" className="home-primary-button" disabled={pending}>{pending ? "Unsubscribing…" : "Unsubscribe"}</button>
    {state.status === "error" && <p className="home-newsletter-error" role="alert">{state.message}</p>}
  </form>;
}
