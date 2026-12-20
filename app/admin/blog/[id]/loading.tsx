import { AdminPageLoading } from "@/components/admin/AdminLoading";
export default function Loading() {
  return <AdminPageLoading section="blog" eyebrow="Blog" title="Edit post" action={{ label: "Back to blog", href: "/admin/blog" }} />;
}
