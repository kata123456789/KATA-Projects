import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/lib/supabase/config", () => ({ getSupabasePublicConfig: () => ({ url: "https://example.supabase.co" }) }));
vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { startUpdatedRevision } from "../app/actions/project-revisions";

const owner = "11111111-1111-4111-8111-111111111111";
const projectId = "aaaaaaaa-0000-4000-8000-000000000001";
const sourceId = "bbbbbbbb-0000-4000-8000-000000000001";
const mediaId = "cccccccc-0000-4000-8000-000000000001";

function session(owned = true) {
  vi.mocked(createSupabaseServerClient).mockResolvedValue({
    auth: { getUser: async () => ({ data: { user: { id: owner } }, error: null }) },
    from: (table: string) => {
      const query = {
        select: () => query, eq: () => query,
        maybeSingle: async () => ({ data: table === "profiles"
          ? { role: "student", account_status: "active" }
          : owned ? { id: projectId, publication_state: "published" } : null, error: null }),
      };
      return query;
    },
  } as never);
}

function adminClient(media: { id: string; storage_key: string; mime_type: string; validation_status: string }[] = []) {
  const copy = vi.fn().mockResolvedValue({ error: null });
  const remove = vi.fn().mockResolvedValue({ error: null });
  let createdId: string | null = null;
  const rpc = vi.fn().mockImplementation(async (_name: string, args: { p_new_revision_id: string }) => {
    createdId = args.p_new_revision_id;
    return { data: { ok: true, created: true, revision_id: createdId }, error: null };
  });
  const admin = {
    storage: { from: () => ({ copy, remove }) }, rpc,
    from: (table: string) => {
      const query = {
        select: () => query, eq: () => query, order: () => query,
        limit: async () => ({ data: [{ id: sourceId, status: "approved" }], error: null }),
        maybeSingle: async () => ({ data: createdId ? { id: createdId } : null, error: null }),
        then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: table === "project_media" ? media : null, error: null }).then(resolve),
      };
      return query;
    },
  };
  vi.mocked(createClient).mockReturnValue(admin as never);
  return { copy, remove, rpc };
}

describe("start updated revision server action", () => {
  beforeEach(() => {
    process.env.SUPABASE_SECRET_KEY = "test-server-only-key";
    vi.mocked(createSupabaseServerClient).mockReset();
    vi.mocked(createClient).mockReset();
  });

  it("stops a different student before accessing privileged project data", async () => {
    session(false);
    expect(await startUpdatedRevision(projectId)).toMatchObject({ ok: false, message: "Project unavailable." });
    expect(createClient).not.toHaveBeenCalled();
  });

  it("copies accepted media to a new private revision key before the transaction", async () => {
    session();
    const { copy, remove, rpc } = adminClient([{ id: mediaId,
      storage_key: "owner/project/source/approved.jpg", mime_type: "image/jpeg", validation_status: "accepted" }]);
    expect(await startUpdatedRevision(projectId)).toMatchObject({ ok: true });
    expect(copy).toHaveBeenCalledWith("owner/project/source/approved.jpg",
      expect.stringMatching(new RegExp(`^${owner}/${projectId}/[0-9a-f-]+/[0-9a-f-]+\\.jpg$`)));
    expect(rpc).toHaveBeenCalledWith("archive_start_updated_revision", expect.objectContaining({
      p_project_id: projectId, p_actor_id: owner, p_source_revision_id: sourceId,
      p_copied_media: [expect.objectContaining({ source_id: mediaId })],
    }));
    expect(remove).not.toHaveBeenCalled();
  });

  it("does not create a revision when private media copy fails", async () => {
    session();
    const { copy, rpc } = adminClient([{ id: mediaId,
      storage_key: "owner/project/source/approved.jpg", mime_type: "image/jpeg", validation_status: "accepted" }]);
    copy.mockResolvedValueOnce({ error: { message: "Storage unavailable" } });
    expect(await startUpdatedRevision(projectId)).toMatchObject({ ok: false });
    expect(rpc).not.toHaveBeenCalled();
  });
});
