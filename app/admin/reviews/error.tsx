"use client";
export default function ReviewsError({ reset }: { error: Error; reset: () => void }) {
  return <section className="admin-denied" role="alert">
    <h1>Review queue unavailable</h1><p>We could not load submissions. Please try again.</p>
    <button className="admin-review-action" type="button" onClick={reset}>Try again</button>
  </section>;
}
