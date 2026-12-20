import { ProjectModalLoading } from "@/components/projects/ProjectModal";

/* Only used for the popup (a client-side navigation), so it never changes a 404 status. */
export default function Loading() {
  return <ProjectModalLoading />;
}
