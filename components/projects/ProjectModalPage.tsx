import { ProjectPageContent } from "./ProjectPageContent";
import { ProjectModalMissing } from "./ProjectModal";

/** The intercepted project route's content: the same page body, or a note if it is gone. */
export async function ProjectModalPage({ slug }: { slug: string }) {
  return await ProjectPageContent({ slug }) ?? <ProjectModalMissing />;
}
