"use client";

import { FilterToggle } from "./FilterToggle";
import { SortDropdown } from "./SortDropdown";
import { editedFilters, type BrowseFilterChange, type BrowseFilters } from "./types";

export interface BrowseToolbarProps {
  title: string;
  status: string;
  filters: BrowseFilters;
  onChange: BrowseFilterChange;
  filterOpen: boolean;
  onToggleFilters: () => void;
  filterControls?: string;
  hideFilterOnWide?: boolean;
  disabled?: boolean;
}

export function BrowseToolbar({ title, status, filters, onChange, filterOpen, onToggleFilters, filterControls, hideFilterOnWide, disabled }: BrowseToolbarProps) {
  return <div className="browse-toolbar">
    <div className="browse-heading">
      <h1>{title}</h1>
      <p className="browse-count" role="status" aria-live="polite">{status}</p>
      {filters.q && <p className="browse-query">Results for “{filters.q}” <button type="button" disabled={disabled} onClick={() => onChange(editedFilters(filters, { q: "" }))} aria-label={`Clear search for ${filters.q}`}>Clear search <span aria-hidden="true">×</span></button></p>}
    </div>
    <div className="browse-controls" role="group" aria-label="Browse options">
      <FilterToggle open={filterOpen} onClick={onToggleFilters} controls={filterControls} hideOnWide={hideFilterOnWide} disabled={disabled} />
      <SortDropdown value={filters.sort} onChange={sort => onChange(editedFilters(filters, { sort }))} disabled={disabled} />
    </div>
  </div>;
}
