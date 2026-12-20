import { AdminPageLoading } from "@/components/admin/AdminLoading";
export default function Loading() {
  return <AdminPageLoading section="opportunities" title="Opportunities" intro="Science fairs and competitions shown on the homepage and the Opportunities page." action={{ label: "New opportunity", href: "/admin/opportunities/new" }} />;
}
