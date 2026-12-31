import type { Metadata } from "next";
import Link from "next/link";
import { ContactRoute, Fill, LegalDocument, LegalTable, type LegalSection } from "@/components/legal/LegalDocument";
import { legalPagesReady } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy | The Ambition Archive",
  description: "What The Ambition Archive collects, why, who can see it, how long it is kept, and how to ask for it to be corrected or deleted.",
  robots: legalPagesReady() ? undefined : { index: false, follow: false },
};

/**
 * Every statement here must match how the archive actually works. When a feature changes
 * (new provider, analytics, uploads, retention), update this page in the same change.
 */
const sections: LegalSection[] = [
  { id: "privacy-who", title: "Who we are", body: <>
    <p>The Ambition Archive (&ldquo;the archive&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) is run by <Fill field="operatorName" label="operator's legal name" />, based in <Fill field="operatorLocation" label="city and country" />. We decide how the information described here is used and are responsible for looking after it.</p>
    <p>For any privacy question or request, use <ContactRoute />.</p>
  </> },
  { id: "privacy-collect", title: "What we collect and why", body: <>
    <p>We collect only what we need to run the archive. We do not ask for your age, date of birth, home address, phone number, school location or identity documents.</p>
    <ul>
      <li><strong>Your account.</strong> Your email address, an optional display name, and when your account was created and last signed in. We use your email to send sign-in codes and links, and to contact you about your account or your projects. Students do not have a password.</li>
      <li><strong>Your projects.</strong> Everything you enter in the project editor: title, category, year, summary, research sections, references, tags, the author name you choose to show, the images you upload, and your confirmation that the work is yours to share. We store drafts so you can come back to them, and each version you submit so it can be reviewed.</li>
      <li><strong>Review records.</strong> Reviewers&apos; decisions and feedback on your submissions, and a private log of administrator actions. These keep moderation fair and accountable.</li>
      <li><strong>Saved projects.</strong> The projects you bookmark, so you can find them again. Only you can see them.</li>
      <li><strong>Reports.</strong> If you report a project, we store the reason and any details you give. Reports do not record who sent them. To stop abuse we keep a scrambled (hashed) form of your network address for up to 48 hours, which we cannot turn back into the address itself.</li>
      <li><strong>Contact messages.</strong> If you use the Contact us form, we store your name, email address, chosen topic and message so an administrator can read and answer it. The same 48-hour hashed address check limits how many messages can be sent.</li>
      <li><strong>Technical information.</strong> Like almost every website, our hosting and database providers receive your network (IP) address, browser type and the pages you request, and keep short-term logs to deliver the site, keep it secure and investigate errors.</li>
    </ul>
    <p>When you upload an image, we re-save it and remove hidden details stored inside the file, such as camera model and GPS location.</p>
  </> },
  { id: "privacy-public", title: "What becomes public", body: <>
    <p>Nothing you write is public until an administrator approves it. Drafts and versions waiting for review are private to you and the archive&apos;s administrators.</p>
    <p>When a version is approved, anyone can see its text, its images and the author name you chose. Your email address is never shown publicly.</p>
    <p><strong>Think before you publish.</strong> Use a name you are comfortable showing, such as your first name and initial. Remove phone numbers, addresses, signatures and other personal details from your text and photos, and only include other people in photos if they have agreed. Once something is public, others may have read, saved or shared it before it is removed.</p>
  </> },
  { id: "privacy-students", title: "Students under 18", body: <>
    <p>The archive is built for students, and many of them are under 18. If you are under 18, please talk to a parent, guardian or teacher before you create an account or publish a project, and show them this page.</p>
    <p>We keep the information we collect to a minimum, every project is reviewed by a person before it becomes public, and there are no public profiles, messages, comments or followers. A parent or guardian can ask us to remove a student&apos;s project or account using <ContactRoute />.</p>
  </> },
  { id: "privacy-use", title: "How we use information", body: <>
    <p>We use the information above only to:</p>
    <ul>
      <li>create and secure your account and sign you in;</li>
      <li>store, review and publish your projects, and let you save other projects;</li>
      <li>answer your messages, reports and requests;</li>
      <li>keep the archive safe, prevent spam and abuse, and fix problems; and</li>
      <li>meet our legal obligations.</li>
    </ul>
    <p><strong>We do not sell your information, we do not show advertising, and we do not use your information to build advertising profiles.</strong> We do not currently use analytics or tracking tools. If we ever add them, we will update this page first.</p>
  </> },
  { id: "privacy-providers", title: "Who we share it with", body: <>
    <p>We share information only with the service providers who run parts of the archive for us, and only so they can provide that service:</p>
    <ul>
      <li><strong>Supabase</strong> stores the database, account records and uploaded files.</li>
      <li><strong>Vercel</strong> hosts the website and delivers its pages and public images.</li>
      <li><strong>Resend</strong> delivers sign-in and account emails.</li>
      <li><strong>Cloudflare</strong> provides the domain name service for theambitionarchive.org.</li>
    </ul>
    <p>These providers may store and process information on servers outside Zimbabwe. We choose providers that protect information with recognised security measures.</p>
    <p>We may also disclose information if the law requires it, to protect someone&apos;s safety, or to respond to a valid legal request. We will not otherwise share your personal information with anyone else without your permission.</p>
  </> },
  { id: "privacy-cookies", title: "Cookies and browser storage", body: <>
    <p>We use only the cookies the archive needs to work:</p>
    <ul>
      <li>a sign-in cookie that keeps you logged in as a student; and</li>
      <li>a separate sign-in cookie for administrators.</li>
    </ul>
    <p>While you edit a project, your browser also keeps a temporary copy of unsaved changes for that tab, so they are not lost if the page reloads. It is cleared when you close the tab.</p>
    <p>We do not use advertising, analytics or tracking cookies. Because these cookies are needed to sign in, the archive cannot keep you logged in without them.</p>
  </> },
  { id: "privacy-retention", title: "How long we keep information", body: <>
    <ul>
      <li><strong>Accounts</strong> are kept until you ask us to delete them.</li>
      <li><strong>Drafts</strong> are kept until you delete them. A project that was never submitted or reported is erased completely when you delete it.</li>
      <li><strong>Published projects</strong> stay public until you withdraw them or an administrator unpublishes them. After a project leaves the archive, browsers and our delivery network may show cached copies of its images for up to 24 hours.</li>
      <li><strong>Review history, reports and administrator logs</strong> for a deleted project or account are kept privately for <Fill field="moderationRecordRetention" label="retention period" /> so we can handle disputes and show that moderation was fair, then deleted.</li>
      <li><strong>Contact messages</strong> are kept for <Fill field="contactMessageRetention" label="retention period" /> after they are handled, unless you ask us to delete them sooner.</li>
      <li><strong>Hashed network addresses</strong> used to limit reports and messages are deleted after 48 hours.</li>
      <li><strong>Provider logs and backups</strong> are kept for the shorter periods our providers use, then overwritten.</li>
    </ul>
  </> },
  { id: "privacy-rights", title: "Your choices and rights", body: <>
    <p>You can do these yourself at any time:</p>
    <ul>
      <li>change your display name in <Link href="/settings">Settings</Link>;</li>
      <li>edit a draft, withdraw a published project from the archive, or delete a project that is not public, from your <Link href="/dashboard">dashboard</Link>.</li>
    </ul>
    <p>You can also ask us to:</p>
    <ul>
      <li>tell you what information we hold about you and give you a copy;</li>
      <li>correct information that is wrong;</li>
      <li>delete your account, your projects or a message you sent; or</li>
      <li>stop using your information for a particular purpose.</li>
    </ul>
    <p>Send requests through <ContactRoute />. We may ask you to confirm the request from the email address on your account so we know it is really you. We will answer within <Fill field="requestResponseDays" label="number" /> days. Sometimes we may need to keep limited records, for example to meet a legal obligation or handle a dispute, and we will tell you if so.</p>
    <p>If you are unhappy with how we have handled your information, please tell us first so we can put it right. You also have the right to complain to <Fill field="dataProtectionAuthority" label="data protection authority" />.</p>
  </> },
  { id: "privacy-security", title: "How we protect information", body: <>
    <p>Uploaded files are stored privately and are only shown publicly once approved. Administrators use separate accounts and sign-in, and database rules stop students from seeing anyone else&apos;s drafts, files or bookmarks. Connections to the archive are encrypted.</p>
    <p>No system is perfectly secure. If we learn of a breach that affects your information, we will act quickly to contain it and tell you and the authorities where the law requires.</p>
  </> },
  { id: "privacy-changes", title: "Changes to this policy", body: <>
    <p>We will update this page when the archive or the law changes, and change the effective date at the top. If a change significantly affects how we use your information, we will make it clear on the site before it takes effect.</p>
  </> },
  { id: "privacy-contact", title: "Contact us", body: <>
    <p>Questions about this policy, or about your information, are welcome. Use <ContactRoute />.</p>
  </> },
];

