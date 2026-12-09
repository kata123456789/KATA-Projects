import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/data/public", () => ({ getPublicProjects: vi.fn() }));
vi.mock("@/lib/auth/viewer", () => ({ getCurrentViewer: vi.fn() }));
vi.mock("@/lib/data/saved", () => ({ getSavedIdsAmong: vi.fn() }));

import { getPublicProjects } from "@/lib/data/public";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { getSavedIdsAmong } from "@/lib/data/saved";
import { GET } from "../app/api/projects/route";

const projectsMock = vi.mocked(getPublicProjects);
const viewerMock = vi.mocked(getCurrentViewer);
const savedMock = vi.mocked(getSavedIdsAmong);
const id = "11111111-1111-4111-8111-111111111111";
const page = { page: 2, pageSize: 12, total: 25, totalPages: 3, items: [{ id }] };

describe("public Show more endpoint", () => {
  beforeEach(() => {
    projectsMock.mockReset(); viewerMock.mockReset(); savedMock.mockReset();
    projectsMock.mockResolvedValue(page as never);
  });

  it("passes bounded filters to the approved public query and skips bookmark reads for guests", async () => {
    viewerMock.mockResolvedValue({ signedIn: false } as never);
    const response = await GET(new Request("http://localhost/api/projects?q=water&category=biology&year=2025&sort=oldest&page=2"));
    expect(projectsMock).toHaveBeenCalledWith({ q: "water", categories: ["biology"], years: [2025], sort: "oldest", page: 2 });
    expect(savedMock).not.toHaveBeenCalled();
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ ...page, savedIds: [] });
  });

  it("loads bookmark state only for the signed-in user and returned page", async () => {
    viewerMock.mockResolvedValue({ signedIn: true } as never);
    savedMock.mockResolvedValue([id]);
    const response = await GET(new Request("http://localhost/api/projects?page=2"));
    expect(savedMock).toHaveBeenCalledWith([id]);
    expect((await response.json()).savedIds).toEqual([id]);
  });

  it("returns a controlled error if the public query fails", async () => {
    viewerMock.mockResolvedValue({ signedIn: false } as never);
    projectsMock.mockRejectedValue(new Error("database details"));
    const response = await GET(new Request("http://localhost/api/projects?page=2"));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Could not load projects." });
  });
});
