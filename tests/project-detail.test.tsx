import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("@/app/actions/saved-projects", () => ({ toggleSavedProject: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
import { ProjectDetail } from "../components/projects/ProjectDetail";
import { ToastProvider } from "../components/ui/ToastProvider";
import { projectDetailFixture } from "./fixtures/project-detail";
import { SimilarProjects, SimilarProjectsSkeleton } from "@/components/projects/SimilarProjects";

describe("published project detail renderer", () => {
  it("shows approved content and links only from the supplied revision DTO", () => {
    const html = renderToStaticMarkup(<ProjectDetail project={projectDetailFixture()} canonicalUrl="https://archive.example/projects/solar-charging-preview" />);
    for (const heading of ["Overview", "Problem Statement", "Objectives", "Methodology", "Results", "Conclusion", "References", "Media and Project Report"]) {
      expect(html).toContain(`>${heading}</h2>`);
    }
    expect(html).toContain("Solar-powered mobile phone charger");
    expect(html).toContain("/dev/solar-preview.jpg");
    expect(html).toContain("Download project report (PDF)");
    expect(html).toContain("Report project");
    expect(html).toContain('aria-label="On this page"');
    expect(html).toContain('href="#methodology"');
    expect(html).toContain('id="methodology"');
    expect(html).toContain('href="#project-media"');
    expect(html).toContain("Project year");
    expect(html).toContain("Image 1 of 2");
    expect(html).toContain("Share on LinkedIn");
    expect(html).not.toContain("Share on Instagram");
    expect(html).toContain("Save project");
    expect(html).toContain("<summary>Jump to a section</summary>");
    expect(html).toContain('aria-labelledby="report-dialog-title"');
    expect(html).not.toContain("storage_key");
  });

  it("uses neutral cover and byline fallback for an approved no-photo record", () => {
    const html = renderToStaticMarkup(<ProjectDetail project={projectDetailFixture("no-photo")} />);
    expect(html).toContain("No cover photo");
    expect(html).toContain("Student researcher");
    expect(html).not.toContain("Media and Project Report");
  });

  it("omits absent optional sections", () => {
    const html = renderToStaticMarkup(<ProjectDetail project={projectDetailFixture("minimal")} />);
    expect(html).not.toContain(">References</h2>");
    expect(html).not.toContain("Media and Project Report");
    expect(html).not.toContain('href="#references"');
    expect(html).not.toContain('href="#project-media"');
    expect(html).toContain(">Problem Statement</h2>");
  });

  it("keeps private previews free of public share and report actions", () => {
    const html = renderToStaticMarkup(<ProjectDetail project={projectDetailFixture()} privatePreview />);
    expect(html).toContain('href="#results"');
    expect(html).not.toContain("Explore projects");
    expect(html).not.toContain("Report project");
    expect(html).not.toContain("Share");
    expect(html).not.toContain("Save project");
  });

  it("shows saved state when the server supplies the viewer's bookmark", () => {
    const html = renderToStaticMarkup(<ProjectDetail project={projectDetailFixture()} saveState={{ signedIn: true, saved: true }} />);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Remove Solar-powered mobile phone charger from saved projects");
  });

  it("omits the student bookmark control for an admin viewer", () => {
    const html = renderToStaticMarkup(<ProjectDetail project={projectDetailFixture()} saveState={{ signedIn: true, saved: false, canSave: false }} />);
    expect(html).not.toContain("Save project");
  });

  it("renders the streamed similar-projects rail slot only on the public page", () => {
    const project = projectDetailFixture();
    const other = { ...projectDetailFixture("minimal"), id: "99999999-9999-4999-8999-999999999999", slug: "other-project", title: "Other approved project" };
    const rail = <SimilarProjects projects={[other]} category={project.category} signedIn={false} savedIds={[]} />;
    const withRail = renderToStaticMarkup(<ToastProvider><ProjectDetail project={project} similarSlot={rail} /></ToastProvider>);
    expect(withRail).toContain("Similar projects");
    expect(withRail).toContain("Other approved project");
    expect(withRail).toContain(`href="/categories/${project.category.slug}"`);
    expect(withRail).toContain("project-detail-body-with-similar");
    const without = renderToStaticMarkup(<ProjectDetail project={project} />);
    expect(without).not.toContain("Similar projects");
    expect(without).not.toContain("project-detail-body-with-similar");
    expect(renderToStaticMarkup(<ToastProvider><ProjectDetail project={project} privatePreview similarSlot={rail} /></ToastProvider>)).not.toContain("Similar projects");
  });

  it("shows a reserved skeleton while the similar rail streams", () => {
    expect(renderToStaticMarkup(<SimilarProjectsSkeleton />)).toContain('aria-busy="true"');
  });
});
