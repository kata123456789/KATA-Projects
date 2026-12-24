import type { Metadata } from "next";
import Link from "next/link";
import { googleSignInEnabled } from "@/lib/auth/google";
import { newsletterEnabled } from "@/lib/newsletter";

export const metadata: Metadata = {
  title: "Privacy draft | The Ambition Archive",
  description: "A review-required draft describing current archive data use. Owner and legal review is required before public launch.",
  robots: { index: false, follow: false },
};

export default function PrivacyPage() {
  return <article className="info-page">
    <header className="info-intro">
      <p className="info-eyebrow">Policy draft</p>
      <h1>Privacy</h1>
      <p className="info-lead">This page describes the current product in plain language. It is not a final privacy policy.</p>
      <p className="info-review-notice"><strong>Owner and legal review required before public launch.</strong> The operator identity, contact route, service providers, retention and deletion practices, and applicable rights process still need confirmation.</p>
    </header>
    <section className="info-section" aria-labelledby="privacy-account">
      <h2 id="privacy-account">Account and project information</h2>
      <p>Student accounts sign in with an email address: each login sends a one-time code and sign-in link to it, and there is no password. Administrator accounts use an email address and password.{googleSignInEnabled() && " A student can instead sign in with Google; Google then shares the account’s email address, name and profile picture with the archive’s authentication provider, and the archive does not receive the Google password."} A display name is optional. The archive stores drafts, submitted research, uploaded media, review decisions and saved-project choices to provide those features. A chosen author byline appears with an approved published project; changing a profile name does not rewrite an older approved byline.</p>
    </section>
    {newsletterEnabled() && <section className="info-section" aria-labelledby="privacy-newsletter">
      <h2 id="privacy-newsletter">Newsletter</h2>
      <p>If you sign up on the homepage, the archive stores your email address and the date you signed up, and uses them only to email you new guides and opportunities. You do not need an account. Every newsletter email has an unsubscribe link; using it deletes your address from the list. To limit abuse, the archive keeps an hourly count of sign-up attempts per connection, stored as a one-way code rather than your internet address, and deletes those counts after 48 hours.</p>
    </section>}
    <section className="info-section" aria-labelledby="privacy-public">
      <h2 id="privacy-public">What becomes public</h2>
      <p>Visitors can read only a project&apos;s currently approved published version and its approved media. Drafts and versions waiting for review are not public. Before submitting, remove personal information from text, photos and PDFs. A public author byline and any details left in approved project content can be seen by visitors.</p>
    </section>
    <section className="info-section" aria-labelledby="privacy-controls">
      <h2 id="privacy-controls">Requests and review</h2>
      <p>The settings page lets a signed-in account change its optional display name. It does not offer automated account deletion. The owner must publish a working contact and request process, including how account and project removal requests are handled, before launch. The final policy must also explain relevant technical processing and any retention periods after those facts are confirmed.</p>
    </section>
    <nav className="info-actions" aria-label="Privacy related pages"><Link href="/terms">Read terms draft</Link><Link href="/guidelines">Submission guidelines</Link></nav>
  </article>;
}
