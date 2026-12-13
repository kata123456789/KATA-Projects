import Link from "next/link";
import { notFound } from "next/navigation";
import { StudentAreaShell } from "@/components/layout/StudentAreaNav";

export default function DashboardLayoutPreview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <StudentAreaShell current="/dashboard" displayName="" title="My Projects" description="Manage the projects you’ve shared or drafted."
    action={<Link className="dashboard-create" href="#"><span aria-hidden="true">+</span> Create Project</Link>}>
    <section className="dashboard-summary" aria-label="Project summary">
      <div><span>All projects</span><strong>3</strong></div>
      <div><span>Published</span><strong>1</strong></div>
      <div><span>Pending review</span><strong>1</strong></div>
    </section>
    <nav className="dashboard-filters" aria-label="Filter my projects">
      <Link href="#" aria-current="page">All</Link><Link href="#">Drafts</Link><Link href="#">In Review</Link><Link href="#">Published</Link>
    </nav>
    <section aria-label="Your projects">
      <p className="dashboard-result-count">3 projects · Newest updated first</p>
      <div className="dashboard-table-head" aria-hidden="true"><span>Project</span><span>Status</span><span>Updated</span><span>Actions</span></div>
      <ul className="dashboard-list">
        <li className="dashboard-project"><div className="dashboard-project-main"><h2>Untitled draft</h2></div><div className="dashboard-project-state"><span>Not published</span><span>Draft</span></div><p className="dashboard-project-date"><span className="dashboard-project-date-label">Updated </span>20 Oct 2026</p><div className="dashboard-project-actions"><Link href="#">Continue Editing</Link></div></li>
        <li className="dashboard-project"><div className="dashboard-project-main"><h2>Science fair project with a longer title that wraps naturally</h2><p className="dashboard-project-meta">Biology · 2026</p></div><div className="dashboard-project-state"><span>Not published</span><span>In Review</span></div><p className="dashboard-project-date"><span className="dashboard-project-date-label">Updated </span>20 Oct 2026</p><div className="dashboard-project-actions"><Link href="#">View Submitted Version</Link></div></li>
        <li className="dashboard-project"><div className="dashboard-project-main"><h2>Published project update</h2><p className="dashboard-project-meta">Physics · 2025</p></div><div className="dashboard-project-state"><span className="dashboard-state-published">Published</span><span>Update: Changes Requested</span></div><p className="dashboard-project-date"><span className="dashboard-project-date-label">Updated </span>20 Oct 2026</p><div className="dashboard-project-actions"><Link href="#">Read Feedback</Link><Link href="#">Create Revision</Link><Link href="#">View Public Page</Link></div></li>
      </ul>
    </section>
  </StudentAreaShell>;
}
