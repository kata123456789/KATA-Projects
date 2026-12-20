import { AdminPageLoading } from "@/components/admin/AdminLoading";
export default function Loading() {
  return <AdminPageLoading wide section="categories" title="Categories" intro="Manage the labels and order used for browsing and new submissions." action={{ label: "Review queue", href: "/admin/reviews" }} />;
}
