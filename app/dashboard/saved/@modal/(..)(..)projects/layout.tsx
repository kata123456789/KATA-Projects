import type { ReactNode } from "react";
import { ProjectModal } from "@/components/projects/ProjectModal";

/* A layout, so the popup stays open while moving between projects inside it. */
export default function ProjectModalLayout({ children }: { children: ReactNode }) {
  return <ProjectModal>{children}</ProjectModal>;
}
