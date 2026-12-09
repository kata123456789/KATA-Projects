import type { Metadata } from "next";
import { AdminEditorialEditPage } from "@/lib/editorial/admin-pages";

export const metadata: Metadata = { title: "New opportunity | Archive administration", robots: { index: false } };
export const dynamic = "force-dynamic";

export default function Page() {
  return <AdminEditorialEditPage kind="opportunity" id={null} />;
}
