import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { RevealChildren } from "@/components/ui/RevealChildren";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { getActivePublicCategories } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "About | The Ambition Archive",
  description: "Our mission is to keep student science from Zimbabwe within reach, so every project can teach the students who come next.",
};

/* Layout follows brilliant.org/about: a gradient mission hero, a large statement with hand-drawn
   marks, alternating half-and-half story sections, a subject list, a grey trust band, an
   accordion of principles and a closing call to action. All copy describes how the archive
   really works: no counts, names or claims that the archive cannot back up. */

/* Points of light on the hero dome: [left %, top %, size px]. */
const DOME_SPARKS: ReadonlyArray<readonly [number, number, number]> = [
  [22, 30, 6], [27, 18, 4], [34, 9, 5], [41, 14, 3], [58, 7, 4], [66, 12, 6], [71, 20, 3], [76, 27, 5],
  [80, 38, 4], [18, 44, 4], [14, 58, 6], [86, 52, 5], [62, 26, 3], [30, 34, 3], [50, 4, 3],
];

const principles = [
  {
    title: "Students own their work",
    body: "Every project is written by the student who did the research, under their name. A student can withdraw their published project, which takes it out of the public archive and back to a private draft.",
  },
  {
    title: "Reviewed before it is public",
    body: "An administrator reads every submission before it appears in the archive. Only the approved version is public. When a student updates a published project, the approved version stays up until the update has been reviewed.",
  },
  {
    title: "Private until approved",
    body: "Drafts, photos and files are stored privately and only the student can see them while they work. Nothing is shown to the public until a version has been approved.",
  },
  {
    title: "Made for learning",
    body: "There are no likes, comments, followers or feeds. Each project page puts the research first: the question, the method, the results and what the student concluded. Readers can bookmark projects they want to return to.",
  },
  {
    title: "Free to read",
    body: "Anyone can browse and read published projects without an account. Students sign in with a one-time code sent to their email when they are ready to publish or save projects.",
  },
] as const;

export default async function AboutPage() {
  // The subject list is a nice-to-have; a failed lookup must not take down the About page.
  const [viewer, categories] = await Promise.all([getCurrentViewer(), getActivePublicCategories().catch(() => [])]);
  const publishHref = viewer.signedIn ? "/dashboard/projects/new" : "/login?next=/dashboard/projects/new";

  return <div className="about-page">
    <section className="about-hero" aria-labelledby="about-heading">
      <div className="about-hero-copy">
        <p className="about-eyebrow">Our mission</p>
        <h1 id="about-heading">Keeping Zimbabwe&apos;s student science within reach</h1>
      </div>
      <div className="about-hero-dome" aria-hidden="true">
        {DOME_SPARKS.map(([x, y, size], index) => <i key={index} style={{ left: `${x}%`, top: `${y}%`, width: size, height: size }} />)}
      </div>
    </section>

    <section className="about-statement" aria-label="What we believe">
      <p>
        We help students <Mark kind="circle">learn</Mark> from each other&apos;s research, <Mark kind="underline" tone="green">build on it</Mark>, and make sure good work is <Mark kind="underline" tone="yellow">remembered</Mark> long after the fair.
      </p>
    </section>

    <RevealChildren className="about-sections">
      <section className="about-split" aria-labelledby="about-what">
        <div className="about-split-copy">
          <h2 id="about-what">What we do</h2>
          <p>Every year, students across Zimbabwe ask real questions, design experiments and build prototypes. When the fair ends, most of that work ends up in a drawer.</p>
          <p>The Ambition Archive gives those projects a permanent home. Each one keeps its question, method, results and conclusion together, so the next student can see how the research was done, not just what it found.</p>
          <p>Our goal is simple: no student should have to start from a blank page.</p>
        </div>
        <div className="about-split-visual about-visual-green" aria-hidden="true">
          <ProjectSketch />
        </div>
      </section>

      <section className="about-split about-split-reverse" aria-labelledby="about-approach">
        <div className="about-split-copy">
          <h2 id="about-approach">Our approach</h2>
          <p>Students write their project in four short steps: overview, research, media and review. They can save a draft and come back to it as often as they need.</p>
          <p>When it is ready, they submit it. An administrator reads every submission before it is published, so what you find in the archive is the student&apos;s own work, checked and complete.</p>
          <p><Link href="/guidelines">Read the submission guidelines</Link></p>
        </div>
        <div className="about-split-visual about-visual-grey" aria-hidden="true">
          <ReviewPath />
        </div>
      </section>

      <section className="about-split" aria-labelledby="about-who">
        <div className="about-split-copy">
          <h2 id="about-who">Who it&apos;s for</h2>
          <p><strong>Students</strong> looking for an idea, a method to borrow or proof that a question can be answered with the equipment they have.</p>
          <p><strong>Young researchers</strong> who want their project to be found, read and built on by others.</p>
          <p><strong>Teachers, mentors and families</strong> who want to show what Zimbabwean students are capable of.</p>
        </div>
        <div className="about-split-visual about-visual-warm" aria-hidden="true">
          <Image src="/design/cta-trifold-board.png" alt="" width={720} height={626} className="about-split-image" />
        </div>
      </section>

      {categories.length > 0 && <section className="about-subjects" aria-labelledby="about-subjects-title">
        <div className="about-subjects-head">
          <h2 id="about-subjects-title">What you&apos;ll find</h2>
          <p>Projects across the sciences, from crops and chemistry to code and the cosmos. Pick a subject to see its published projects.</p>
        </div>
        <ul className="about-subject-list">
          {categories.map(category => <li key={category.id}>
            <Link href={`/categories/${encodeURIComponent(category.slug)}`} className="about-subject">
              <CategoryIcon slug={category.slug} name={category.name} />
              <span>{category.name}</span>
            </Link>
          </li>)}
        </ul>
      </section>}

      <section className="about-band" aria-label="Our review promise">
        <span className="about-band-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg>
        </span>
        <p><strong>Every project is reviewed by a person</strong> before it appears in the public archive, and every update is reviewed again.</p>
      </section>

      <section className="about-principles" aria-labelledby="about-principles-title">
        <h2 id="about-principles-title">Our principles</h2>
        <div className="about-accordion">
          {principles.map((item, index) => <details key={item.title} name="about-principles" open={index === 0}>
            <summary>
              <span>{item.title}</span>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <p>{item.body}</p>
          </details>)}
        </div>
      </section>

      <section className="about-cta" aria-labelledby="about-cta-title">
        <div className="about-cta-copy">
          <h2 id="about-cta-title">Your project belongs here</h2>
          <p>Whether it won a medal or taught you what not to do next time, your research can help the student who comes after you. Add it to the archive and make it count.</p>
          <div className="about-cta-actions">
            <Link href={publishHref} className="home-primary-button">Publish a project</Link>
            <Link href="/discover" className="about-secondary-button">Explore projects</Link>
          </div>
        </div>
        <Image src="/design/hero-satellite-cutout.png" alt="" width={381} height={481} className="about-cta-art" />
      </section>
    </RevealChildren>
  </div>;
}

