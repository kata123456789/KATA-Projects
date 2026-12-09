export default function ReviewsLoading() {
  return <div className="admin-reviews-page" role="status" aria-live="polite">
    <p className="admin-eyebrow">Archive administration</p><h1>Project Reviews</h1>
    <p className="admin-queue-caption">Loading review queue…</p>
    <div className="admin-loading-row" aria-hidden="true" /><div className="admin-loading-row" aria-hidden="true" />
  </div>;
}
