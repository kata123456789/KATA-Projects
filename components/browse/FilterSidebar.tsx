"use client";

import { Checkbox } from "@/components/ui/Checkbox";
import { clearBrowseFilters, editedFilters, type BrowseCategory, type BrowseFilterChange, type BrowseFilters, type BrowseYear } from "./types";

export interface FilterSidebarProps {
  id?: string;
  filters: BrowseFilters;
  categories: readonly BrowseCategory[];
  years: readonly BrowseYear[];
  onChange: BrowseFilterChange;
  onClose?: () => void;
  fixedCategory?: string;
}

function OptionLabel({ name, count }: { name: string | number; count?: number }) {
  return <span className="browse-filter-option-label"><span>{name}</span>{count !== undefined && <span className="browse-filter-count" aria-label={`${count} projects`}>{count}</span>}</span>;
}

export function FilterSidebar({ id, filters, categories, years, onChange, onClose, fixedCategory }: FilterSidebarProps) {
  const canClear = Boolean(filters.q || filters.years.length || filters.sort !== "latest" || filters.page > 1 || filters.categories.some(slug => slug !== fixedCategory));
  function toggleCategory(slug: string) {
    const next = filters.categories.includes(slug) ? filters.categories.filter(item => item !== slug) : [...filters.categories, slug];
    onChange(editedFilters(filters, { categories: next }));
  }
  function toggleYear(year: number) {
    const next = filters.years.includes(year) ? filters.years.filter(item => item !== year) : [...filters.years, year];
    onChange(editedFilters(filters, { years: next }));
  }
  return <aside id={id} className="browse-filter-sidebar" aria-label="Project filters">
    <div className="browse-filter-heading">
      <h2 id={id ? `${id}-heading` : undefined}>Filters</h2>
      <button type="button" disabled={!canClear} onClick={() => onChange(clearBrowseFilters(filters, fixedCategory))} className="browse-clear">Clear all</button>
      {onClose && <button type="button" onClick={onClose} aria-label="Close filters" className="browse-close"><span aria-hidden="true">×</span></button>}
    </div>
    <fieldset className="browse-filter-section">
      <legend>Categories</legend>
      <div className="browse-filter-options">
        {categories.length ? categories.map(category => <Checkbox key={category.slug} checked={filters.categories.includes(category.slug)} disabled={Boolean(fixedCategory)} onChange={() => toggleCategory(category.slug)} label={<OptionLabel name={category.name} count={category.projectCount} />} />) : <p className="text-sm text-muted-foreground">No categories available</p>}
      </div>
    </fieldset>
    <fieldset className="browse-filter-section">
      <legend>Year</legend>
      <div className="browse-filter-options">
        {years.length ? years.map(option => <Checkbox key={option.year} checked={filters.years.includes(option.year)} onChange={() => toggleYear(option.year)} label={<OptionLabel name={option.year} count={option.projectCount} />} />) : <p className="text-sm text-muted-foreground">No years available</p>}
      </div>
    </fieldset>
  </aside>;
}
