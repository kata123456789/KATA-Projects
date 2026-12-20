import { AdminPageLoading } from "@/components/admin/AdminLoading";
export default function Loading() {
  return <AdminPageLoading section="projects" title="Published projects" intro="Find a public project and remove it from the archive when needed." action={{ label: "Content reports", href: "/admin/reports" }} />;
}
