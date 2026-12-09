import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { AdminNav } from "@/components/admin/AdminNav";
import { getAdminAccess } from "@/lib/auth/admin";
import { getAdminCategories } from "@/lib/data/admin-categories";

export const metadata: Metadata = { title: "Manage Categories | Zim Science Projects Archive", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const access = await getAdminAccess();
  if (access.kind === "guest") redirect("/admin/login?next=/admin/categories");
  if (access.kind !== "admin") notFound();
  const categories = await getAdminCategories(access.client);
  return <div className="admin-categories-page">
    <header className="admin-reviews-heading">
      <div><p className="admin-eyebrow">Archive administration</p><h1>Categories</h1>
        <p>Manage the labels and order used for browsing and new submissions.</p></div>
      <Link className="admin-review-action" href="/admin/reviews">Review queue</Link>
    </header>
    <AdminNav current="categories" />
    <CategoryManager categories={categories} />
  </div>;
}
