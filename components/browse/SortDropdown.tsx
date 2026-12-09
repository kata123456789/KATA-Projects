"use client";

import type { PublicSort } from "@/lib/data/public-input";

export interface SortDropdownProps { value: PublicSort; onChange: (sort: PublicSort) => void; disabled?: boolean }

export function SortDropdown({ value, onChange, disabled }: SortDropdownProps) {
  return <div className="browse-sort">
    <label htmlFor="browse-sort">Sort by</label>
    <div className="browse-select-wrap">
      <select id="browse-sort" className="browse-select" value={value} disabled={disabled} onChange={event => onChange(event.target.value as PublicSort)}>
        <option value="latest">Latest</option>
        <option value="oldest">Oldest</option>
        <option value="title-asc">Title A–Z</option>
      </select>
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="browse-select-chevron"><path d="m5 8 5 5 5-5"/></svg>
    </div>
  </div>;
}
