import type { Metadata } from "next";
import { AdminEditorialEditPage } from "@/lib/editorial/admin-pages";

export const metadata: Metadata = { title: "Edit opportunity | Archive administration", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string | string[] }> }) {
  return <AdminEditorialEditPage created={(await searchParams).created === "1"} kind="opportunity" id={(await params).id} />;
}
