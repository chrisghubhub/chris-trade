import type { AppState } from "./types";

const STORAGE_KEY = "argus-demo-state-v5";

interface DurableState {
  currentProjectId: string;
  projects: AppState["projects"];
  workspace: Pick<AppState["workspace"], "selectedSymbol" | "timeframe" | "rightPanel" | "bottomTab" | "context">;
}

export function loadProjectState(fallback: AppState): AppState {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY); if (!raw) return fallback;
    const saved = JSON.parse(raw) as DurableState;
    return { ...fallback, currentProjectId: saved.currentProjectId ?? fallback.currentProjectId, projects: saved.projects ?? fallback.projects, workspace: { ...fallback.workspace, ...saved.workspace } };
  } catch { return fallback; }
}

export function saveProjectState(state: AppState) {
  if (typeof window === "undefined") return;
  const durable: DurableState = { currentProjectId: state.currentProjectId, projects: state.projects, workspace: { selectedSymbol: state.workspace.selectedSymbol, timeframe: state.workspace.timeframe, rightPanel: state.workspace.rightPanel, bottomTab: state.workspace.bottomTab, context: state.workspace.context } };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(durable));
}
