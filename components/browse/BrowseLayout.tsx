"use client";

import { useCallback, useState, useSyncExternalStore, type ReactNode } from "react";
import { BrowseToolbar } from "./BrowseToolbar";
import { FilterSidebar } from "./FilterSidebar";
import { MobileFilterDrawer } from "./MobileFilterDrawer";
import type { BrowseCategory, BrowseFilterChange, BrowseFilters, BrowseYear } from "./types";

export interface BrowseLayoutProps {
  title?: string;
  status?: string;
  filters: BrowseFilters;
  categories: readonly BrowseCategory[];
  years: readonly BrowseYear[];
  onChange: BrowseFilterChange;
  children: ReactNode;
  fixedCategory?: string;
  loading?: boolean;
  /** Category pages open the wide-screen sidebar by default, matching the reference. */
  defaultSidebarOpen?: boolean;
}

function subscribeWidth(change: () => void) {
  const media = window.matchMedia("(min-width: 1200px)");
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}
function isWide() { return window.matchMedia("(min-width: 1200px)").matches; }

export function BrowseLayout({ title = "Discover", status = "", filters, categories, years, onChange, children, fixedCategory, loading, defaultSidebarOpen = false }: BrowseLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(defaultSidebarOpen);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const wide = useSyncExternalStore(subscribeWidth, isWide, () => false);
  function closeSidebar() {
    setSidebarOpen(false);
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".browse-filter-toggle")?.focus());
  }
  function toggleFilters() {
    if (wide) setSidebarOpen(value => !value);
    else setDrawerOpen(value => !value);
  }
  return <div className={`browse-layout${sidebarOpen ? " browse-layout-open" : ""}`} aria-busy={loading || undefined}>
    {sidebarOpen && <div className="browse-desktop-sidebar"><FilterSidebar id="desktop-project-filters" filters={filters} categories={categories} years={years} onChange={onChange} onClose={closeSidebar} fixedCategory={fixedCategory} /></div>}
    <div className="browse-layout-main">
      <BrowseToolbar title={title} status={status} filters={filters} onChange={onChange} filterOpen={wide ? sidebarOpen : drawerOpen} onToggleFilters={toggleFilters} filterControls={wide && sidebarOpen ? "desktop-project-filters" : drawerOpen ? "mobile-project-filters" : undefined} hideFilterOnWide={sidebarOpen} disabled={loading} />
      <div className="browse-results">{children}</div>
    </div>
    {drawerOpen && <MobileFilterDrawer filters={filters} categories={categories} years={years} onChange={onChange} onClose={closeDrawer} fixedCategory={fixedCategory} />}
  </div>;
}
