"use client";

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { trapDialogFocus } from "@/components/ui/dialog-focus";

const CloseAuthModal = createContext<(() => void) | null>(null);

/** Inside the popup, closing steps back to the page that opened it; null on the full page. */
export function useCloseAuthModal() {
  return useContext(CloseAuthModal);
}

/**
 * Shows the sign-in card over the page that opened it, with that page blurred behind it.
 * Rendered by the intercepted /login and /signup routes in the root `@auth` slot, which keep
 * the auth URL in the address bar; a reload, redirect from the server or shared link opens
 * the full page instead.
 */
export function AuthModal({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const closing = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!element.open) element.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      if (element.open) element.close();
      document.body.style.overflow = overflow;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  function close() {
    if (closing.current) return;
    closing.current = true;
    router.back();
  }

  return <dialog ref={dialog} className="auth-modal" aria-labelledby="code-auth-title"
    onKeyDown={trapDialogFocus} onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === dialog.current) close(); }}>
    <CloseAuthModal.Provider value={close}>{children}</CloseAuthModal.Provider>
  </dialog>;
}
