import type { Metadata } from "next";
import type { ReactNode } from "react";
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

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${caveat.variable}`}>
      <body>
        <ToastProvider><SiteShell>{children}</SiteShell></ToastProvider>
      </body>
    </html>
  );
}
