"use client";

import Link from "next/link";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Carousel } from "./Carousel";
import { LinkPending } from "@/components/ui/LinkPending";

export function CategoryCarousel({ categories }: { categories: ReadonlyArray<{ slug: string; name: string; projectCount: number }> }) {
  return <Carousel label="Categories" className="home-categories" heading={<h2>Categories</h2>}>
    {categories.map(category => <li key={category.slug} className="home-category-item">
      <Link href={`/categories/${encodeURIComponent(category.slug)}`} className="home-category-link">
        <CategoryIcon slug={category.slug} name={category.name} />
        <span className="home-category-name">{category.name}</span>
        <span className="home-category-count">{category.projectCount} {category.projectCount === 1 ? "project" : "projects"}</span>
        <LinkPending />
      </Link>
    </li>)}
  </Carousel>;
}