/** Each row restates the sections above; change both together. */
const snapshotRows = [
  ["Account details: email address, optional display name, sign-in times", "When you sign up, sign in or change Settings", "To sign you in and contact you about your account or projects", "Never public. Stored by Supabase; emails sent by Resend"],
  ["Projects: text, images and the author name you choose", "You enter them in the project editor", "To keep your drafts, review what you submit and publish approved versions", "Public once approved. Stored by Supabase; delivered by Vercel"],
  ["Review records and administrator logs", "Created when administrators review submissions or take action", "To keep moderation fair and accountable", "Administrators only"],
  ["Saved projects", "When you bookmark a project", "So you can find it again", "Only you"],
  ["Reports", "When you report a project; who sent it is not recorded", "To check possible problems; a hashed network address, kept 48 hours, limits abuse", "Administrators only"],
  ["Contact messages: name, email, topic and message", "When you use the Contact us form", "To read and answer your message", "Administrators only"],
  ["Technical information: network address, browser, pages requested", "Automatically when you visit", "To deliver the site, keep it secure and fix errors", "Short-term logs kept by Vercel and Supabase"],
];

export default function PrivacyPage() {
  return <LegalDocument
    variant="privacy"
    title="Privacy Policy"
    lead={<>
      <p>The Ambition Archive is a public archive of student science projects from Zimbabwe. This policy explains how we collect, use and protect information about students, visitors and anyone who contacts us.</p>
      <p>If you are a student under 18, or a parent or guardian, the <a href="#privacy-students">Students under 18</a> section explains how we look after students&apos; information and how a parent or guardian can ask us to remove a project or account.</p>
    </>}
    snapshot={{ id: "privacy-snapshot", title: "Privacy Snapshot", body: <>
      <p>Here is a short summary of our privacy practices. Read the full policy above for the details.</p>
      <ul>
        <li>We collect your email, the projects you write and little else.</li>
        <li>Nothing is public until a reviewer approves it. Your email is never public.</li>
        <li>We do not sell your information, show ads or use tracking cookies.</li>
        <li>You can withdraw or delete your projects, and ask us to delete your account at any time.</li>
      </ul>
      <LegalTable caption="Privacy snapshot" head={["Information", "How we collect it", "Why we use it", "Who can see it"]} rows={snapshotRows} />
    </> }}
    sections={sections}
  />;
}
