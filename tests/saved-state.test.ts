import { beforeEach, describe, expect, it, vi } from "vitest";

const testState = vi.hoisted(() => ({
  saved: undefined as Set<string> | undefined,
  pending: { current: new Set<string>() },
}));
vi.mock("react", () => ({
  useState: (initial: () => Set<string>) => {
    testState.saved ??= initial();
    return [testState.saved, (update: (current: Set<string>) => Set<string>) => { testState.saved = update(testState.saved!); }];
  },
  useRef: () => testState.pending,
}));
vi.mock("@/app/actions/saved-projects", () => ({ toggleSavedProject: vi.fn() }));

import { toggleSavedProject } from "@/app/actions/saved-projects";
import { useSavedProjects } from "../components/browse/useSavedProjects";

const action = vi.mocked(toggleSavedProject);
const id = "aaaaaaaa-0000-4000-8000-000000000001";

describe("optimistic bookmark state", () => {
  beforeEach(() => {
    testState.saved = undefined;
    testState.pending.current.clear();
    action.mockReset();
  });

  it("fills immediately, blocks a rapid duplicate, and rolls back after failure", async () => {
    let rejectRequest: (error: Error) => void = () => {};
    action.mockReturnValue(new Promise<void>((_resolve, reject) => { rejectRequest = reject; }));
    const state = useSavedProjects([]);
    const first = state.toggle(id, true);
    expect(useSavedProjects([]).savedIds.has(id)).toBe(true);
    await state.toggle(id, true);
    expect(action).toHaveBeenCalledTimes(1);
    rejectRequest(new Error("Network error"));
    await expect(first).rejects.toThrow("Network error");
    expect(useSavedProjects([]).savedIds.has(id)).toBe(false);
  });

  it("removes immediately and restores a saved item after failure", async () => {
    action.mockRejectedValue(new Error("Permission denied"));
    const state = useSavedProjects([id]);
    const request = state.toggle(id, false);
    expect(useSavedProjects([id]).savedIds.has(id)).toBe(false);
    await expect(request).rejects.toThrow("Permission denied");
    expect(useSavedProjects([id]).savedIds.has(id)).toBe(true);
  });
});
