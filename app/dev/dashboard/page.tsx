import Link from "next/link";
import { notFound } from "next/navigation";

export default function DashboardLayoutPreview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <div className="dashboard-page">
    <header className="dashboard-intro">
      <div><h1>My Projects</h1><p>Manage the projects you’ve shared or drafted.</p></div>
      <Link className="dashboard-create" href="#"><span aria-hidden="true">+</span> Create Project</Link>
    </header>
    <section className="dashboard-summary" aria-label="Project summary">
      <div><span>My Projects</span><strong>3</strong></div>
      <div><span>Published</span><strong>1</strong></div>
      <div><span>Pending Review</span><strong>1</strong></div>
    </section>
    <nav className="dashboard-section-tabs" aria-label="Student projects">
      <Link href="#" aria-current="page">My Projects</Link><Link href="#">Saved Projects</Link>
    </nav>
    <nav className="dashboard-filters" aria-label="Filter my projects">
      <Link href="#" aria-current="page">All</Link><Link href="#">Drafts</Link><Link href="#">In Review</Link><Link href="#">Published</Link>
    </nav>
    <section aria-label="Your projects">
      <p className="dashboard-result-count">3 projects · Newest updated first</p>
      <ul className="dashboard-list">
        <li className="dashboard-project"><div className="dashboard-project-main"><h2>Untitled draft</h2><p className="dashboard-project-meta">Updated 22 Oct 2026</p></div><div className="dashboard-project-state"><span>Not published</span><span>Draft</span></div><div className="dashboard-project-actions"><Link href="#">Continue Editing</Link></div></li>
        <li className="dashboard-project"><div className="dashboard-project-main"><h2>Science fair project with a longer title that wraps naturally</h2><p className="dashboard-project-meta">Biology · 2026 · Updated 21 Oct 2026</p></div><div className="dashboard-project-state"><span>Not published</span><span>In Review</span></div><div className="dashboard-project-actions"><Link href="#">View Submitted Version</Link></div></li>
        <li className="dashboard-project"><div className="dashboard-project-main"><h2>Published project update</h2><p className="dashboard-project-meta">Physics · 2025 · Updated 20 Oct 2026</p></div><div className="dashboard-project-state"><span className="dashboard-state-published">Published</span><span>Update: Changes Requested</span></div><div className="dashboard-project-actions"><Link href="#">Read Feedback</Link><Link href="#">Create Revision</Link><Link href="#">View Public Page</Link></div></li>
      </ul>
    </section>
  </div>;
}
