import type { AppState, ProjectState, WorkspaceState } from "./types";

// Keep the historical key so existing users do not lose local demo state.
const STORAGE_KEY = "argus-demo-state-v5";

type DurableWorkspace = Pick<WorkspaceState,
  "selectedSymbol" | "timeframe" | "rightPanel" | "bottomTab" | "canvasMode" |
  "comparisonSymbols" | "chartRevision" | "insightKind" | "context" | "generatedView">;

interface DurableState { currentProjectId: string; projects: ProjectState[]; workspace: DurableWorkspace; }

const durableWorkspace = (workspace: WorkspaceState): DurableWorkspace => ({
  selectedSymbol: workspace.selectedSymbol,
  timeframe: workspace.timeframe,
  rightPanel: workspace.rightPanel,
  bottomTab: workspace.bottomTab,
  canvasMode: workspace.canvasMode,
  comparisonSymbols: workspace.comparisonSymbols,
  chartRevision: workspace.chartRevision,
  insightKind: workspace.insightKind,
  context: workspace.context,
  generatedView: workspace.generatedView,
});

function normalizeProject(saved: Partial<ProjectState>, fallback: ProjectState): ProjectState {
  return {
    ...fallback,
    ...saved,
    savedViews: saved.savedViews ?? fallback.savedViews,
    notes: saved.notes ?? fallback.notes,
    trackingTasks: saved.trackingTasks ?? fallback.trackingTasks,
    pinnedViewIds: saved.pinnedViewIds ?? [],
    lastWorkspace: saved.lastWorkspace ?? null,
  };
}

export function serializeProjectState(state: AppState): DurableState {
  return { currentProjectId: state.currentProjectId, projects: state.projects, workspace: durableWorkspace(state.workspace) };
}

export function loadProjectState(fallback: AppState): AppState {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<DurableState>;
    const projects = (saved.projects ?? fallback.projects).map((item) => normalizeProject(item, fallback.projects.find((fallbackProject) => fallbackProject.id === item.id) ?? fallback.projects[0]));
    const currentProjectId = projects.some((project) => project.id === saved.currentProjectId) ? saved.currentProjectId! : fallback.currentProjectId;
    return { ...fallback, currentProjectId, projects, workspace: { ...fallback.workspace, ...saved.workspace, context: { ...fallback.workspace.context, ...saved.workspace?.context, currentProjectId } } };
  } catch {
    return fallback;
  }
}

export function saveProjectState(state: AppState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeProjectState(state)));
}

export function markProjectDeparture(state: AppState, iso = new Date().toISOString()): AppState {
  const next = structuredClone(state);
  const current = next.projects.find((project) => project.id === next.currentProjectId);
  if (!current) return next;
  current.lastVisitedAt = iso;
  current.lastWorkspace = {
    canvasMode: next.workspace.canvasMode,
    selectedSymbol: next.workspace.selectedSymbol,
    timeframe: next.workspace.timeframe,
    rightPanel: next.workspace.rightPanel,
    comparisonSymbols: next.workspace.comparisonSymbols,
    insightKind: next.workspace.insightKind,
    generatedView: next.workspace.generatedView,
    context: next.workspace.context,
  };
  return next;
}
