"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "./Button";
import { trapDialogFocus } from "./dialog-focus";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
  destructive?: boolean;
}

export function ConfirmDialog({ open, title, description, confirmLabel, onOpenChange, onConfirm, destructive = false }: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const previousFocus = useRef<HTMLElement | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) { previousFocus.current = document.activeElement as HTMLElement; element.showModal(); }
    if (!open && element.open) { element.close(); previousFocus.current?.focus(); }
  }, [open]);

  async function confirm() {
    if (pending) return;
    setPending(true);
    setError(false);
    try { await onConfirm(); onOpenChange(false); }
    catch { setError(true); }
    finally { setPending(false); }
  }

  return <dialog ref={dialog} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} onKeyDown={trapDialogFocus} onCancel={event => { event.preventDefault(); if (!pending) onOpenChange(false); }} className="fixed inset-0 m-auto w-[min(calc(100%-2rem),28rem)] rounded-lg border border-border bg-background p-6 text-foreground backdrop:bg-black/40">
    <h2 id={`${id}-title`} className="text-lg font-semibold">{title}</h2>
    <p id={`${id}-description`} className="mt-2 text-sm text-muted-foreground">{description}</p>
    {error && <p role="alert" className="mt-3 text-sm text-danger">The action could not be completed. Please try again.</p>}
    <div className="mt-6 flex flex-wrap justify-end gap-2">
      <Button variant="secondary" disabled={pending} onClick={() => onOpenChange(false)} autoFocus>Cancel</Button>
      <Button variant={destructive ? "destructive" : "primary"} loading={pending} onClick={confirm}>{confirmLabel}</Button>
    </div>
  </dialog>;
}