/* A hand-drawn circle or underline behind a word, like the marks in Brilliant's statement. */
function Mark({ children, kind, tone = "green" }: { children: ReactNode; kind: "circle" | "underline"; tone?: "green" | "yellow" }) {
  return <span className={`about-mark about-mark-${kind} about-mark-${tone}`}>
    {children}
    <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
      {kind === "circle"
        ? <path d="M30 10 C 80 2, 170 4, 188 24 C 200 44, 120 58, 60 54 C 14 50, 4 34, 14 20 C 22 10, 50 6, 96 6" />
        : <path d="M4 46 C 50 40, 120 38, 196 44" />}
    </svg>
  </span>;
}

/* A project page in outline: the four parts every archived project keeps together. */
function ProjectSketch() {
  const parts = ["Question", "Method", "Results", "Conclusion"];
  return <div className="about-sketch">
    <div className="about-sketch-cover" />
    <div className="about-sketch-title"><span /><span /></div>
    <ul>
      {parts.map(part => <li key={part}><strong>{part}</strong><span /><span /></li>)}
    </ul>
    <span className="about-sketch-tag">Kept for the next student</span>
  </div>;
}

/* Draft to published as a curved path, echoing Brilliant's annotated graph. */
function ReviewPath() {
  const steps = [
    { label: "Draft", x: 14, y: 22 },
    { label: "Submitted", x: 36, y: 58 },
    { label: "Reviewed", x: 62, y: 70 },
    { label: "Published", x: 86, y: 40 },
  ];
  return <div className="about-path">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>
        <linearGradient id="about-path-gradient" x1="0" x2="1">
          <stop offset="0" stopColor="#b9c2bd" />
          <stop offset="1" stopColor="#047a4f" />
        </linearGradient>
      </defs>
      <path d="M14 22 C 22 50, 28 56, 36 58 S 52 72, 62 70 S 80 54, 86 40" fill="none" stroke="url(#about-path-gradient)" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
    {steps.map((step, index) => <span key={step.label} className={`about-path-step${index === steps.length - 1 ? " about-path-step-done" : ""}`} style={{ left: `${step.x}%`, top: `${step.y}%` }}>
      <i />
      <b>{step.label}</b>
    </span>)}
  </div>;
}
