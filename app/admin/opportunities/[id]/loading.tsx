import { AdminPageLoading } from "@/components/admin/AdminLoading";
export default function Loading() {
  return <AdminPageLoading section="opportunities" eyebrow="Opportunities" title="Edit opportunity" action={{ label: "Back to opportunities", href: "/admin/opportunities" }} />;
}
