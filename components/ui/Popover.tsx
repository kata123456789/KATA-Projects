"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export interface PopoverOption { value: string; label: string; disabled?: boolean }
export interface PopoverProps {
  label: string;
  options: readonly PopoverOption[];
  value?: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function Popover({ label, options, value, onValueChange, disabled, className = "" }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = options.map((option, index) => option.disabled ? -1 : index).filter(index => index >= 0);
  const firstEnabled = enabled[0];

  useEffect(() => {
    if (!open) return;
    items.current[firstEnabled]?.focus();
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function focusOutside(event: FocusEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", focusOutside);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("focusin", focusOutside); };
  }, [open, firstEnabled]);

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = items.current.findIndex(item => item === document.activeElement);
    const position = enabled.indexOf(current);
    let next: number | undefined;
    if (event.key === "ArrowDown") next = enabled[(position + 1) % enabled.length];
    if (event.key === "ArrowUp") next = enabled[(position - 1 + enabled.length) % enabled.length];
    if (event.key === "Home") next = enabled[0];
    if (event.key === "End") next = enabled[enabled.length - 1];
    if (next !== undefined) { event.preventDefault(); items.current[next]?.focus(); }
    if (event.key === "Escape") { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
    if (event.key === "Tab") setOpen(false);
  }

  return <div ref={root} className={`relative inline-block ${className}`}>
    <button ref={trigger} type="button" disabled={disabled} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} onKeyDown={event => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); }
      if (event.key === "Escape") setOpen(false);
    }} className="inline-flex min-h-11 min-w-11 items-center justify-between gap-3 rounded-full bg-surface-muted px-4 py-2 text-sm font-medium hover:bg-surface-hover">
      {label}<svg aria-hidden="true" className="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="m4 7 6 6 6-6"/></svg>
    </button>
    {open && <div id={id} role="menu" aria-label={label} onKeyDown={onMenuKeyDown} className="absolute right-0 z-30 mt-2 min-w-48 rounded-md border border-border bg-background p-1 shadow-sm">
      {options.map((option, index) => <button key={option.value} ref={element => { items.current[index] = element; }} type="button" role="menuitemradio" aria-checked={option.value === value} disabled={option.disabled} onClick={() => { onValueChange(option.value); setOpen(false); trigger.current?.focus(); }} className="flex min-h-11 w-full items-center rounded px-3 py-2 text-left text-sm hover:bg-surface-muted focus-visible:bg-surface-muted disabled:opacity-55">{option.label}{option.value === value && <span aria-hidden="true" className="ml-auto">✓</span>}</button>)}
    </div>}
  </div>;
}
