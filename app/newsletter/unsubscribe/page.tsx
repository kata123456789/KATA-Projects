import type { Metadata } from "next";
import Link from "next/link";
import { isUnsubscribeToken } from "@/lib/newsletter";
import { UnsubscribeForm } from "./UnsubscribeForm";

export const metadata: Metadata = { title: "Unsubscribe | The Ambition Archive", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ token?: string | string[] }> };

/** Unsubscribing needs a button press, so link scanners and prefetching can't remove anyone by visiting the link. */
export default async function UnsubscribePage({ searchParams }: Props) {
  const raw = (await searchParams).token;
  const token = Array.isArray(raw) ? raw[0] : raw;
  return <article className="info-page newsletter-unsubscribe">
    <header className="info-intro">
      <p className="info-eyebrow">Newsletter</p>
      <h1>Unsubscribe from the newsletter</h1>
      {isUnsubscribeToken(token)
        ? <p className="info-lead">Press the button to stop receiving newsletter emails from The Ambition Archive.</p>
        : <p className="info-lead">This unsubscribe link is incomplete. Open the link from the bottom of a newsletter email again.</p>}
    </header>
    {isUnsubscribeToken(token) && <UnsubscribeForm token={token} />}
    <nav className="info-actions" aria-label="Related pages"><Link href="/">Back to the archive</Link><Link href="/privacy">Privacy</Link></nav>
  </article>;
}
