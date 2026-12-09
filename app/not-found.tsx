import type { Metadata } from "next";
import { UnavailablePage } from "@/components/layout/UnavailablePage";

export const metadata: Metadata = {
  title: "Page not found | Zim Science Projects Archive",
  robots: { index: false, follow: false },
};

export default function NotFoundPage() {
  return <UnavailablePage title="Page not found" description="This page does not exist or is not available in the public archive." />;
}
