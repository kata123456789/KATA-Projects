import Image from "next/image";
import { categoryArtFor } from "@/lib/format/category-art";

/** Owner-supplied category art, or a neutral letter circle when a category has none. */
export function CategoryIcon({ slug, name, size = 150 }: { slug: string; name: string; size?: number }) {
  const art = categoryArtFor(slug);
  if (art) return <Image src={art} alt="" width={size} height={size} className="category-icon" unoptimized />;
  return <span className="category-icon category-icon-fallback" aria-hidden="true">{name.trim().charAt(0).toLocaleUpperCase() || "?"}</span>;
}
