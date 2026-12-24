import type { Metadata } from "next";
import { Caveat, Inter } from "next/font/google";
import { SiteShell } from "@/components/layout/SiteShell";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const caveat = Caveat({ subsets: ["latin"], weight: ["500"], variable: "--font-script", display: "swap" });

export const metadata: Metadata = {
  title: "The Ambition Archive — Student science projects from Zimbabwe",
  description: "An archive for student science projects in Zimbabwe.",
  icons: { icon: [{ url: "/logo/black_app_logo.svg", type: "image/svg+xml" }] },
};

/* `auth` shows the sign-in card over the current page when a /login or /signup link is followed. */
export default function RootLayout({ children, auth }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${caveat.variable}`}>
      <body>
        <ToastProvider><SiteShell>{children}</SiteShell>{auth}</ToastProvider>
      </body>
    </html>
  );
}
