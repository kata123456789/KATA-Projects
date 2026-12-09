import "server-only";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { EditorialEditor } from "@/components/admin/EditorialEditor";
import { getAdminAccess } from "@/lib/auth/admin";
import { adminLoginHref } from "@/lib/auth/return-path";
import { getAdminEditorialList, getAdminEditorialPost, editorialPath } from "@/lib/data/editorial";
import { formatTimestamp } from "@/lib/format/editorial-dates";
import type { EditorialKind } from "@/lib/validation/editorial";

const copy = {
  opportunity: { section: "opportunities", base: "/admin/opportunities", title: "Opportunities", noun: "opportunity", intro: "Science fairs and competitions shown on the homepage and the Opportunities page." },
  blog_post: { section: "blog", base: "/admin/blog", title: "Blog", noun: "post", intro: "Research guides and articles shown on the homepage and the Blog." },
} as const;

async function requireAdmin(path: string) {
  const access = await getAdminAccess();
  if (access.kind === "guest") redirect(adminLoginHref(path));
  if (access.kind !== "admin") notFound();
  return access;
}

export async function AdminEditorialListPage({ kind }: { kind: EditorialKind }) {
  const c = copy[kind];
  const access = await requireAdmin(c.base);
  const posts = await getAdminEditorialList(access.client, kind);
  return <div className="admin-reviews-page">
    <header className="admin-reviews-heading">
      <div><p className="admin-eyebrow">Archive administration</p><h1>{c.title}</h1><p>{c.intro}</p></div>
      <Link className="admin-review-action" href={`${c.base}/new`}>New {c.noun}</Link>
    </header>
    <AdminNav current={c.section} />
    {posts.length === 0
      ? <section className="admin-queue-empty" role="status"><h2>Nothing here yet</h2><p>Create the first {c.noun}. It stays a draft until you publish it.</p></section>
      : <ul className="admin-editorial-list" aria-label={`${c.title} posts`}>
        {posts.map(post => <li key={post.id}>
          <div>
            <h2>{post.title}</h2>
            <p>
              <span className={post.isPublished ? "admin-status-published" : "admin-status-draft"}>{post.isPublished ? "Published" : "Draft"}</span>
              <span>Updated {formatTimestamp(post.updatedAt) ?? "—"}</span>
              {!post.hasCover && <span>No cover image</span>}
            </p>
          </div>
          <div className="admin-editorial-actions">
            {post.isPublished && <Link href={editorialPath(kind, post.slug)} target="_blank" rel="noopener">View<span className="sr-only"> {post.title} on the public site</span></Link>}
            <Link className="admin-review-action" href={`${c.base}/${post.id}`}>Edit<span className="sr-only"> {post.title}</span></Link>
          </div>
        </li>)}
      </ul>}
  </div>;
}

export async function AdminEditorialEditPage({ kind, id, created = false }: { kind: EditorialKind; id: string | null; created?: boolean }) {
  const c = copy[kind];
  const access = await requireAdmin(id ? `${c.base}/${id}` : `${c.base}/new`);
  const post = id ? await getAdminEditorialPost(access.client, kind, id) : null;
  if (id && !post) notFound();
  return <div className="admin-reviews-page">
    <header className="admin-reviews-heading">
      <div><p className="admin-eyebrow">{c.title}</p><h1>{post ? `Edit ${c.noun}` : `New ${c.noun}`}</h1></div>
      <Link className="admin-review-action" href={c.base}>Back to {c.title.toLowerCase()}</Link>
    </header>
    <AdminNav current={c.section} />
    <EditorialEditor kind={kind} post={post} listHref={c.base} created={created} />
  </div>;
}
