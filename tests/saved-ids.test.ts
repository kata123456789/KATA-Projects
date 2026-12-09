import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/viewer", () => ({ getCurrentStudentId: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

import { getCurrentStudentId } from "@/lib/auth/viewer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSavedIdsAmong } from "@/lib/data/saved";

const studentMock = vi.mocked(getCurrentStudentId);
const clientMock = vi.mocked(createSupabaseServerClient);
const userId = "22222222-2222-4222-8222-222222222222";
const a = "11111111-1111-4111-8111-111111111111";
const b = "33333333-3333-4333-8333-333333333333";

describe("bookmark state lookup", () => {
  beforeEach(() => { studentMock.mockReset(); clientMock.mockReset(); });

  it("skips the query for guests and empty lists", async () => {
    studentMock.mockResolvedValue(null);
    expect(await getSavedIdsAmong([a])).toEqual([]);
    studentMock.mockResolvedValue(userId);
    expect(await getSavedIdsAmong([])).toEqual([]);
    expect(clientMock).not.toHaveBeenCalled();
  });

  it("scopes to the signed-in student and the requested projects only", async () => {
    studentMock.mockResolvedValue(userId);
    const query = { select: vi.fn(), eq: vi.fn(), in: vi.fn() };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.in.mockResolvedValue({ data: [{ project_id: a }], error: null });
    clientMock.mockResolvedValue({ from: () => query } as never);
    expect(await getSavedIdsAmong([a, b, a])).toEqual([a]);
    expect(query.eq).toHaveBeenCalledWith("user_id", userId);
    expect(query.in).toHaveBeenCalledWith("project_id", [a, b]);
  });

  it("surfaces a controlled error when the read fails", async () => {
    studentMock.mockResolvedValue(userId);
    const query = { select: vi.fn(), eq: vi.fn(), in: vi.fn() };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.in.mockResolvedValue({ data: null, error: { message: "db detail" } });
    clientMock.mockResolvedValue({ from: () => query } as never);
    await expect(getSavedIdsAmong([a])).rejects.toThrow("Could not load saved projects.");
  });
});
