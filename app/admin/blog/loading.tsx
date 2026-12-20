import { AdminPageLoading } from "@/components/admin/AdminLoading";
export default function Loading() {
  return <AdminPageLoading section="blog" title="Blog" intro="Research guides and articles shown on the homepage and the Blog." action={{ label: "New post", href: "/admin/blog/new" }} />;
}
