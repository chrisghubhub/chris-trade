import type { AppState } from "./types";

const STORAGE_KEY = "argus-demo-state-v3";

export function loadProjectState(fallback: AppState): AppState {
  if (typeof window === "undefined") return fallback;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? { ...fallback, ...JSON.parse(saved) } : fallback;
  } catch {
    return fallback;
  }
}

export function saveProjectState(state: AppState) {
  if (typeof window === "undefined") return;
  const serializable = { ...state, workspace: { ...state.workspace, orderModalOpen: false, researchDrawerOpen: false, projectDrawerOpen: false } };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
}
