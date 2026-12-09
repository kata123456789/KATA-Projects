"use client";

import { useRef, useState } from "react";
import { toggleSavedProject } from "@/app/actions/saved-projects";

/** One state owner per grid, so every card updates immediately and duplicate clicks serialize. */
export function useSavedProjects(initialIds: readonly string[]) {
  const [savedIds, setSavedIds] = useState(() => new Set(initialIds));
  const pendingIds = useRef(new Set<string>());

  function mergeIds(ids: readonly string[]) {
    setSavedIds(current => new Set([...current, ...ids]));
  }

  async function toggle(projectId: string, nextSaved: boolean) {
    if (pendingIds.current.has(projectId)) return;
    pendingIds.current.add(projectId);
    setSavedIds(current => {
      const next = new Set(current);
      if (nextSaved) next.add(projectId);
      else next.delete(projectId);
      return next;
    });
    try {
      await toggleSavedProject(projectId, nextSaved);
    } catch (error) {
      setSavedIds(current => {
        const next = new Set(current);
        if (nextSaved) next.delete(projectId);
        else next.add(projectId);
        return next;
      });
      throw error;
    } finally {
      pendingIds.current.delete(projectId);
    }
  }

  return { savedIds, toggle, mergeIds };
}
