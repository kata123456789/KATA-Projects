import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/viewer", () => ({ getCurrentViewer: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/lib/data/project-status", () => ({ getOwnedProjectStatus: vi.fn() }));
vi.mock("@/components/editor/StartUpdatedRevision", () => ({
  StartUpdatedRevision: ({ label }: { label: string }) => <button>{label}</button>,
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
  notFound: vi.fn(() => { throw new Error("not-found"); }),
}));

import { getCurrentViewer } from "@/lib/auth/viewer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getOwnedProjectStatus, type ProjectStatus } from "@/lib/data/project-status";
import ProjectStatusPage from "../app/dashboard/projects/[id]/(overview)/page";

const id = "aaaaaaaa-0000-4000-8000-000000000001";
const owner = "bbbbbbbb-0000-4000-8000-000000000001";
const submittedAt = "2026-10-22T10:00:00Z";
const base: ProjectStatus = {
  title: "Student research", slug: "stable-project-slug",
  publicationState: "not_published", publishedRevisionNo: null,
  latest: { id: "cccccccc-0000-4000-8000-000000000001", revisionNo: 1,
    status: "draft", submittedAt: null }, review: null,
};
const status = vi.mocked(getOwnedProjectStatus);

async function html(data: ProjectStatus, submitted?: string) {
  status.mockResolvedValue(data);
  return renderToStaticMarkup(await ProjectStatusPage({
    params: Promise.resolve({ id }), searchParams: Promise.resolve({ submitted }),
  }));
}

describe("private project status", () => {
  beforeEach(() => {
    vi.mocked(getCurrentViewer).mockResolvedValue({ signedIn: true });
    vi.mocked(createSupabaseServerClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: owner } }, error: null }) },
    } as never);
    status.mockReset();
  });

  it("shows a draft's edit action and keeps private feedback out of a new project", async () => {
    const view = await html(base);
    expect(view).toContain("Not published");
    expect(view).toContain("Revision 1 · Draft");
    expect(view).toContain("Continue Editing");
    expect(view).not.toContain("Review result");
    expect(status).toHaveBeenCalledWith(id, owner);
  });

  it("keeps the old public revision separate from a pending update after reload", async () => {
    const data: ProjectStatus = { ...base, publicationState: "published", publishedRevisionNo: 1,
      latest: { ...base.latest, revisionNo: 2, status: "pending_review", submittedAt } };
    for (let i = 0; i < 2; i += 1) {
      const view = await html(data, i === 0 ? "1" : undefined);
      expect(view).toContain("Revision 1 remains visible");
      expect(view).toContain("Revision 2 · Under Review");
      expect(view).toContain("View Submitted Version");
      expect(view).toContain("View Public Page");
      expect(view).not.toContain("Create Updated Version");
      expect(view).not.toContain("Continue Editing");
    }
    expect(status).toHaveBeenCalledTimes(2);
  });

  it("shows actionable returned feedback without publishing a rejected first version", async () => {
    for (const decision of ["changes_requested", "rejected"] as const) {
      const data: ProjectStatus = { ...base, latest: { ...base.latest, status: decision, submittedAt },
        review: { revisionNo: 1, decision, feedback: "Clarify the measurement method.", reviewedAt: submittedAt } };
      const view = await html(data);
      expect(view).toContain("Clarify the measurement method.");
      expect(view).toContain("Revise and Resubmit");
      expect(view).toContain("No version is visible publicly");
      expect(view).not.toContain("View Public Page");
    }
  });

  it("offers an update for approved public content and a safe next step when unpublished", async () => {
    const approved: ProjectStatus = { ...base, publicationState: "published", publishedRevisionNo: 1,
      latest: { ...base.latest, status: "approved", submittedAt } };
    expect(await html(approved)).toContain("Create Updated Version");
    const unpublished: ProjectStatus = { ...approved, publicationState: "unpublished" };
    const view = await html(unpublished);
    expect(view).toContain("Public access has been removed");
    expect(view).toContain("Contact the archive team");
    expect(view).not.toContain("View Public Page");
    expect(view).not.toContain("Create Updated Version");
  });
});
