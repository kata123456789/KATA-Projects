import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentStudentId } from "@/lib/auth/viewer";
import {
  dashboardActions, dashboardStatus, getDashboardProjects, parseDashboardFilter,
  parseDashboardPage, type DashboardFilter,
} from "@/lib/data/dashboard";
import { ProjectDraftIllustration } from "@/components/ui/ProjectDraftIllustration";
import { StudentAreaShell } from "@/components/layout/StudentAreaNav";
import { getStudentDisplayName } from "@/lib/data/student";

export const metadata: Metadata = { title: "My Projects | Zim Science Projects Archive", robots: { index: false } };

const filters: { value: DashboardFilter; label: string }[] = [
  { value: "all", label: "All" }, { value: "drafts", label: "Drafts" },
  { value: "in-review", label: "In Review" }, { value: "published", label: "Published" },
];

function filterHref(filter: DashboardFilter, page = 1) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("status", filter);
  if (page > 1) params.set("page", String(page));
  return `/dashboard${params.size ? `?${params}` : ""}`;
}

function updatedLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-ZW", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Harare",
  }).format(date);
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ status?: string | string[]; page?: string | string[] }> }) {
  const userId = await getCurrentStudentId();
  if (!userId) redirect("/login?next=/dashboard");

  const query = await searchParams;
  const filter = parseDashboardFilter(query.status);
  const [projects, displayName] = await Promise.all([
    getDashboardProjects(userId, filter, parseDashboardPage(query.page)), getStudentDisplayName(userId),
  ]);

  return <StudentAreaShell current="/dashboard" displayName={displayName} title="My Projects" description="Manage the projects you’ve shared or drafted."
    action={<Link className="dashboard-create" href="/dashboard/projects/new"><span aria-hidden="true">+</span> Create Project</Link>}>

    <section className="dashboard-summary" aria-label="Project summary">
      <div><span>All projects</span><strong>{projects.total}</strong></div>
      <div><span>Published</span><strong>{projects.published}</strong></div>
      <div><span>Pending review</span><strong>{projects.pendingReview}</strong></div>
    </section>

    {projects.total > 0 && <nav className="dashboard-filters" aria-label="Filter my projects">
      {filters.map(option => <Link key={option.value} href={filterHref(option.value)} aria-current={filter === option.value ? "page" : undefined}>
        {option.label}
      </Link>)}
    </nav>}

    {projects.total === 0 ? <section className="dashboard-empty" role="status">
      <ProjectDraftIllustration />
      <h2>No projects yet</h2>
      <p>Start with your first science project. You can save a draft and return to it later.</p>
      <Link href="/dashboard/projects/new">Create Project</Link>
    </section> : projects.items.length === 0 ? <section className="dashboard-empty" role="status">
      <h2>No projects in this view</h2>
      <p>Try another status to see your projects.</p>
      <Link href="/dashboard">View all projects</Link>
    </section> : <section aria-label="Your projects">
      <p className="dashboard-result-count">{projects.filteredTotal} {projects.filteredTotal === 1 ? "project" : "projects"} · Newest updated first</p>
      <div className="dashboard-table-head" aria-hidden="true">
        <span>Project</span><span>Status</span><span>Updated</span><span>Actions</span>
      </div>
      <ul className="dashboard-list">
        {projects.items.map(project => {
          const status = dashboardStatus(project);
          return <li className="dashboard-project" key={project.id}>
            <div className="dashboard-project-main">
              <h2>{project.title}</h2>
              {(project.categoryName || project.projectYear) && <p className="dashboard-project-meta">
                {[project.categoryName, project.projectYear?.toString()].filter(Boolean).join(" · ")}
              </p>}
            </div>
            <div className="dashboard-project-state">
              <span className={status.publication === "Published" ? "dashboard-state-published" : ""}>{status.publication}</span>
              {status.revision && <span>{status.revision}</span>}
            </div>
            <p className="dashboard-project-date"><span className="dashboard-project-date-label">Updated </span>{updatedLabel(project.updatedAt)}</p>
            <div className="dashboard-project-actions">
              {dashboardActions(project).map(action => <Link key={action.label} href={action.href}>{action.label}</Link>)}
            </div>
          </li>;
        })}
      </ul>
    </section>}

    {projects.totalPages > 1 && <nav className="home-pagination" aria-label="My project pages">
      <span>Page {projects.page} of {projects.totalPages}</span>
      <div>
        {projects.page > 1 && <Link href={filterHref(filter, projects.page - 1)}>Previous</Link>}
        {projects.page < projects.totalPages && <Link href={filterHref(filter, projects.page + 1)}>Next</Link>}
      </div>
    </nav>}
  </StudentAreaShell>;
}
