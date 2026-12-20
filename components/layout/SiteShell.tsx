import type { ReactNode } from "react";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { getActivePublicCategories } from "@/lib/data/public";
import { SiteHeader, type HeaderCategory } from "./SiteHeader";
import { NetworkStatus } from "./NetworkStatus";
import { HideOnAuthRoutes, ShowOnFooterRoutes } from "./HideOnAuthRoutes";
import { SiteFooter } from "./SiteFooter";
import { PageTransition } from "./PageTransition";

async function headerCategories(): Promise<HeaderCategory[]> {
  // The category row is navigation only; a failed lookup must not take down every page.
  try {
    return (await getActivePublicCategories()).map(({ slug, name }) => ({ slug, name }));
  } catch {
    return [];
  }
}

export async function SiteShell({ children }: { children: ReactNode }) {
  const [viewer, categories] = await Promise.all([getCurrentViewer(), headerCategories()]);
  return (
    <div className="flex min-h-screen flex-col">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <HideOnAuthRoutes><SiteHeader viewer={viewer} categories={categories} /></HideOnAuthRoutes>
      <NetworkStatus />
      <main className="flex-1" id="main-content" tabIndex={-1}>
        {/* Fades page content on navigation; the header and footer stay put. */}
        <PageTransition>{children}</PageTransition>
      </main>
      <ShowOnFooterRoutes><SiteFooter signedIn={viewer.signedIn} /></ShowOnFooterRoutes>
    </div>
  );
}
