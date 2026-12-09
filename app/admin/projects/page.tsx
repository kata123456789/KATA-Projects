import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminAccess } from "@/lib/auth/admin";
import { getAdminPublishedProjects, parseAdminPage, parseAdminSearch } from "@/lib/data/admin-moderation";
import { UnpublishAction } from "@/components/admin/UnpublishAction";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Published Projects | Zim Science Projects Archive", robots: { index: false } };
export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ page?: string; q?: string }> };
export default async function AdminProjectsPage({ searchParams }: Props) {
  const access = await getAdminAccess();
  if (access.kind === "guest") redirect("/admin/login?next=/admin/projects");
  if (access.kind !== "admin") notFound();
  const params = await searchParams;
  const data = await getAdminPublishedProjects(access.client, parseAdminPage(params.page), parseAdminSearch(params.q));
  const link = (page: number) => `/admin/projects?page=${page}&q=${encodeURIComponent(data.search)}`;
  return <div className="admin-reviews-page">
    <header className="admin-reviews-heading"><div><p className="admin-eyebrow">Archive administration</p><h1>Published projects</h1>
      <p>Find a public project and remove it from the archive when needed.</p></div>
      <Link className="admin-review-action" href="/admin/reports">Content reports</Link></header>
    <AdminNav current="projects" />
    <form className="admin-project-search" action="/admin/projects" method="get" role="search">
      <label htmlFor="admin-project-query">Search published project titles</label>
      <div><input id="admin-project-query" name="q" type="search" defaultValue={data.search} maxLength={80} placeholder="Project title" />
        <button type="submit">Search</button></div>
    </form>
    <p className="admin-queue-caption">{data.total} published {data.total === 1 ? "project" : "projects"}</p>
    {data.items.length === 0 ? <div className="admin-queue-empty"><h2>No published projects found</h2><p>Try another title or clear the search.</p></div>
      : <ul className="admin-moderation-list">{data.items.map(item => <li key={item.id}>
        <div className="admin-moderation-item-heading"><div><strong>{item.title}</strong><span className="admin-publication">{item.category_name}</span></div>
          <time dateTime={item.published_at}>{new Date(item.published_at).toLocaleDateString("en-ZW", { dateStyle: "medium", timeZone: "Africa/Harare" })}</time></div>
        <div className="admin-moderation-actions"><Link href={`/projects/${item.slug}`}>View public project</Link>
          <UnpublishAction projectId={item.id} title={item.title} /></div>
      </li>)}</ul>}
    {data.totalPages > 1 && <nav className="admin-pagination" aria-label="Published project pages"><span>Page {data.page} of {data.totalPages}</span>
      <div>{data.page > 1 && <Link href={link(data.page - 1)}>Previous</Link>} {data.page < data.totalPages && <Link href={link(data.page + 1)}>Next</Link>}</div></nav>}
  </div>;
}
