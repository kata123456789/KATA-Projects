import Link from "next/link";
import { notFound } from "next/navigation";
import { StudentAreaShell, WorkspacePills } from "@/components/layout/StudentAreaNav";
import { ProjectTile } from "@/components/dashboard/ProjectTile";
import type { DashboardProject } from "@/lib/data/dashboard";

const base = { slug: "#", published_revision_id: null, updated_at: "2026-10-20T10:00:00Z", updatedAt: "2026-10-20T10:00:00Z", categoryName: null, projectYear: null, cover: null } as const;
const sample: DashboardProject[] = [
  { ...base, id: "1", title: "Untitled draft", publication_state: "not_published", latestStatus: "draft", latestRevisionId: "r1" },
  { ...base, id: "2", title: "Layout preview with a longer title that wraps onto a second line", categoryName: "Biology", projectYear: 2026, publication_state: "not_published", latestStatus: "pending_review", latestRevisionId: "r2" },
  { ...base, id: "3", title: "Layout preview: published with feedback", categoryName: "Physics", projectYear: 2025, publication_state: "published", published_revision_id: "p3", latestStatus: "changes_requested", latestRevisionId: "r3" },
  { ...base, id: "4", title: "Layout preview: published", categoryName: "Chemistry", projectYear: 2025, publication_state: "published", published_revision_id: "r4", latestStatus: "approved", latestRevisionId: "r4" },
];

/** Development-only layout preview; never served in production. */
export default function DashboardLayoutPreview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <StudentAreaShell title="My projects" description="4 projects · 2 published"
    action={<Link className="workspace-primary" href="#"><span aria-hidden="true">+</span> New project</Link>}
    toolbar={<WorkspacePills label="Filter my projects" items={[
      { href: "#all", label: "All", count: 4, current: true }, { href: "#drafts", label: "Drafts", count: 1, current: false },
      { href: "#review", label: "In review", count: 1, current: false }, { href: "#published", label: "Published", count: 2, current: false },
    ]} />}>
    <ul className="workspace-grid">{sample.map((project, index) => <li key={project.id}><ProjectTile project={project} eager={index < 4} /></li>)}</ul>
  </StudentAreaShell>;
}
