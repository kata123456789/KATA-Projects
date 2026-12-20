import { LoadingSkeleton } from "@/components/ui/States";

export function RouteLoading({ label }: { label: string }) {
  return <section className="route-loading" aria-busy="true" aria-label={label}>
    <p role="status" className="sr-only">{label}…</p>
    <LoadingSkeleton className="h-10 w-2/5 max-w-80" />
    <LoadingSkeleton className="mt-5 h-5 w-3/5 max-w-lg" />
    <div className="route-loading-grid" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => <div key={index} className="route-loading-card"><LoadingSkeleton className="aspect-[4/3] w-full" /><LoadingSkeleton className="mt-4 h-5 w-4/5" /><LoadingSkeleton className="mt-3 h-4 w-full" /></div>)}
    </div>
  </section>;
}

/** Project detail: title, meta, hero cover beside a facts panel. */
export function DetailLoading() {
  return <section className="route-loading" aria-busy="true" aria-label="Loading project">
    <p role="status" className="sr-only">Loading project…</p>
    <LoadingSkeleton className="h-11 w-3/5 max-w-2xl" />
    <LoadingSkeleton className="mt-4 h-5 w-2/5 max-w-sm" />
    <div className="route-loading-detail" aria-hidden="true">
      <LoadingSkeleton className="aspect-[1.45/1] w-full" />
      <div><LoadingSkeleton className="h-5 w-1/2" /><LoadingSkeleton className="mt-4 h-4 w-full" /><LoadingSkeleton className="mt-3 h-4 w-11/12" /><LoadingSkeleton className="mt-3 h-4 w-4/5" /><LoadingSkeleton className="mt-8 h-24 w-full" /></div>
    </div>
  </section>;
}

/** Opportunity or blog article: narrow reading column. */
export function ArticleLoading() {
  return <section className="route-loading route-loading-article" aria-busy="true" aria-label="Loading article">
    <p role="status" className="sr-only">Loading article…</p>
    <LoadingSkeleton className="h-4 w-24" />
    <LoadingSkeleton className="mt-5 h-11 w-4/5" />
    <LoadingSkeleton className="mt-4 h-5 w-3/5" />
    <LoadingSkeleton className="mt-8 aspect-[16/9] w-full" />
    <div aria-hidden="true">{Array.from({ length: 5 }, (_, index) => <LoadingSkeleton key={index} className={`mt-4 h-4 ${index % 2 ? "w-11/12" : "w-full"}`} />)}</div>
  </section>;
}

/** Student workspace (My projects, Saved): title row, filter pills, card grid, matching the loaded page. */
export function WorkspaceLoading({ label, pills = false }: { label: string; pills?: boolean }) {
  return <section className="workspace route-loading-workspace loading-reveal" aria-busy="true" aria-label={label}>
    <p role="status" className="sr-only">{label}…</p>
    <div className="workspace-header" aria-hidden="true">
      <div className="w-full"><LoadingSkeleton className="h-9 w-48" /><LoadingSkeleton className="mt-3 h-4 w-64 max-w-full" /></div>
    </div>
    {pills && <div className="workspace-pills" aria-hidden="true">{[64, 84, 96, 100].map(width => <LoadingSkeleton key={width} className="h-9" style={{ width, borderRadius: 999 }} />)}</div>}
    <div className="workspace-grid" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => <div key={index}><LoadingSkeleton className="aspect-[1.7/1] w-full" style={{ borderRadius: 12 }} /><LoadingSkeleton className="mt-3 h-5 w-4/5" /><LoadingSkeleton className="mt-2 h-4 w-1/2" /></div>)}
    </div>
  </section>;
}

/** Settings: the two-pane panel outline. */
export function SettingsLoading() {
  return <section className="settings-page route-loading-workspace loading-reveal" aria-busy="true" aria-label="Loading settings">
    <p role="status" className="sr-only">Loading settings…</p>
    <div className="settings-panel" aria-hidden="true">
      <div className="settings-panel-sidebar"><LoadingSkeleton className="h-6 w-24" /><LoadingSkeleton className="mt-6 h-9 w-full" /><LoadingSkeleton className="mt-2 h-9 w-full" /></div>
      <div className="settings-panel-body"><LoadingSkeleton className="mt-10 h-6 w-40" /><LoadingSkeleton className="mt-4 h-4 w-4/5" /><LoadingSkeleton className="mt-8 h-12 w-full" /></div>
    </div>
  </section>;
}
