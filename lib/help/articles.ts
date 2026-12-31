/**
 * The Help Center: short answers about how The Ambition Archive works, grouped into categories.
 * The page layout follows brilliant.org/help. Bodies use the safe Markdown subset in
 * `lib/editorial/markdown.ts` and are rendered as React elements, never as HTML.
 *
 * Every answer must describe the archive as it actually behaves. When the editor, media, review,
 * withdraw/delete, sign-in, report or contact rules change, update the matching article (and
 * `HELP_LAST_UPDATED`) in the same change. Do not promise reply times, outcomes or features the
 * archive does not have.
 */

export type HelpArticle = {
  slug: string;
  title: string;
  /** One or two sentences, shown on the category page and searched. Answer first. */
  summary: string;
  body: string;
  /** "category/article" references shown under "Students also ask". */
  related?: string[];
};
export type HelpCategory = { slug: string; title: string; articles: HelpArticle[] };

/** Shown as "Last updated" on every article. Change it whenever an answer changes. */
export const HELP_LAST_UPDATED = "2026-12-31";

export const HELP_CATEGORIES: HelpCategory[] = [
  {
    slug: "archive-basics",
    title: "Archive Basics",
    articles: [
      {
        slug: "what-is-the-ambition-archive",
        title: "What is The Ambition Archive?",
        summary: "A public archive of science projects by students in Zimbabwe. Students publish their own projects, and every project is checked by a person before it appears.",
        body: `The Ambition Archive is a public library of student science projects from Zimbabwe. Students write up projects they have completed, an administrator reviews each one, and approved projects can be read by anyone.

## What you can do here

- **Read projects** across fourteen science categories, from Agricultural Sciences to Social Sciences.
- **Publish your own project** with its problem statement, method, results, conclusion and photos.
- **Save projects** you want to come back to.
- **Find guides and opportunities** in the [Resource Hub](/resources), the [Blog](/blog) and [Opportunities](/opportunities).

## What you won't find here

There are no likes, comments, followers, messages or public profiles. The archive is about the work itself, not popularity.`,
        related: ["archive-basics/who-can-publish", "review-and-publication/what-happens-after-i-submit", "browsing-and-saving/how-do-i-find-projects"],
      },
      {
        slug: "who-can-publish",
        title: "Who can publish a project?",
        summary: "Any student with an account can write a project and submit it for review. It is published only if an administrator approves it.",
        body: `Any student with an account can create a project. [Sign up or log in](/login) with your email address, then choose **Publish** in the header.

Share a science project you completed and can explain in your own words. It needs a clear question or problem, a method, results and a conclusion grounded in those results. Read the [submission guidelines](/guidelines) before you begin.

If you are under 18, talk to a parent, guardian or teacher before you create an account or publish a project.`,
        related: ["publishing/how-do-i-start-a-project", "safety-and-privacy/i-am-under-18", "archive-basics/is-it-free"],
      },
      {
        slug: "is-it-free",
        title: "Does it cost anything to use the archive?",
        summary: "No. Reading projects, creating a student account, publishing and saving projects are all free.",
        body: `No. Reading projects is free and needs no account. Creating a student account, publishing projects and saving projects are free too.

The archive shows no advertising and does not sell your information. See the [Privacy policy](/privacy) for details.`,
        related: ["archive-basics/do-i-need-an-account-to-read", "account-and-sign-in/how-do-i-log-in"],
      },
      {
        slug: "do-i-need-an-account-to-read",
        title: "Do I need an account to read projects?",
        summary: "No. Anyone can read published projects. You need an account only to publish your own work or save projects.",
        body: `No. Every published project, category and guide can be read without an account.

You need a free student account to:

- publish your own project; and
- save projects to read later.

Reporting a problem with a project does not need an account either.`,
        related: ["browsing-and-saving/how-do-i-save-a-project", "safety-and-privacy/how-do-i-report-a-project"],
      },
      {
        slug: "what-categories-are-there",
        title: "Which science categories are there?",
        summary: "Fourteen: Agricultural, Animal, Biomedical & Medical, Chemistry & Biochemistry, Computer Science, Earth, Energy, Engineering, Environmental, Mathematics, Plant, Physics, Astronomy & Space, and Social Sciences.",
        body: `Every project belongs to one of fourteen categories:

- Agricultural Sciences
- Animal Sciences
- Biomedical & Medical Sciences
- Chemistry & Biochemistry
- Computer Science & Software Development
- Earth Sciences
- Energy
- Engineering
- Environmental Sciences
- Mathematics
- Plant Sciences
- Physics
- Astronomy & Space Sciences
- Social Sciences

Browse them all on the [Categories](/categories) page. When you write a project, choose the category that fits its main question best. A reviewer may suggest a different one.`,
        related: ["publishing/what-goes-in-each-step", "browsing-and-saving/how-do-i-find-projects"],
      },
    ],
  },
  {
    slug: "publishing",
    title: "Publishing a Project",
    articles: [
      {
        slug: "how-do-i-start-a-project",
        title: "How do I start a new project?",
        summary: "Log in, choose Publish in the header, and work through the editor's four steps: Overview, Research, Media and Review.",
        body: `1. [Log in or sign up](/login) with your email address.
2. Choose **Publish** in the header, or **Publish a project** from your account menu.
3. Work through the editor's four steps: **Overview**, **Research**, **Media** and **Review**.

Your project is a private draft until you submit it, so you can take your time. Nobody else can see it.

It helps to have your write-up and photos ready before you start. Read the [submission guidelines](/guidelines) for what a reviewer looks for, and the [Resource Hub](/resources) for help planning and writing up a project.`,
        related: ["publishing/what-goes-in-each-step", "publishing/can-i-save-and-come-back", "archive-basics/who-can-publish"],
      },
      {
        slug: "what-goes-in-each-step",
        title: "What goes in each step of the editor?",
        summary: "Overview has the title, category, year and summary. Research has the five required sections. Media has your images and optional PDF. Review checks everything before you submit.",
        body: `The editor has four steps.

## Overview

- **Title:** 8 to 120 characters.
- **Category:** one of the fourteen [categories](/help/archive-basics/what-categories-are-there).
- **Completion year:** the year you finished the project, from 2000 onwards.
- **Summary:** 50 to 600 characters, describing the project in plain words.
- **Tags:** up to five optional keywords, each up to 40 characters.

## Research

Five required sections, each at least 20 meaningful characters:

- **Problem statement:** the question or challenge.
- **Objectives:** what you aimed to find out or make.
- **Methodology:** the steps, materials and measurements you used.
- **Results:** what actually happened, including limits or unexpected outcomes.
- **Conclusion:** what the evidence supports and what you learned.

You can also add **references and acknowledgments** to credit sources and collaborators.

## Media

Upload up to six images and, when PDF reports are being accepted, one optional PDF report. See [which files you can upload](/help/images-and-pdfs/which-files-can-i-upload).

## Review

Review lists anything still missing. From there, open the private preview to choose your author name, confirm the work is yours, and submit.`,
        related: ["publishing/how-do-i-preview", "images-and-pdfs/which-files-can-i-upload", "publishing/how-do-i-submit"],
      },
      {
        slug: "can-i-save-and-come-back",
        title: "Can I save my work and come back later?",
        summary: "Yes. Your project stays a private draft until you submit it. Find it under My projects in your dashboard.",
        body: `Yes. Save your draft as you go, and come back to it whenever you like. Open **My projects** from your account menu to find it.

While you edit, your browser also keeps a temporary copy of unsaved changes for that tab, so they are not lost if the page reloads. That copy is cleared when you close the tab, so save before you leave.

A draft is private. Only you can see it or its files.`,
        related: ["publishing/how-do-i-preview", "withdraw-and-delete/how-do-i-delete-a-project"],
      },
      {
        slug: "how-do-i-preview",
        title: "Can I see how my project will look before I submit it?",
        summary: "Yes. Open the private preview from your project to see the page as readers would see it. Nobody else can see it.",
        body: `Yes. Open the preview from the Review step or from your project's page in your dashboard. It shows your project laid out the way readers will see it if it is approved.

The preview is private. Nobody else can see a draft or its files.

The preview is also where you [choose your public author name](/help/publishing/choosing-your-author-name), confirm the work is yours, and submit.`,
        related: ["publishing/choosing-your-author-name", "publishing/how-do-i-submit"],
      },
      {
        slug: "choosing-your-author-name",
        title: "How do I choose the name shown on my project?",
        summary: "When you submit, choose your profile display name, “Student Author”, or another public name or pseudonym. Your email is never shown.",
        body: `In the preview, before you submit, choose how your name should appear if the project is approved:

- **Use my profile name:** your display name from Settings.
- **Show “Student Author”:** no name at all.
- **Use another public name:** any name or pseudonym, up to 80 characters.

Use a name you are comfortable showing publicly, such as your first name and initial. Your email address is never shown on a project.

The name is saved with each version you submit. Changing your display name later does not change the name on versions that were already approved.`,
        related: ["account-and-sign-in/how-do-i-change-my-display-name", "safety-and-privacy/what-becomes-public"],
      },
      {
        slug: "how-do-i-submit",
        title: "How do I submit my project for review?",
        summary: "Complete the required fields, open the preview, choose your author name, confirm the work is yours and credited, then submit. Submitting does not publish it.",
        body: `1. Complete every required field. The Review step lists anything still missing.
2. Open the preview.
3. Choose how your author name should appear.
4. Tick the box to confirm this is your own work, or that you have credited collaborators and sources.
5. Choose **Submit for Review** and confirm.

Submitting sends that saved version to an administrator. It does **not** make your project public, and you cannot edit that version while it is being reviewed. See [what happens after you submit](/help/review-and-publication/what-happens-after-i-submit).`,
        related: ["review-and-publication/what-happens-after-i-submit", "review-and-publication/what-do-the-statuses-mean"],
      },
    ],
  },
  {
    slug: "review-and-publication",
    title: "Review & Publication",
    articles: [
      {
        slug: "what-happens-after-i-submit",
        title: "What happens after I submit my project?",
        summary: "An administrator reads the version you submitted and approves it, asks for changes, or rejects it. It becomes public only if it is approved.",
        body: `Your submitted version goes into a queue for the archive's administrators. A reviewer reads it and makes one of three decisions:

- **Approve:** the version is published in the archive.
- **Request changes:** the reviewer leaves feedback. Make the changes in a new version and submit again.
- **Reject:** the version will not be published. The reviewer's feedback explains why.

The archive does not email you when a decision is made. Check your project's page in your dashboard to see its status and any feedback.

While a version is in review you cannot edit, withdraw or delete the project.`,
        related: ["review-and-publication/what-do-the-statuses-mean", "review-and-publication/where-is-my-feedback", "review-and-publication/how-do-i-update-a-published-project"],
      },
      {
        slug: "what-do-the-statuses-mean",
        title: "What do the project statuses mean?",
        summary: "Draft, In Review, Changes Requested, Approved, Rejected and Unpublished each describe where your project is in review.",
        body: `- **Draft:** private and still editable.
- **In Review:** submitted and waiting for an administrator. It cannot be edited while it is being reviewed.
- **Changes Requested:** the reviewer has left feedback. Make the changes in a new version and submit again.
- **Approved:** the version passed review and is published.
- **Rejected:** the version will not be published. Read the reviewer's feedback on your project page.
- **Unpublished:** an administrator has taken the project out of the public archive.`,
        related: ["review-and-publication/where-is-my-feedback", "review-and-publication/why-was-my-project-unpublished"],
      },
      {
        slug: "where-is-my-feedback",
        title: "Where do I find the reviewer's feedback?",
        summary: "Open the project from My projects in your dashboard. The review result and any feedback appear on its page.",
        body: `Open **My projects** from your account menu and choose the project. The latest review result and the reviewer's feedback appear on the project's page.

If changes were requested, choose **Revise and Resubmit** on that page, make the changes, and submit again.`,
        related: ["review-and-publication/what-do-the-statuses-mean", "review-and-publication/how-do-i-update-a-published-project"],
      },
      {
        slug: "how-do-i-update-a-published-project",
        title: "How do I update a published project?",
        summary: "Start a new version from the project's page, make your changes and submit it. The approved version stays public until the update is approved.",
        body: `Submitted and approved versions cannot be edited. To change a published project:

1. Open the project from **My projects**.
2. Choose **Create Updated Version**. This starts a new private draft from your project.
3. Make your changes and submit it for review.

The approved version stays public while your update is being reviewed. It is replaced only if the update is approved.`,
        related: ["review-and-publication/what-happens-after-i-submit", "withdraw-and-delete/how-do-i-withdraw-a-project"],
      },
      {
        slug: "my-project-was-rejected",
        title: "My project was rejected. What can I do?",
        summary: "Read the reviewer's feedback on your project page. You can start a new version that addresses it and submit again.",
        body: `First, read the reviewer's feedback on your project's page. It explains why the version was not published.

If the problems can be fixed, choose **Revise and Resubmit** on the project's page, address the feedback, and submit again. Check the [submission guidelines](/guidelines) as you go.

If you think there has been a mistake, [contact us](/contact) and choose **Help with a project**. Include the project's title.`,
        related: ["review-and-publication/where-is-my-feedback", "help-and-support/how-do-i-contact-the-archive"],
      },
      {
        slug: "why-was-my-project-unpublished",
        title: "Why was my project unpublished?",
        summary: "An administrator can take a project out of the archive, for example after a report. You cannot withdraw, delete or update it yourself; contact us if you have questions.",
        body: `Administrators can unpublish a project, for example after a report about privacy, copyright or unsafe content. An unpublished project leaves the public archive.

You cannot withdraw, delete or start a new version of a project an administrator has unpublished. If you would like to know more, or to ask for it to be removed entirely, [contact us](/contact) and choose **Help with a project**.`,
        related: ["safety-and-privacy/how-do-i-report-a-project", "withdraw-and-delete/why-cant-i-withdraw-or-delete"],
      },
    ],
  },
  {
    slug: "images-and-pdfs",
    title: "Images & PDF Reports",
    articles: [
      {
        slug: "which-files-can-i-upload",
        title: "Which files can I upload?",
        summary: "Up to six JPEG, PNG or WebP images of 5 MB or less each, and, when they are being accepted, one PDF report of up to 50 pages and 15 MB.",
        body: `## Images

- Up to **six** images per project, including the cover image.
- **JPEG, PNG or WebP**, each **5 MB** or smaller.
- Use photos of your experiment, apparatus, process or results, with a useful description.

## PDF report

- One optional PDF report, up to **50 pages** and **15 MB**.
- PDF reports are accepted only when the archive has them switched on. The Media step tells you whether they are.

Only upload files you have permission to share, and [remove personal information](/help/images-and-pdfs/what-should-i-remove) first.`,
        related: ["images-and-pdfs/what-should-i-remove", "images-and-pdfs/why-is-my-pdf-not-visible", "images-and-pdfs/photo-location-data"],
      },
      {
        slug: "why-is-my-pdf-not-visible",
        title: "Why is my PDF not visible yet?",
        summary: "A PDF stays private until it passes a safety check and the project is approved. Until then, only you can see it.",
        body: `Every PDF goes through an automatic safety check, and is reviewed along with your project. It stays private until both are done and the project is approved. Until then, only you can see it.

If a file fails the safety check it will not be shown. Try exporting the report again as a standard PDF and upload the new file.`,
        related: ["images-and-pdfs/which-files-can-i-upload", "review-and-publication/what-happens-after-i-submit"],
      },
      {
        slug: "what-should-i-remove",
        title: "What should I remove from my images and report?",
        summary: "Phone numbers, email and home addresses, ID documents, signatures and visible details about other people. Check the original file, not just a cropped preview.",
        body: `Before you upload, check every image and every page of your PDF for:

- phone numbers, email addresses and home addresses;
- identification documents and signatures;
- faces, names or other details of people who have not agreed to be shown;
- anything you do not have permission to share.

Do not rely on cropping a preview: if the original file still contains the information, remove it from the file itself before uploading.`,
        related: ["images-and-pdfs/photo-location-data", "safety-and-privacy/what-becomes-public"],
      },
      {
        slug: "photo-location-data",
        title: "Does the archive remove location data from my photos?",
        summary: "Yes. Images are re-saved on upload, which strips hidden details such as camera model and GPS location.",
        body: `Yes. When you upload an image, the archive re-saves it and removes hidden details stored inside the file, such as the camera model and GPS location.

This does not remove anything you can *see* in the picture, like a name tag, a house number or another person's face. Check for those yourself.`,
        related: ["images-and-pdfs/what-should-i-remove", "images-and-pdfs/which-files-can-i-upload"],
      },
    ],
  },
  {
    slug: "withdraw-and-delete",
    title: "Withdrawing & Deleting",
    articles: [
      {
        slug: "how-do-i-withdraw-a-project",
        title: "How do I take my project out of the archive?",
        summary: "Withdraw it from its page in My projects. It leaves the public archive and becomes a private draft. Publishing it again goes through review.",
        body: `Open the project from **My projects**, choose **Withdraw from Archive** and confirm. The project leaves the public archive straight away and becomes a private draft again.

If you want to publish it again later, submit it for review like any other version.

Browsers and the delivery network may show cached copies of its images for up to 24 hours after it leaves the archive.`,
        related: ["withdraw-and-delete/how-do-i-delete-a-project", "withdraw-and-delete/why-cant-i-withdraw-or-delete"],
      },
      {
        slug: "how-do-i-delete-a-project",
        title: "How do I delete a project?",
        summary: "Delete it from its page in My projects. Only projects that are not public can be deleted, so withdraw a published project first.",
        body: `Open the project from **My projects**, choose **Delete Draft** or **Delete Project**, and confirm.

You can delete a project that is not public. If it is published, [withdraw it](/help/withdraw-and-delete/how-do-i-withdraw-a-project) first.

- A project that was never submitted or reported is erased completely.
- A project with review history is removed from your dashboard, but its submitted versions, reviews and any reports are kept privately for administrators for a limited time, so moderation stays fair and accountable.

Deleting cannot be undone.`,
        related: ["withdraw-and-delete/why-cant-i-withdraw-or-delete", "account-and-sign-in/how-do-i-delete-my-account"],
      },
      {
        slug: "why-cant-i-withdraw-or-delete",
        title: "Why can't I withdraw or delete my project?",
        summary: "Nothing can be withdrawn or deleted while a version is in review, a published project must be withdrawn before it is deleted, and unpublished projects can't be changed by students.",
        body: `One of these is usually the reason:

- **A version is in review.** Wait for the reviewer's decision first.
- **The project is published.** Withdraw it before you delete it.
- **An administrator unpublished it.** You cannot withdraw or delete it yourself. [Contact us](/contact) and choose **Help with a project**.`,
        related: ["withdraw-and-delete/how-do-i-delete-a-project", "review-and-publication/why-was-my-project-unpublished"],
      },
    ],
  },
  {
    slug: "browsing-and-saving",
    title: "Browsing & Saving",
    articles: [
      {
        slug: "how-do-i-find-projects",
        title: "How do I find projects?",
        summary: "Use the search box in the header, browse Discover with its filters, or open a category from the Categories page.",
        body: `- **Search:** use the search box in the header.
- **Discover:** [browse every project](/discover) and filter by category and other details.
- **Categories:** open a [category](/categories) to see its projects.

Only projects that have been reviewed and approved appear in the archive.`,
        related: ["browsing-and-saving/how-do-i-save-a-project", "archive-basics/what-categories-are-there"],
      },
      {
        slug: "how-do-i-save-a-project",
        title: "How do I save a project to read later?",
        summary: "Sign in and choose Save project on any project page. Saved projects appear under Saved projects in your dashboard.",
        body: `Sign in, then choose **Save project** on any project page. Open **Saved projects** from your account menu to find them again. To remove one, choose **Saved** on its page.`,
        related: ["browsing-and-saving/who-can-see-my-saved-projects", "archive-basics/do-i-need-an-account-to-read"],
      },
      {
        slug: "who-can-see-my-saved-projects",
        title: "Who can see my saved projects?",
        summary: "Only you. Saved projects are private, and the author is not told that you saved their project.",
        body: `Only you. Your saved list is private, and there are no public counts of how many people saved a project. Authors are not told who saved their work.`,
        related: ["browsing-and-saving/how-do-i-save-a-project", "safety-and-privacy/what-becomes-public"],
      },
    ],
  },
  {
    slug: "account-and-sign-in",
    title: "Account & Sign-in",
    articles: [
      {
        slug: "how-do-i-log-in",
        title: "How do I log in? I don't have a password.",
        summary: "There's no password. Enter your email and we'll email you a one-time code and a sign-in link. New email addresses get a free student account the same way.",
        body: `Student accounts have no password. To log in or sign up:

1. Go to the [login page](/login) and enter your email address.
2. Check your inbox for an email with a one-time code and a sign-in link.
3. Enter the code, or open the link on the same device.

If the email address is new, the same steps create your free student account.`,
        related: ["account-and-sign-in/my-code-did-not-arrive", "account-and-sign-in/how-do-i-change-my-display-name"],
      },
      {
        slug: "my-code-did-not-arrive",
        title: "My sign-in code didn't arrive or doesn't work",
        summary: "Check your spam or junk folder and that the email address is spelled correctly. Codes expire, so request a new one and use the latest email.",
        body: `- **Check spam or junk.** Sign-in emails sometimes land there.
- **Check the address.** A small typo sends the code somewhere else.
- **Use the newest email.** Codes expire. If you asked for more than one, use the code from the most recent email.
- **Wait a moment before asking again.** Sending many requests quickly can be limited for a short time.

If it still does not work, [contact us](/contact?topic=account) and choose **Account or sign-in**.`,
        related: ["account-and-sign-in/how-do-i-log-in", "help-and-support/how-do-i-contact-the-archive"],
      },
      {
        slug: "how-do-i-change-my-display-name",
        title: "How do I change my display name?",
        summary: "Open Settings from your account menu. Changing it does not change the name on versions that were already approved.",
        body: `Open **Settings** from your account menu and edit your display name in the **Profile** section. It can be up to 60 characters, or left blank.

Your display name is one of the options when you [choose the name shown on a project](/help/publishing/choosing-your-author-name). Changing it later does not change the name on versions that were already approved.`,
        related: ["publishing/choosing-your-author-name", "account-and-sign-in/can-i-change-my-email"],
      },
      {
        slug: "can-i-change-my-email",
        title: "Can I change my email address?",
        summary: "Not from Settings. Contact us from your current email address and we'll help.",
        body: `Your email address cannot be changed in Settings. [Contact us](/contact?topic=account), choose **Account or sign-in**, and send the message from the email address on your account so we can confirm it is really you.`,
        related: ["account-and-sign-in/how-do-i-delete-my-account", "help-and-support/how-do-i-contact-the-archive"],
      },
      {
        slug: "how-do-i-delete-my-account",
        title: "How do I delete my account?",
        summary: "Send a privacy request through Contact us from your account's email address. A parent or guardian can also ask for a student's account to be removed.",
        body: `Send a request through [Contact us](/contact?topic=privacy) and choose **Privacy or data request**. Send it from the email address on your account, because we may ask you to confirm the request from that address.

A parent or guardian can also ask us to remove a student's project or account.

You can [withdraw](/help/withdraw-and-delete/how-do-i-withdraw-a-project) or [delete](/help/withdraw-and-delete/how-do-i-delete-a-project) individual projects yourself at any time. The [Privacy policy](/privacy) explains what is kept and for how long.`,
        related: ["withdraw-and-delete/how-do-i-delete-a-project", "safety-and-privacy/i-am-under-18"],
      },
    ],
  },
  {
    slug: "safety-and-privacy",
    title: "Safety & Privacy",
    articles: [
      {
        slug: "what-becomes-public",
        title: "What becomes public when my project is approved?",
        summary: "The approved version's text, images and the author name you chose. Drafts, versions in review and your email address are never public.",
        body: `Nothing you write is public until an administrator approves it. When a version is approved, anyone can see:

- its text;
- its images, and the PDF report if it has one; and
- the author name you chose.

Your email address is never shown publicly. Drafts and versions waiting for review are private to you and the archive's administrators.

Once something is public, others may have read, saved or shared it before it is removed, so check it carefully before you submit.`,
        related: ["images-and-pdfs/what-should-i-remove", "publishing/choosing-your-author-name"],
      },
      {
        slug: "i-am-under-18",
        title: "I'm under 18. Can I use the archive?",
        summary: "Yes. Many students are. Talk to a parent, guardian or teacher before you create an account or publish, and show them the Privacy policy.",
        body: `Yes. The archive is built for students, and many of them are under 18.

Before you create an account or publish a project, talk to a parent, guardian or teacher and show them the [Privacy policy](/privacy).

The archive keeps the information it collects to a minimum, every project is reviewed by a person before it becomes public, and there are no public profiles, messages, comments or followers. A parent or guardian can ask us to remove a student's project or account through [Contact us](/contact?topic=privacy).`,
        related: ["safety-and-privacy/what-becomes-public", "account-and-sign-in/how-do-i-delete-my-account"],
      },
      {
        slug: "how-do-i-report-a-project",
        title: "How do I report a problem with a project?",
        summary: "Choose Report on the project's page and pick a reason: privacy, copyright, unsafe content, spam or other. You don't need an account.",
        body: `Choose **Report** on the project's page, pick a reason and add any details that will help:

- **Privacy:** personal information that should not be shown.
- **Copyright:** work copied without permission or credit.
- **Unsafe content:** an activity or instruction that could hurt someone.
- **Spam:** advertising or content that is not a science project.
- **Other:** anything else.

Reports are confidential, go to the archive's administrators, and can be sent without signing in. They do not record who sent them.`,
        related: ["safety-and-privacy/what-happens-after-i-report", "review-and-publication/why-was-my-project-unpublished"],
      },
      {
        slug: "what-happens-after-i-report",
        title: "What happens after I report a project?",
        summary: "An administrator reviews the report and decides whether to act, for example by unpublishing the project. Reports are anonymous, so we can't send you an update.",
        body: `An administrator reviews the report and the project, then decides what to do. If the report is upheld, the project can be unpublished.

Because reports do not record who sent them, we cannot tell you the outcome. If you need a reply, or the problem is urgent, also [contact us](/contact) and include the project's title or link.`,
        related: ["safety-and-privacy/how-do-i-report-a-project", "help-and-support/how-do-i-contact-the-archive"],
      },
      {
        slug: "do-you-use-tracking",
        title: "Does the archive use tracking or advertising cookies?",
        summary: "No. The archive only uses the sign-in cookies it needs to work. There is no advertising, analytics or tracking.",
        body: `No. The archive uses only the cookies it needs to keep you signed in. It does not show advertising, use analytics or tracking tools, or sell your information.

Read the [Privacy policy](/privacy) for the full details.`,
        related: ["safety-and-privacy/what-becomes-public", "archive-basics/is-it-free"],
      },
    ],
  },
  {
    slug: "help-and-support",
    title: "Help & Support",
    articles: [
      {
        slug: "how-do-i-contact-the-archive",
        title: "How do I contact the archive?",
        summary: "Use the Contact us form. Choose the topic that fits, and an archive administrator will read your message.",
        body: `Use the [Contact us](/contact) form. Choose the topic that fits best:

- **General question**
- **Help with a project**
- **Account or sign-in**
- **Privacy or data request**
- **Schools and partnerships**
- **Something else**

An archive administrator reads every message. Include the project's title or link if your question is about a project, and use an email address you can check, so we can reply.

To flag a problem with a specific project, use **Report** on its page instead.`,
        related: ["help-and-support/something-is-not-working", "safety-and-privacy/how-do-i-report-a-project"],
      },
      {
        slug: "something-is-not-working",
        title: "The site isn't loading or something isn't working",
        summary: "Reload the page, check your connection, and try another browser. If it keeps happening, contact us with what you were doing and what you saw.",
        body: `Try these first:

1. Reload the page.
2. Check your internet connection.
3. Update your browser, or try a different one.
4. If an upload fails, check the file type and size against [which files you can upload](/help/images-and-pdfs/which-files-can-i-upload).

If it keeps happening, [contact us](/contact) and tell us:

- the page you were on;
- what you were trying to do;
- what you saw, including any error message; and
- your device and browser.`,
        related: ["help-and-support/how-do-i-contact-the-archive", "account-and-sign-in/my-code-did-not-arrive"],
      },
      {
        slug: "can-i-suggest-a-feature",
        title: "Can I suggest an improvement?",
        summary: "Yes. Send your idea through Contact us with the topic General question. We read every suggestion, though we can't promise to build each one.",
        body: `Yes, we would like to hear it. [Contact us](/contact), choose **General question**, and describe what you would like and why it would help.

We read every suggestion, but we cannot promise to build each one.`,
        related: ["help-and-support/how-do-i-contact-the-archive"],
      },
      {
        slug: "schools-and-partnerships",
        title: "I'm a teacher or run a school. How can we get involved?",
        summary: "Encourage students to publish their completed projects, and contact us with the topic Schools and partnerships to talk about working together.",
        body: `Students publish their own projects with their own accounts, so the simplest way to take part is to encourage your students to publish projects they have completed. Point them to the [submission guidelines](/guidelines) and the [Resource Hub](/resources).

The archive does not offer school or teacher accounts. To talk about working together, [contact us](/contact?topic=partnership) and choose **Schools and partnerships**.`,
        related: ["archive-basics/who-can-publish", "help-and-support/how-do-i-contact-the-archive"],
      },
    ],
  },
];

