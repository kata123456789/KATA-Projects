import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorialListPage } from "@/components/editorial/EditorialListPage";
import { getPublishedEditorial, parseEditorialPage } from "@/lib/data/editorial";

export const metadata: Metadata = {
  title: "Competing Opportunities | Zim Science Projects Archive",
  description: "Science fairs, competitions and exhibitions students in Zimbabwe can enter.",
};

export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const data = await getPublishedEditorial("opportunity", parseEditorialPage((await searchParams).page));
  if (data.outOfRange) notFound();
  return <EditorialListPage basePath="/opportunities" title="Competing opportunities" data={data}
    intro="Science fairs, competitions and exhibitions where students can present their projects. Check each organiser's official page for current rules and dates."
    emptyTitle="No opportunities listed yet" emptyText="New fairs and competitions will appear here once the archive team adds them." />;
}
