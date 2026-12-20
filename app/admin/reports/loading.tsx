import { AdminPageLoading } from "@/components/admin/AdminLoading";
export default function Loading() {
  return <AdminPageLoading section="reports" title="Content reports" intro="Review concerns about public projects. Report details are confidential." action={{ label: "Published projects", href: "/admin/projects" }} />;
}