export function findHelpCategory(slug: string) {
  return HELP_CATEGORIES.find(category => category.slug === slug) ?? null;
}

export function findHelpArticle(categorySlug: string, articleSlug: string) {
  const category = findHelpCategory(categorySlug);
  const article = category?.articles.find(item => item.slug === articleSlug);
  return category && article ? { category, article } : null;
}

export function helpPath(categorySlug: string, articleSlug?: string) {
  return articleSlug ? `/help/${categorySlug}/${articleSlug}` : `/help/${categorySlug}`;
}

/** Related articles for "Students also ask": the article's own list, filled up from its category. */
export function relatedHelpArticles(categorySlug: string, articleSlug: string, limit = 5) {
  const found = findHelpArticle(categorySlug, articleSlug);
  if (!found) return [];
  const picked: { category: HelpCategory; article: HelpArticle }[] = [];
  const add = (entry: { category: HelpCategory; article: HelpArticle } | null) => {
    if (entry && entry.article !== found.article && !picked.some(item => item.article === entry.article)) picked.push(entry);
  };
  for (const ref of found.article.related ?? []) {
    const [cat, slug] = ref.split("/");
    add(findHelpArticle(cat, slug));
  }
  for (const article of found.category.articles) add({ category: found.category, article });
  return picked.slice(0, limit);
}
