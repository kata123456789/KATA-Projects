/** A quiet, code-native interface drawing for the first-project empty state. */
export function ProjectDraftIllustration() {
  return (
    <svg
      aria-hidden="true"
      className="dashboard-draft-illustration"
      viewBox="0 0 220 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="17" y="17" width="179" height="100" rx="5" fill="var(--surface-muted)" />
      <rect x="31" y="8" width="168" height="107" rx="4" fill="var(--surface-raised)" stroke="var(--accent)" strokeWidth="1.5" />
      <path d="M31 31H199" stroke="var(--foreground)" strokeWidth="1.5" />
      <circle cx="43" cy="20" r="2" fill="var(--accent)" />
      <circle cx="52" cy="20" r="2" fill="var(--foreground)" opacity=".45" />
      <circle cx="61" cy="20" r="2" fill="var(--foreground)" opacity=".25" />
      <rect x="45" y="44" width="83" height="5" rx="2.5" fill="var(--foreground)" />
      <rect x="45" y="58" width="101" height="4" rx="2" fill="var(--border)" />
      <rect x="45" y="68" width="75" height="4" rx="2" fill="var(--border)" />
      <rect x="45" y="84" width="88" height="18" rx="3" fill="var(--surface-muted)" />
      <path d="M54 93H123" stroke="var(--foreground)" strokeWidth="1.5" strokeLinecap="round" opacity=".65" />
      <rect x="151" y="43" width="34" height="34" rx="3" stroke="var(--accent)" strokeWidth="1.5" />
      <circle cx="161" cy="53" r="3" stroke="var(--foreground)" strokeWidth="1.5" />
      <path d="m155 70 8-8 5 5 4-4 8 8" stroke="var(--foreground)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M162 92h17m-8.5-8.5v17" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
