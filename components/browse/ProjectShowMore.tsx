"use client";

export function ProjectShowMore({ shown, total, hasMore, loading, error, onClick }: {
  shown: number;
  total: number;
  hasMore: boolean;
  loading: boolean;
  error: string;
  onClick: () => void;
}) {
  if (!hasMore && !error) return null;
  return <div className="project-show-more">
    <p>Showing {shown} of {total} projects</p>
    {hasMore && <button type="button" onClick={onClick} disabled={loading} aria-busy={loading}>
      {loading ? "Loading projects…" : "Load more projects"}
    </button>}
    {error && <p role="alert" className="project-show-more-error">{error}</p>}
  </div>;
}
