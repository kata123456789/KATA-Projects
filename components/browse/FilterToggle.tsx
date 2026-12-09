"use client";

export interface FilterToggleProps { open: boolean; onClick: () => void; disabled?: boolean; controls?: string; hideOnWide?: boolean }

export function FilterToggle({ open, onClick, disabled, controls, hideOnWide }: FilterToggleProps) {
  return <button type="button" disabled={disabled} aria-expanded={open} aria-controls={controls} onClick={onClick} className={`browse-filter-toggle${hideOnWide ? " browse-filter-toggle-mobile-only" : ""}`}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5"><path d="M3 6h18M3 12h18M3 18h18"/><circle cx="9" cy="6" r="2" fill="var(--background)"/><circle cx="16" cy="12" r="2" fill="var(--background)"/><circle cx="8" cy="18" r="2" fill="var(--background)"/></svg>
    <span>Filters</span>
  </button>;
}
