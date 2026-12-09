/** A small, decorative illustration shared by archive empty states. */
export function ArchiveEmptyVisual({ kind = "archive" }: { kind?: "archive" | "search" | "saved" }) {
  return <svg className="archive-empty-visual" aria-hidden="true" viewBox="0 0 168 112" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="22" y="19" width="109" height="73" rx="8" fill="var(--surface-raised)" stroke="var(--foreground)" strokeWidth="1.6" />
    <path d="M22 37h109" stroke="var(--border)" strokeWidth="1.6" />
    <circle cx="33" cy="28" r="2.5" fill="var(--accent)" />
    <circle cx="43" cy="28" r="2.5" fill="var(--border)" />
    <path d="M36 49h42m-42 11h59m-59 11h48" stroke="var(--muted-foreground)" strokeOpacity=".55" strokeWidth="4" strokeLinecap="round" />
    {kind === "search" ? <g className="archive-empty-spot">
      <circle cx="117" cy="72" r="21" fill="var(--accent-surface)" stroke="var(--accent)" strokeWidth="2" />
      <path d="m132 87 20 19" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" />
    </g> : kind === "saved" ? <path className="archive-empty-spot" d="M111 54h29v44l-14.5-10-14.5 10V54Z" fill="var(--accent-surface)" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" /> : <g className="archive-empty-spot">
      <rect x="99" y="65" width="47" height="32" rx="4" fill="var(--accent-surface)" stroke="var(--accent)" strokeWidth="2" />
      <path d="M111 77h23m-23 9h15" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
    </g>}
  </svg>;
}
