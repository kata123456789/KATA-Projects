import { AdminPageLoading } from "@/components/admin/AdminLoading";
export default function Loading() {
  return <AdminPageLoading section="opportunities" eyebrow="Opportunities" title="New opportunity" action={{ label: "Back to opportunities", href: "/admin/opportunities" }} />;
}
