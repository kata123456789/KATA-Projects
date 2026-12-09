"use client";

import { useEffect, useRef, useState } from "react";
import { FilterSidebar } from "./FilterSidebar";
import { trapDialogFocus } from "@/components/ui/dialog-focus";
import type { BrowseCategory, BrowseFilterChange, BrowseFilters, BrowseYear } from "./types";

export interface MobileFilterDrawerProps {
  filters: BrowseFilters;
  categories: readonly BrowseCategory[];
  years: readonly BrowseYear[];
  onChange: BrowseFilterChange;
  onClose: () => void;
  fixedCategory?: string;
}

export function MobileFilterDrawer({ filters, categories, years, onChange, onClose, fixedCategory }: MobileFilterDrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(filters);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element.showModal();
    element.querySelector<HTMLButtonElement>(".browse-close")?.focus();
    const overflow = document.body.style.overflow;
    const desktop = window.matchMedia("(min-width: 1200px)");
    const closeAtDesktop = () => { if (desktop.matches) onClose(); };
    desktop.addEventListener("change", closeAtDesktop);
    document.body.style.overflow = "hidden";
    return () => { desktop.removeEventListener("change", closeAtDesktop); if (element.open) element.close(); document.body.style.overflow = overflow; trigger?.focus(); };
  }, [onClose]);
  return <dialog ref={dialog} aria-labelledby="mobile-project-filters-heading" onKeyDown={trapDialogFocus} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === dialog.current) onClose(); }} className="browse-mobile-dialog">
    <div className="browse-mobile-dialog-content">
      <FilterSidebar id="mobile-project-filters" filters={draft} categories={categories} years={years} onChange={setDraft} onClose={onClose} fixedCategory={fixedCategory} />
      <div className="browse-mobile-actions"><button type="button" onClick={() => { onChange(draft); onClose(); }} className="browse-apply">Apply filters</button></div>
    </div>
  </dialog>;
}
