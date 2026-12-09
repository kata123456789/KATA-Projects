import type { Metadata } from "next";
import { AdminEditorialListPage } from "@/lib/editorial/admin-pages";

export const metadata: Metadata = { title: "Blog | Archive administration", robots: { index: false } };
export const dynamic = "force-dynamic";

export default function Page() {
  return <AdminEditorialListPage kind="blog_post" />;
}
