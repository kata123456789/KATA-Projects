import type { EditorialPost } from "@/lib/data/editorial";
import { formatTimestamp } from "@/lib/format/editorial-dates";
import { readingTimeLabel } from "@/lib/format/reading-time";
import { EditorialCover } from "@/components/editorial/EditorialCard";
import { RichText } from "@/components/editorial/RichText";

/** A blog post: centred date and title, the cover, then a single reading column, after blog.brilliant.org. */
export function BlogArticle({ post }: { post: EditorialPost }) {
  const published = formatTimestamp(post.publishedAt);
  return <article className="blog-article">
    <header className="blog-article-header">
      <p className="blog-article-meta">
        {published && <time dateTime={post.publishedAt ?? undefined}>{published}</time>}
        {published && <span aria-hidden="true"> · </span>}
        <span>{readingTimeLabel(post.body)}</span>
        {post.byline && <><span aria-hidden="true"> · </span><span>{post.byline}</span></>}
      </p>
      <h1>{post.title}</h1>
    </header>
    {post.coverUrl && <EditorialCover src={post.coverUrl} alt={post.coverAlt} eager className="blog-article-cover" />}
    <RichText source={post.body} className="editorial-body blog-article-body" />
  </article>;
}
