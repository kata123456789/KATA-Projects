import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/lib/supabase/config", () => ({ getSupabasePublicConfig: () => ({ url: "https://example.supabase.co" }) }));
vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { submitProjectRevision } from "../app/actions/project-submission";
import { ProjectPreview } from "../components/editor/ProjectPreview";
import { projectDetailFixture } from "./fixtures/project-detail";
import type { PreviewData } from "../lib/data/project-preview";

const owner = "11111111-1111-4111-8111-111111111111";
const projectId = "aaaaaaaa-0000-4000-8000-000000000001";
const revisionId = "bbbbbbbb-0000-4000-8000-000000000001";

function preview(status = "draft"): PreviewData {
  return {
    project: projectDetailFixture(), revisionId, revisionNo: 1, status,
    submittedAt: status === "draft" ? null : "2026-10-22T10:00:00Z",
    displayName: "Student Author", authorByline: null,
    errors: { title: "Title must be 8–120 characters." },
    mediaIssue: null, mediaStatuses: [], publishedRevisionId: null,
    publicationState: "not_published",
  };
}

describe("private project preview", () => {
  it("reuses the public research layout but removes sharing and shows private review controls", () => {
    const html = renderToStaticMarkup(<ProjectPreview data={preview()} />);
    expect(html).toContain("Private Draft Preview · Not public yet");
    expect(html).toContain("project-detail-hero");
    expect(html).toContain("project-detail-body");
    expect(html).toContain("Final submission checklist");
    expect(html).toContain("Originality and collaborator credit assertion");
    expect(html).toContain("Submit for Review");
    expect(html).not.toContain("Share</button>");
    expect(html).not.toContain("Report Project");
  });

  it("keeps an already submitted snapshot read only", () => {
    const html = renderToStaticMarkup(<ProjectPreview data={preview("pending_review")} />);
    expect(html).toContain("Private Submitted Preview");
    expect(html).not.toContain("Final submission checklist");
    expect(html).not.toContain("Confirm Submission");
  });
});

describe("submission server action", () => {
  const session = vi.mocked(createSupabaseServerClient);
  const admin = vi.mocked(createClient);
  beforeEach(() => {
    process.env.SUPABASE_SECRET_KEY = "test-server-only-key";
    session.mockReset(); admin.mockReset();
  });

  function signIn(owned: boolean, rpc: ReturnType<typeof vi.fn>) {
    session.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: owner } }, error: null }) },
      from: (table: string) => {
        const query = {
          select: () => query, eq: () => query,
          maybeSingle: async () => ({
            data: table === "profiles" ? { role: "student", account_status: "active" } : owned ? { id: projectId } : null,
            error: null,
          }),
        };
        return query;
      },
    } as never);
    admin.mockReturnValue({ rpc } as never);
  }

  it("rechecks ownership before invoking the privileged transaction", async () => {
    const rpc = vi.fn(); signIn(false, rpc);
    expect(await submitProjectRevision(projectId, revisionId, "Student Author", true)).toMatchObject({ ok: false, message: "Draft unavailable." });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("returns database validation errors without claiming success", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: { ok: false, code: "validation", errors: { media: "Remove pending media." } }, error: null });
    signIn(true, rpc);
    expect(await submitProjectRevision(projectId, revisionId, "Student Author", true)).toMatchObject({ ok: false, errors: { media: "Remove pending media." } });
    expect(rpc).toHaveBeenCalledWith("archive_submit_project_revision", expect.objectContaining({ p_actor_id: owner, p_project_id: projectId, p_revision_id: revisionId }));
  });

  it("returns a successful timestamp only after the database transition", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: { ok: true, submitted_at: "2026-10-22T10:00:00Z" }, error: null });
    signIn(true, rpc);
    expect(await submitProjectRevision(projectId, revisionId, "Student Author", true)).toEqual({ ok: true, submittedAt: "2026-10-22T10:00:00Z" });
  });
});
