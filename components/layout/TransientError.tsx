import Link from "next/link";

export function TransientError({ title = "Something went wrong", retry }: { title?: string; retry: () => void }) {
  return <section className="info-page error-page" role="alert">
    <h1>{title}</h1>
    <p>We could not load this page. Check your connection and try again.</p>
    <div className="info-actions">
      <button type="button" onClick={retry}>Try again</button>
      <Link href="/discover">Explore the archive</Link>
    </div>
  </section>;
}
