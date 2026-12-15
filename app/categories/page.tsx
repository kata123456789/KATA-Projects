import type { Metadata } from "next";
import Link from "next/link";
import { getActivePublicCategories } from "@/lib/data/public";
import { ArchiveEmptyVisual } from "@/components/ui/ArchiveEmptyVisual";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { LinkPending } from "@/components/ui/LinkPending";
import { RevealChildren } from "@/components/ui/RevealChildren";

export const metadata: Metadata = { title: "Categories | Zim Science Projects Archive" };

export default async function CategoriesPage() {
  const categories = await getActivePublicCategories();
  return <div className="categories-page">
    <header className="categories-intro">
      <h1>Categories</h1>
      <p>Find published student projects across the sciences.</p>
    </header>
    {categories.length ? <RevealChildren className="category-tiles" role="list" aria-label="Project categories" stagger>
      {categories.map(category => <div role="listitem" key={category.id}>
        <Link className="category-tile" href={`/categories/${encodeURIComponent(category.slug)}`}>
          <CategoryIcon slug={category.slug} name={category.name} size={72} />
          <span className="category-tile-main">
            <span className="category-tile-name">{category.name}</span>
            {category.description && <span className="category-tile-description">{category.description}</span>}
          </span>
          <span className="category-tile-footer">
            <span>{category.projectCount} {category.projectCount === 1 ? "project" : "projects"}</span>
            <span aria-hidden="true">↗</span>
          </span>
          <LinkPending />
        </Link>
      </div>)}
    </RevealChildren> : <div className="home-empty" role="status">
      <ArchiveEmptyVisual />
      <h2>No categories are available yet</h2>
      <p>Come back soon to explore published projects by subject.</p>
    </div>}
  </div>;
}
