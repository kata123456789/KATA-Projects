import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact/ContactForm";
import { CONTACT_TOPICS, type ContactTopic } from "@/lib/validation/contact";

export const metadata: Metadata = {
  title: "Contact us | The Ambition Archive",
  description: "Send a question, a privacy request or a partnership enquiry to The Ambition Archive's administrators.",
};

type Props = { searchParams: Promise<{ topic?: string }> };

const shortcuts = [
  { title: "Find a quick answer", body: "Publishing, review, uploads and your account are covered in the Help Center.", href: "/help", label: "Help Center" },
  { title: "Report a project", body: "Concerned about a specific project? Use Report on its page so we can review it quickly.", href: "/discover", label: "Find the project" },
  { title: "Before you publish", body: "Read what makes a project ready for review, and what to remove first.", href: "/guidelines", label: "Submission guidelines" },
];

export default async function ContactPage({ searchParams }: Props) {
  const requested = (await searchParams).topic;
  const initialTopic = CONTACT_TOPICS.find(topic => topic === requested) as ContactTopic | undefined;
  return <article className="contact-page">
    <div className="contact-layout">
      <div className="contact-aside">
        <header className="info-intro">
          <p className="info-eyebrow">Contact</p>
          <h1>Get in touch</h1>
          <p className="info-lead">Questions about the archive, a request about your data, or an idea for working together? Send us a message and an archive administrator will read it.</p>
        </header>
        <ul className="contact-shortcuts" aria-label="Other ways to get help">
          {shortcuts.map(item => <li key={item.href}>
            <h2>{item.title}</h2>
            <p>{item.body}</p>
            <Link href={item.href}>{item.label}<span aria-hidden="true"> →</span></Link>
          </li>)}
        </ul>
      </div>
      <div className="contact-main">
        <ContactForm initialTopic={initialTopic} />
      </div>
    </div>
  </article>;
}
