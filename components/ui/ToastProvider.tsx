"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type ToastTone = "status" | "error";
interface Toast { id: number; message: string; tone: ToastTone }
interface ToastContextValue { announce: (message: string, tone?: ToastTone) => void }
const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const sequence = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);
  const dismiss = useCallback((id: number) => setToasts(current => current.filter(toast => toast.id !== id)), []);
  const announce = useCallback((message: string, tone: ToastTone = "status") => {
    const id = ++sequence.current;
    setToasts(current => [...current, { id, message, tone }]);
    timers.current.push(setTimeout(() => dismiss(id), 6000));
  }, [dismiss]);

  return <ToastContext.Provider value={{ announce }}>
    {children}
    <div className="pointer-events-none fixed bottom-4 left-4 right-4 z-50 flex flex-col items-end gap-2" aria-label="Notifications">
      {toasts.map(toast => <div key={toast.id} role={toast.tone === "error" ? "alert" : "status"} className={`pointer-events-auto flex min-h-11 max-w-sm items-center gap-3 rounded-md border bg-background px-4 py-2 text-sm shadow-sm ${toast.tone === "error" ? "border-danger" : "border-border"}`}>
        <span>{toast.message}</span><button type="button" aria-label="Dismiss notification" onClick={() => dismiss(toast.id)} className="ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded text-lg hover:bg-surface-muted">×</button>
      </div>)}
    </div>
  </ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
