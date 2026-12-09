import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Submission guidelines | Zim Science Projects Archive",
  description: "What to include in a student science project, how to credit sources, and which media can be submitted for review.",
};

export default function GuidelinesPage() {
  return <article className="info-page">
    <header className="info-intro">
      <p className="info-eyebrow">For contributors</p>
      <h1>Submission guidelines</h1>
      <p className="info-lead">Share a science project you completed and can explain in your own words. Clear, honest research is more useful than a polished claim the evidence cannot support.</p>
    </header>
    <section className="info-section" aria-labelledby="guidelines-project">
      <h2 id="guidelines-project">What to submit</h2>
      <p>Submit a student science fair project with a specific question or problem, a method, observations or results, and a conclusion grounded in those results. Describe safety precautions where they matter. Do not present unsafe activities, invented findings, advertisements or someone else&apos;s project as your own.</p>
    </section>
    <section className="info-section" aria-labelledby="guidelines-sections">
      <h2 id="guidelines-sections">Required research sections</h2>
      <p>Give the project a title, category, completion year and short summary. The research write-up must include:</p>
      <ul>
        <li><strong>Problem statement:</strong> the question or challenge.</li>
        <li><strong>Objectives:</strong> what you aimed to find out or make.</li>
        <li><strong>Methodology:</strong> the steps, materials and measurements you used.</li>
        <li><strong>Results:</strong> what actually happened, including limits or unexpected outcomes.</li>
        <li><strong>Conclusion:</strong> what the evidence supports and what you learned.</li>
      </ul>
    </section>
    <section className="info-section" aria-labelledby="guidelines-credit">
      <h2 id="guidelines-credit">Originality and credit</h2>
      <p>Write in your own words. Name collaborators and credit borrowed ideas, data, images and other sources in the references or acknowledgments. You must confirm originality and credit before submitting a version for review.</p>
    </section>
    <section className="info-section" aria-labelledby="guidelines-media">
      <h2 id="guidelines-media">Images and PDF reports</h2>
      <p>You may add relevant JPEG, PNG or WebP project images and one optional PDF report if you have permission to share them. Use images of the experiment, apparatus, process or results, with useful descriptions. A PDF is kept private until it passes the required safety check and review. Check every image and PDF page before upload: remove personal information such as phone numbers, email or home addresses, identification documents, signatures and visible details about other people. Do not rely on cropping a preview if the original file still contains that information.</p>
    </section>
    <section className="info-section" aria-labelledby="guidelines-review">
      <h2 id="guidelines-review">Review and publication</h2>
      <p>Submitting a project sends that version to an administrator for approval. Submission does not make it public. A reviewer may approve it, return it for changes or reject it. Submitted versions and their media cannot be edited; make a new draft to update a published project.</p>
    </section>
    <nav className="info-actions" aria-label="Guidelines next steps">
      <Link href="/dashboard/projects/new">Create a project</Link>
      <Link href="/discover">Explore projects</Link>
    </nav>
  </article>;
}
