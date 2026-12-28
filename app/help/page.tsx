import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { googleSignInEnabled } from "@/lib/auth/google";

export const metadata: Metadata = {
  title: "Help and FAQ | The Ambition Archive",
  description: "Answers to common questions about publishing a student science project, the review process, media uploads, saved projects and your account.",
};

type Question = { q: string; a: ReactNode };
type Group = { id: string; title: string; questions: Question[] };

/** Answers describe the archive as it actually behaves; keep them in step with the editor, review and media rules. */
const groups: Group[] = [
  { id: "help-publishing", title: "Publishing a project", questions: [
    { q: "Who can publish a project?", a: <p>Any student with an account can create a project. Log in or sign up with your email address, then choose <strong>Publish</strong> in the header. Read the <Link href="/guidelines">submission guidelines</Link> before you begin.</p> },
    { q: "What do I need before I start?", a: <>
      <p>The editor has four steps: Overview, Research, Media and Review. It helps to have these ready:</p>
      <ul>
        <li>A title, category, completion year and a short summary.</li>
        <li>Your problem statement, objectives, methodology, results and conclusion.</li>
        <li>Photos of your apparatus, process or results, and optionally your PDF report.</li>
      </ul>
    </> },
    { q: "Can I save my work and come back later?", a: <p>Yes. Your project stays a private draft until you submit it, and you can find it under <strong>My projects</strong> in your dashboard.</p> },
    { q: "Can I see how my project will look before submitting?", a: <p>Yes. Open the preview from your project to see the page as readers would see it. Nobody else can see a draft or its files.</p> },
  ] },
  { id: "help-review", title: "Review and publication", questions: [
    { q: "Does submitting make my project public?", a: <p>No. Submitting sends that version to an administrator for review. It only appears in the archive once a reviewer approves it.</p> },
    { q: "What do the project statuses mean?", a: <ul>
      <li><strong>Draft:</strong> private and still editable.</li>
      <li><strong>In Review:</strong> submitted and waiting for an administrator. It cannot be edited while it is being reviewed.</li>
      <li><strong>Changes Requested:</strong> the reviewer has left feedback. Make the changes in a new version and submit again.</li>
      <li><strong>Approved:</strong> the version passed review and is published.</li>
      <li><strong>Rejected:</strong> the version will not be published. Read the reviewer&apos;s feedback on your project page.</li>
      <li><strong>Unpublished:</strong> an administrator has taken the project out of the public archive.</li>
    </ul> },
    { q: "Where do I find the reviewer's feedback?", a: <p>Open the project from your dashboard. The review result and any feedback appear on the project&apos;s status page.</p> },
    { q: "How do I update a published project?", a: <p>Submitted versions cannot be edited. Start a new version from the project&apos;s status page, make your changes and submit it. The approved version stays public while the update is being reviewed, and is replaced only if the update is approved.</p> },
    { q: "Can I take my project down or delete it?", a: <>
      <p>You can withdraw a project you published. It leaves the public archive and becomes a private draft again, and publishing it again goes through review.</p>
      <p>You can delete a project that is not public, so a published project must be withdrawn first. You cannot withdraw or delete a project while a version is in review, or a project an administrator has unpublished.</p>
    </> },
  ] },
  { id: "help-media", title: "Images and PDF reports", questions: [
    { q: "Which files can I upload?", a: <p>Up to six JPEG, PNG or WebP images per project, each 5 MB or smaller, including the cover image. You may also add one optional PDF report of up to 50 pages and 15 MB when PDF reports are being accepted. The Media step shows whether they are.</p> },
    { q: "Why is my PDF not visible yet?", a: <p>A PDF stays private until it passes a safety check and review. Until then, only you can see it.</p> },
    { q: "What should I remove from my images and report?", a: <p>Remove personal information such as phone numbers, email or home addresses, identification documents, signatures and visible details about other people. Check the original file, not just a cropped preview, and only upload files you have permission to share.</p> },
  ] },
  { id: "help-browsing", title: "Browsing and saving", questions: [
    { q: "How do I find projects?", a: <p>Use the search box in the header, or browse <Link href="/discover">Discover</Link> and <Link href="/categories">Categories</Link>. On Discover you can filter projects by category and other details.</p> },
    { q: "How do I save a project to read later?", a: <p>Sign in and choose <strong>Save project</strong> on any project page. Your saved projects appear under <strong>Saved projects</strong> in your dashboard. Only you can see them.</p> },
    { q: "How do I report a problem with a project?", a: <p>Use <strong>Report</strong> on the project page to flag privacy, copyright, unsafe content, spam or another problem. Reports are confidential, go to archive administrators and can be sent without signing in.</p> },
  ] },
  { id: "help-account", title: "Your account", questions: [
    { q: "How do I log in? I don’t have a password.", a: <p>There’s no password. Enter your email on the <Link href="/login">login page</Link> and we will email you a one-time code and a sign-in link. New email addresses get a free student account the same way.{googleSignInEnabled() && " You can also continue with Google."}</p> },
    { q: "How do I change my display name?", a: <p>Open <strong>Settings</strong> from your account menu. Changing your display name does not change the byline on versions that were already approved.</p> },
  ] },
];

export default function HelpPage() {
  return <article className="info-page">
    <header className="info-intro">
      <p className="info-eyebrow">Help</p>
      <h1>Help and FAQ</h1>
      <p className="info-lead">Answers to common questions about publishing your project, how review works, uploading files and managing your account. Can&apos;t find what you need? <Link href="/contact">Contact us</Link>.</p>
    </header>
    <nav className="help-toc" aria-label="Help topics">
      <ul>{groups.map(group => <li key={group.id}><a href={`#${group.id}`}>{group.title}</a></li>)}</ul>
    </nav>
    {groups.map(group => <section key={group.id} className="info-section" aria-labelledby={group.id}>
      <h2 id={group.id}>{group.title}</h2>
      <div className="help-list">
        {group.questions.map(item => <details key={item.q} className="help-item">
          <summary>{item.q}</summary>
          <div className="help-answer">{item.a}</div>
        </details>)}
      </div>
    </section>)}
    <nav className="info-actions" aria-label="Help next steps">
      <Link href="/guidelines">Submission guidelines</Link>
      <Link href="/dashboard/projects/new">Create a project</Link>
      <Link href="/discover">Explore projects</Link>
      <Link href="/contact">Contact us</Link>
    </nav>
  </article>;
}
