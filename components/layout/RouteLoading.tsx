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
