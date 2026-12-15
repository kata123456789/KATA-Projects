import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentStudentId } from "@/lib/auth/viewer";
import { getDashboardProjects, parseDashboardFilter, parseDashboardPage, type DashboardFilter } from "@/lib/data/dashboard";
import { ProjectTile } from "@/components/dashboard/ProjectTile";
import { ProjectDraftIllustration } from "@/components/ui/ProjectDraftIllustration";
import { StudentAreaShell, WorkspacePills } from "@/components/layout/StudentAreaNav";

export const metadata: Metadata = { title: "My Projects | Zim Science Projects Archive", robots: { index: false } };

function filterHref(filter: DashboardFilter, page = 1) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("status", filter);
  if (page > 1) params.set("page", String(page));
  return `/dashboard${params.size ? `?${params}` : ""}`;
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ status?: string | string[]; page?: string | string[] }> }) {
  const userId = await getCurrentStudentId();
  if (!userId) redirect("/login?next=/dashboard");

  const query = await searchParams;
  const filter = parseDashboardFilter(query.status);
  const projects = await getDashboardProjects(userId, filter, parseDashboardPage(query.page));
  const filters: { value: DashboardFilter; label: string; count: number }[] = [
    { value: "all", label: "All", count: projects.total },
    { value: "drafts", label: "Drafts", count: projects.drafts },
    { value: "in-review", label: "In review", count: projects.pendingReview },
    { value: "published", label: "Published", count: projects.published },
  ];
  const description = projects.total === 0
    ? "Projects you draft or submit will appear here."
    : `${projects.total} ${projects.total === 1 ? "project" : "projects"} · ${projects.published} published`;

  return <StudentAreaShell title="My projects" description={description}
    action={<Link className="workspace-primary" href="/dashboard/projects/new"><span aria-hidden="true">+</span> New project</Link>}
    toolbar={projects.total > 0 && <WorkspacePills label="Filter my projects" items={filters.map(option => ({
      href: filterHref(option.value), label: option.label, count: option.count, current: filter === option.value,
    }))} />}>

    {projects.total === 0 ? <section className="workspace-empty" role="status">
      <ProjectDraftIllustration />
      <h2>No projects yet</h2>
      <p>Start with your first science project. You can save a draft and return to it later.</p>
      <Link href="/dashboard/projects/new">Create your first project</Link>
    </section> : projects.items.length === 0 ? <section className="workspace-empty" role="status">
      <h2>Nothing here yet</h2>
      <p>No projects have this status. Try another filter.</p>
      <Link href="/dashboard">View all projects</Link>
    </section> : <section aria-label="Your projects">
      <ul className="workspace-grid">
        {projects.items.map((project, index) => <li key={project.id}><ProjectTile project={project} eager={index < 4} /></li>)}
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
