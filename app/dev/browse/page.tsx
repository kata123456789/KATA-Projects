import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BrowsePreview } from "./preview";

export default function BrowsePreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <Suspense fallback={<p className="px-5 py-10">Loading browse preview…</p>}><BrowsePreview /></Suspense>;
}
