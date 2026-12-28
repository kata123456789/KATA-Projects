"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CONTACT_LIMITS, CONTACT_TOPICS, CONTACT_TOPIC_LABELS, parseContactMessage, type ContactFieldErrors, type ContactTopic } from "@/lib/validation/contact";

type Values = { name: string; email: string; topic: ContactTopic | ""; message: string };
const empty: Values = { name: "", email: "", topic: "", message: "" };
const order = ["name", "email", "topic", "message"] as const;

export function ContactForm({ initialTopic }: { initialTopic?: ContactTopic }) {
  const [values, setValues] = useState<Values>({ ...empty, topic: initialTopic ?? "" });
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<ContactFieldErrors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const success = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (sent) success.current?.focus(); }, [sent]);

  function update<K extends keyof Values>(key: K, value: Values[K]) {
    setValues(current => ({ ...current, [key]: value }));
    if (errors[key]) setErrors(current => ({ ...current, [key]: undefined }));
  }

  function focusFirstError(fields: ContactFieldErrors) {
    const first = order.find(key => fields[key]);
    if (first) form.current?.querySelector<HTMLElement>(`#contact-${first}`)?.focus();
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFormError("");
    const local = parseContactMessage({ ...values, website });
    if ("error" in local) { setErrors(local.fields); focusFirstError(local.fields); if (!Object.keys(local.fields).length) setFormError(local.error); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, website }),
      });
      const result = await response.json().catch(() => ({})) as { ok?: boolean; error?: string; fields?: ContactFieldErrors };
      if (!response.ok || !result.ok) {
        const fields = result.fields ?? {};
        setErrors(fields); focusFirstError(fields);
        setFormError(result.error ?? "Your message couldn't be sent. Please try again.");
        return;
      }
      setSent(true);
    } catch {
      setFormError("Your message couldn't be sent. Check your connection and try again.");
    } finally { setBusy(false); }
  }

  if (sent) return <div className="contact-card contact-sent" role="status">
    <span className="contact-sent-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
    </span>
    <h2 ref={success} tabIndex={-1}>Message sent</h2>
    <p>Thanks, {values.name.split(" ")[0]}. An archive administrator will read your message and reply to <strong>{values.email}</strong> if it needs a response.</p>
    <div className="contact-sent-actions">
      <button type="button" onClick={() => { setValues(empty); setErrors({}); setSent(false); }}>Send another message</button>
      <Link href="/discover">Explore projects</Link>
    </div>
  </div>;

  const describe = (key: keyof ContactFieldErrors, hint?: string) => [hint, errors[key] ? `contact-${key}-error` : null].filter(Boolean).join(" ") || undefined;
  const remaining = CONTACT_LIMITS.messageMax - values.message.length;

  return <form ref={form} className="contact-card contact-form" onSubmit={submit} noValidate aria-describedby={formError ? "contact-form-error" : undefined}>
    <div className="contact-form-row">
      <div className="contact-field">
        <label htmlFor="contact-name">Your name</label>
        <input id="contact-name" name="name" type="text" autoComplete="name" maxLength={CONTACT_LIMITS.name} value={values.name}
          onChange={event => update("name", event.target.value)} disabled={busy} required
          aria-invalid={errors.name ? true : undefined} aria-describedby={describe("name")} />
        {errors.name && <p id="contact-name-error" className="contact-field-error">{errors.name}</p>}
      </div>
      <div className="contact-field">
        <label htmlFor="contact-email">Email address</label>
        <input id="contact-email" name="email" type="email" autoComplete="email" inputMode="email" maxLength={CONTACT_LIMITS.email} value={values.email}
          onChange={event => update("email", event.target.value)} disabled={busy} required
          aria-invalid={errors.email ? true : undefined} aria-describedby={describe("email", "contact-email-hint")} />
        <p id="contact-email-hint" className="contact-field-hint">We&apos;ll only use this to reply to you.</p>
        {errors.email && <p id="contact-email-error" className="contact-field-error">{errors.email}</p>}
      </div>
    </div>
    <div className="contact-field">
      <label htmlFor="contact-topic">Topic</label>
      <div className="contact-select">
        <select id="contact-topic" name="topic" value={values.topic} onChange={event => update("topic", event.target.value as ContactTopic | "")} disabled={busy} required
          aria-invalid={errors.topic ? true : undefined} aria-describedby={describe("topic")}>
          <option value="">Choose a topic</option>
          {CONTACT_TOPICS.map(topic => <option key={topic} value={topic}>{CONTACT_TOPIC_LABELS[topic]}</option>)}
        </select>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
      </div>
      {errors.topic && <p id="contact-topic-error" className="contact-field-error">{errors.topic}</p>}
    </div>
    <div className="contact-field">
      <label htmlFor="contact-message">Message</label>
      <textarea id="contact-message" name="message" rows={7} maxLength={CONTACT_LIMITS.messageMax} value={values.message}
        onChange={event => update("message", event.target.value)} disabled={busy} required
        aria-invalid={errors.message ? true : undefined} aria-describedby={describe("message", "contact-message-hint")} />
      <div className="contact-field-meta">
        <p id="contact-message-hint" className="contact-field-hint">Please don&apos;t include passwords, ID numbers or other private details.</p>
        <span className="contact-count" aria-hidden={remaining > 200 ? true : undefined}>{remaining > 200 ? `${values.message.length} / ${CONTACT_LIMITS.messageMax.toLocaleString("en")}` : `${remaining} characters left`}</span>
      </div>
      {errors.message && <p id="contact-message-error" className="contact-field-error">{errors.message}</p>}
    </div>
    <div className="report-honeypot" aria-hidden="true">
      <label htmlFor="contact-website">Website</label>
      <input id="contact-website" type="text" autoComplete="off" tabIndex={-1} value={website} onChange={event => setWebsite(event.target.value)} />
    </div>
    {formError && <p id="contact-form-error" role="alert" className="contact-form-error">{formError}</p>}
    <div className="contact-form-footer">
      <p>By sending, you agree that we can use your name and email to reply. Read our <Link href="/privacy">Privacy</Link> page.</p>
      <button type="submit" className="contact-submit" disabled={busy} aria-busy={busy || undefined}>
        {busy && <span aria-hidden="true" className="contact-spinner" />}
        {busy ? "Sending…" : "Send message"}
      </button>
    </div>
  </form>;
}
