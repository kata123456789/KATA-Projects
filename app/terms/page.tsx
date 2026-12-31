import type { Metadata } from "next";
import Link from "next/link";
import { ContactRoute, Fill, LegalDocument, type LegalSection } from "@/components/legal/LegalDocument";
import { legalPagesReady } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms | The Ambition Archive",
  description: "The rules for browsing The Ambition Archive and publishing student science projects, including who owns your work and how reports and removals are handled.",
  robots: legalPagesReady() ? undefined : { index: false, follow: false },
};

/** Keep these terms in step with the product: review, withdrawal, deletion and reporting rules. */
const sections: LegalSection[] = [
  { id: "terms-agreement", title: "About these terms", body: <>
    <p>These terms are an agreement between you and <Fill field="operatorName" label="operator's legal name" /> (&ldquo;we&rdquo;, &ldquo;us&rdquo;), who runs The Ambition Archive at theambitionarchive.org. By browsing the archive, creating an account or submitting a project, you agree to them. If you do not agree, please do not use the archive.</p>
    <p>Our <Link href="/privacy">Privacy policy</Link> explains how we handle personal information, and the <Link href="/guidelines">Submission guidelines</Link> explain what a project needs before it can be published. Both form part of these terms.</p>
  </> },
  { id: "terms-who", title: "Who can use the archive", body: <>
    <p>Anyone can browse published projects. Accounts are for students who want to save projects or publish their own work.</p>
    <p>If you are under 18, you must have permission from a parent or guardian to create an account and publish a project, and we encourage you to read these terms together. A parent or guardian can contact us at any time about a student&apos;s account or projects.</p>
    <p>Each account is for one person. Keep access to your email account secure, because anyone who can read your email can sign in as you. Tell us straight away if you think someone else has used your account.</p>
  </> },
  { id: "terms-content", title: "Your work stays yours", body: <>
    <p>You keep ownership of the projects, text and images you submit. We do not claim copyright in your work.</p>
    <p>To run the archive, we need your permission to use it. When you submit a project, you give us a free, non-exclusive, worldwide permission to store, review, reproduce, display and distribute it on the archive, and to make technical copies such as resized images, previews and backups. This includes showing your project on the archive&apos;s home page, category pages, search results and in links shared to it.</p>
    <p>This permission lasts while your project is published. When you withdraw or delete a project, we stop showing it, but we may keep private copies of submitted versions and review records as described in the <Link href="/privacy">Privacy policy</Link>, and cached copies may take up to 24 hours to clear.</p>
  </> },
  { id: "terms-promises", title: "What you promise when you submit", body: <>
    <p>When you submit a project, you confirm that:</p>
    <ul>
      <li>the work is your own, or you have permission to share every part of it, including photos, diagrams and data;</li>
      <li>you have credited your collaborators, supervisors and sources;</li>
      <li>your methods and results are described honestly and are not invented or copied;</li>
      <li>anyone who can be identified in your photos has agreed to appear, and you have removed personal details such as phone numbers, addresses and signatures; and</li>
      <li>your project follows the <Link href="/guidelines">Submission guidelines</Link> and the law.</li>
    </ul>
  </> },
  { id: "terms-rules", title: "Rules for using the archive", body: <>
    <p>Do not use the archive to:</p>
    <ul>
      <li>upload anything illegal, hateful, sexual, violent or threatening, or anything that bullies or harasses someone;</li>
      <li>share other people&apos;s personal information or work without permission;</li>
      <li>describe dangerous experiments in a way that encourages others to copy them unsafely;</li>
      <li>submit plagiarised work, fake results, spam or advertising;</li>
      <li>pretend to be someone else, or misrepresent who made a project;</li>
      <li>upload viruses or harmful files, or try to get into accounts, drafts or systems you are not allowed to access; or</li>
      <li>copy the archive in bulk with automated tools, or put an unreasonable load on it.</li>
    </ul>
  </> },
  { id: "terms-review", title: "Review, publishing and removal", body: <>
    <p>Every submitted version is reviewed by an administrator, who may approve it, ask for changes or reject it. We decide what is published, and we are not obliged to publish any project. Approval means the project meets our guidelines; it is not a judgement that the science is correct.</p>
    <p>A published project stays public until you withdraw it or we unpublish it. We may unpublish or remove a project, or suspend an account, if it breaks these terms or the guidelines, if we receive a report we need to look into, or if the law requires it. Where it is safe and practical, we will tell you why.</p>
    <p>You can withdraw your published project at any time from your dashboard; it becomes a private draft again. You can delete a project once it is not public. Neither is possible while a version is under review, and a project we have unpublished cannot be withdrawn or deleted by its author.</p>
  </> },
  { id: "terms-reuse", title: "Using other people's projects", body: <>
    <p>Published projects are shared so others can learn from them. You may read them, share links to them, and quote short passages for study, school work or research, as long as you credit the author and link to the project.</p>
    <p>Unless the author gives you permission, do not copy a whole project, republish it elsewhere, sell it, or submit it as your own work, here or at a science fair.</p>
  </> },
  { id: "terms-reports", title: "Reporting problems and copyright complaints", body: <>
    <p>If a project breaks these terms, uses your work without permission, or shows your personal information, use <strong>Report</strong> on the project page or contact us through <ContactRoute topic="general" />. Please tell us which project, what the problem is, and, for copyright, what work you own and how to reach you.</p>
    <p>We review every report. While we do, we may take the project down. If we remove a project after a complaint, its author can contact us to explain or dispute the decision, and we will look at it again.</p>
  </> },
  { id: "terms-learning", title: "Student work, not professional advice", body: <>
    <p>Projects on the archive are written by students. They have been checked against our guidelines but have not been peer-reviewed, and they may contain mistakes. Do not rely on them for medical, safety, engineering, financial or other professional decisions.</p>
    <p>Never repeat an experiment without proper safety equipment and supervision from a qualified adult or teacher.</p>
  </> },
  { id: "terms-editorial", title: "Opportunities, guides and other websites", body: <>
    <p>We list competitions, fairs and other opportunities, and publish research guides, to help students. Opportunity details come from their organisers and can change: always check dates, rules and eligibility with the organiser. We do not run these opportunities unless we say so.</p>
    <p>Links to other websites are provided for convenience. We are not responsible for their content or how they handle your information.</p>
  </> },
  { id: "terms-service", title: "Availability and changes to the archive", body: <>
    <p>The archive is free. We work to keep it running and your work safe, but we cannot promise it will always be available or free of errors, and we may change, pause or stop features. Keep your own copy of your project files. If we ever plan to close the archive, we will give reasonable notice where we can so you can save your work.</p>
  </> },
  { id: "terms-liability", title: "Our responsibility to you", body: <>
    <p>We provide the archive with reasonable care and skill. Beyond that, and as far as the law allows, the archive is provided &ldquo;as is&rdquo;, and we are not responsible for loss or damage that was not reasonably foreseeable, that was caused by something outside our control, or that results from someone relying on a student project or a third-party opportunity or website.</p>
    <p>Nothing in these terms limits or excludes any responsibility that the law does not allow us to limit or exclude, or takes away rights you have under the law.</p>
  </> },
  { id: "terms-ending", title: "Ending your use", body: <>
    <p>You can stop using the archive at any time. To delete your account, contact us through <ContactRoute />; we will delete it as described in the <Link href="/privacy">Privacy policy</Link>.</p>
    <p>We may suspend or close an account that seriously or repeatedly breaks these terms. The sections on ownership, reuse, our responsibility and governing law continue to apply after an account is closed.</p>
  </> },
  { id: "terms-changes", title: "Changes to these terms", body: <>
    <p>We may update these terms as the archive or the law changes, and will change the effective date at the top. If a change is significant, we will make it clear on the site before it takes effect. If you keep using the archive after that, the new terms apply.</p>
  </> },
  { id: "terms-law", title: "Governing law and disputes", body: <>
    <p>These terms are governed by the laws of <Fill field="governingLaw" label="country" />. If you have a concern, please contact us first: most problems can be solved quickly and informally. If we cannot resolve it, the courts of <Fill field="governingLaw" label="country" /> will decide, unless the law gives you the right to bring a claim where you live.</p>
    <p>If any part of these terms cannot be enforced, the rest still applies.</p>
  </> },
  { id: "terms-contact", title: "Contact us", body: <>
    <p>Questions about these terms are welcome. Use <ContactRoute topic="general" />.</p>
  </> },
];

export default function TermsPage() {
  return <LegalDocument
    variant="terms"
    title="Terms of Use"
    jumpTo
    lead={<>
      <p className="legal-subtitle">The Ambition Archive terms of use</p>
      <p>These terms set the rules for browsing The Ambition Archive and publishing your science projects on it. Please read them before you create an account or submit a project.</p>
    </>}
    snapshot={{ id: "terms-snapshot", title: "The Short Version", body: <>
      <p>A summary to help you read these terms. The full terms above are what apply.</p>
      <ul>
        <li>Your project stays yours. You let us show it on the archive while it is published.</li>
        <li>Only submit work that is yours or that you have permission to share, and describe it honestly.</li>
        <li>Every project is reviewed before it is public, and we can remove anything that breaks the rules.</li>
        <li>Others may read and quote your project with credit, but not copy or republish it without asking you.</li>
      </ul>
    </> }}
    sections={sections}
  />;
}
