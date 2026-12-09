import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/lib/supabase/admin-session", () => ({ createAdminSessionClient: vi.fn() }));
vi.mock("@/lib/supabase/config", () => ({ getSupabasePublicConfig: () => ({ url: "http://localhost", publishableKey: "pk" }) }));

import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminSessionClient } from "@/lib/supabase/admin-session";
import { authorizeMediaRead, downloadAuthorizedMedia, forgetPublicMediaCache, PUBLIC_MEDIA_CACHE_TTL_MS } from "@/lib/media/server";

const ids = {
  media: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", revision: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  project: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", owner: "11111111-1111-4111-8111-111111111111",
};

function single(data: unknown) {
  const q = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(async () => ({ data, error: null })) };
  q.select.mockReturnValue(q); q.eq.mockReturnValue(q);
  return q;
}

function serviceClient(revisionStatus: string, publicationState: string) {
  const tables: Record<string, unknown> = {
    // One embedded read: media → its revision → the revision's own project.
    project_media: {
      id: ids.media, revision_id: ids.revision, media_type: "image", storage_key: "k", mime_type: "image/jpeg", validation_status: "accepted",
      project_revisions: {
        id: ids.revision, project_id: ids.project, status: revisionStatus,
        projects: { id: ids.project, owner_id: ids.owner, publication_state: publicationState, published_revision_id: ids.revision },
      },
    },
    profiles: null,
  };
  const download = vi.fn(async () => ({ data: new Blob([new Uint8Array([1, 2, 3])]), error: null }));
  return { from: vi.fn((table: string) => single(tables[table])), storage: { from: vi.fn(() => ({ download })) }, download };
}

const guestSession = () => ({ auth: { getUser: vi.fn(async () => ({ data: { user: null }, error: null })) } });

describe("media read authorization fast path", () => {
  beforeEach(() => {
    process.env.SUPABASE_SECRET_KEY = "test-only";
    vi.mocked(createClient).mockReset();
    vi.mocked(createSupabaseServerClient).mockReset();
    vi.mocked(createAdminSessionClient).mockReset();
    forgetPublicMediaCache();
    vi.useRealTimers();
  });

  it("serves current published media without any session lookup", async () => {
    vi.mocked(createClient).mockReturnValue(serviceClient("approved", "published") as never);
    const result = await authorizeMediaRead(ids.media);
    expect(result.isPublic).toBe(true);
    expect(result.media).not.toHaveProperty("project_revisions");
    expect(createSupabaseServerClient).not.toHaveBeenCalled();
    expect(createAdminSessionClient).not.toHaveBeenCalled();
  });

  it("still requires an authorized session for unpublished media", async () => {
    vi.mocked(createClient).mockReturnValue(serviceClient("pending_review", "not_published") as never);
    vi.mocked(createAdminSessionClient).mockResolvedValue(guestSession() as never);
    vi.mocked(createSupabaseServerClient).mockResolvedValue(guestSession() as never);
    await expect(authorizeMediaRead(ids.media)).rejects.toMatchObject({ status: 404 });
    expect(createAdminSessionClient).toHaveBeenCalled();
    expect(createSupabaseServerClient).toHaveBeenCalled();
  });

  it("serves repeat public media from the in-process cache until it expires", async () => {
    vi.useFakeTimers();
    const client = serviceClient("approved", "published");
    vi.mocked(createClient).mockReturnValue(client as never);
    const first = await downloadAuthorizedMedia(ids.media);
    const second = await downloadAuthorizedMedia(ids.media);
    expect([...second.body]).toEqual([1, 2, 3]);
    expect(second.isPublic).toBe(true);
    expect(second.media).not.toHaveProperty("project_revisions");
    expect(first.body).toBe(second.body);
    expect(client.from).toHaveBeenCalledTimes(1);
    expect(client.download).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(PUBLIC_MEDIA_CACHE_TTL_MS + 1);
    await downloadAuthorizedMedia(ids.media);
    expect(client.download).toHaveBeenCalledTimes(2);
  });

  it("re-authorizes after the cache is cleared by a publication change", async () => {
    const client = serviceClient("approved", "published");
    vi.mocked(createClient).mockReturnValue(client as never);
    await downloadAuthorizedMedia(ids.media);
    forgetPublicMediaCache();
    const unpublished = serviceClient("approved", "unpublished");
    vi.mocked(createClient).mockReturnValue(unpublished as never);
    vi.mocked(createAdminSessionClient).mockResolvedValue(guestSession() as never);
    vi.mocked(createSupabaseServerClient).mockResolvedValue(guestSession() as never);
    await expect(downloadAuthorizedMedia(ids.media)).rejects.toMatchObject({ status: 404 });
  });

  it("never caches media that is only readable by a signed-in owner or admin", async () => {
    const owner = { auth: { getUser: vi.fn(async () => ({ data: { user: { id: ids.owner } }, error: null })) } };
    const client = serviceClient("draft", "not_published");
    (client.from as ReturnType<typeof vi.fn>).mockImplementation((table: string) => table === "profiles"
      ? single({ role: "student", account_status: "active" })
      : single({ id: ids.media, revision_id: ids.revision, media_type: "image", storage_key: "k", mime_type: "image/jpeg", validation_status: "accepted",
        project_revisions: { id: ids.revision, project_id: ids.project, status: "draft",
          projects: { id: ids.project, owner_id: ids.owner, publication_state: "not_published", published_revision_id: null } } }));
    vi.mocked(createClient).mockReturnValue(client as never);
    vi.mocked(createAdminSessionClient).mockResolvedValue(guestSession() as never);
    vi.mocked(createSupabaseServerClient).mockResolvedValue(owner as never);
    expect((await downloadAuthorizedMedia(ids.media)).isPublic).toBe(false);
    expect((await downloadAuthorizedMedia(ids.media)).isPublic).toBe(false);
    expect(client.download).toHaveBeenCalledTimes(2);
  });
});
