import { ProjectGrid } from "./ProjectGrid";

export function BrowseLoading({ label = "Discover science projects" }: { label?: string }) {
  return <section className="discover-browse loading-reveal" aria-label={label} aria-busy="true">
    <p className="sr-only" role="status">Loading projects…</p>
    <div className="browse-toolbar" aria-hidden="true">
      <div className="browse-heading"><div className="ui-skeleton browse-skeleton-title" /><div className="ui-skeleton browse-skeleton-count" /></div>
      <div className="ui-skeleton browse-skeleton-sort" />
    </div>
    <div className="browse-results"><ProjectGrid projects={[]} saveFor={() => ({ kind: "guest" })} loading loadingCount={8} /></div>
  </section>;
}
