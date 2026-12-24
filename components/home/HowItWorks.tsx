import Link from "next/link";

const steps = [
  {
    title: "Write it up",
    text: "Document your experiment or prototype in four short steps: overview, research, media and review. Save a draft and come back to it any time.",
    icon: <path d="M14 4h-7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9zM14 4v5h5M9 13h6M9 17h4" />,
  },
  {
    title: "An administrator reviews it",
    text: "Every submission is checked before it goes public. If something needs changing, you see the feedback on your project's status page.",
    icon: <><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z" /><path d="M9 12l2 2 4-4" /></>,
  },
  {
    title: "It joins the archive",
    text: "Approved projects appear in the public archive, where other students can find them, learn from them and save them.",
    icon: <><path d="M4 7h16v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" /><path d="M3 4h18v3H3zM10 11h4" /></>,
  },
];

/** Homepage explainer: how a project gets from a student's draft into the public archive. */
export function HowItWorks({ publishHref }: { publishHref: string }) {
  return <section className="home-how" aria-labelledby="home-how-title">
    <div className="home-how-header">
      <h2 id="home-how-title">How it works</h2>
      <Link href="/guidelines" className="home-outline-button">Submission guidelines</Link>
    </div>
    <ol className="home-how-steps">
      {steps.map((step, index) => <li key={step.title} className="home-how-step">
        <span className="home-how-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{step.icon}</svg>
        </span>
        <p className="home-how-number" aria-hidden="true">Step {index + 1}</p>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
      </li>)}
    </ol>
    <p className="home-how-footer"><Link href={publishHref} className="blog-text-link">Publish your project</Link></p>
  </section>;
}
