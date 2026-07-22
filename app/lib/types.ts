export type Intent =
  | "SEARCH_ENTITY" | "NAVIGATE_VIEW" | "EXPLAIN_MOVE" | "SHOW_NEWS_IMPACT"
  | "SHOW_FUNDAMENTAL_CHANGE" | "SHOW_COUNTEREVIDENCE" | "EXPLAIN_EVENT"
  | "COMPARE_SECURITIES" | "MODIFY_WORKSPACE" | "PROJECT_ACTION"
  | "SUMMARIZE_DELTA" | "UNDO_ACTION" | "TRADE_PREPARE" | "CREATE_AGENT_CONCEPT"
  | "CREATE_PROJECT" | "REFERENCE_CONTEXT" | "UNKNOWN";

export type ActionType =
  | "OPEN_SECURITY" | "SET_TIME_RANGE" | "SET_RIGHT_PANEL" | "SHOW_MOVE_ANALYSIS"
  | "SHOW_NEWS_IMPACT" | "SHOW_FUNDAMENTAL_CHANGE" | "SHOW_COUNTEREVIDENCE"
  | "SHOW_EVENT_DETAIL" | "SHOW_UNSUPPORTED" | "REPLACE_WATCHLIST"
  | "CREATE_COMPARISON_VIEW" | "OPEN_PROJECT" | "SAVE_TO_PROJECT"
  | "UPDATE_MONITORING_RULE" | "SHOW_SINCE_LAST_VISIT" | "UNDO_ACTION_BY_ID"
  | "PREPARE_ORDER_DRAFT" | "CONFIRM_ORDER_DRAFT" | "CANCEL_ORDER_DRAFT"
  | "RETURN_CHART" | "SET_BOTTOM_TAB" | "CLEAR_PREVIEW" | "OPEN_RESEARCH"
  | "CREATE_PROJECT" | "SAVE_VIEW_TO_PROJECT" | "SAVE_NOTE_TO_PROJECT"
  | "ADD_SYMBOLS_TO_WATCHLIST" | "PIN_GENERATED_VIEW" | "REFERENCE_GENERATED_VIEW"
  | "CREATE_EARNINGS_VIEW" | "OPEN_SECRETARY" | "CLEAR_CONTEXT_ITEM";

export type ResultPlacement =
  | "INLINE_CHAT_CARD" | "CENTER_CANVAS" | "LEFT_PANEL_PREVIEW" | "RIGHT_PANEL"
  | "PROJECT_PANEL" | "CONFIRMATION_MODAL" | "FULL_RESEARCH_DRAWER" | "EVENT_POPOVER";

export type InsightKind = "move" | "news" | "fundamental" | "counterevidence";
export type CanvasMode = "chart" | "comparison" | "since-last" | "insight" | "earnings";
export type ChatMode = "focused" | "expanded";
export type VoicePhase = "idle" | "listening" | "transcribing" | "ready" | "executing" | "error";
export type ReceiptStatus = "completed" | "preview" | "prepared" | "undone" | "expired";

export interface Stock {
  symbol: string; name: string; price: number; change: number; sector: string;
  pe: number; epsRevision: number; marketCap: string; volume: string;
  market: string; exchange: string; currency: string; aliases: string[];
}

export interface ProjectActivity {
  id: string; type: "system" | "user"; summary: string; timestamp: string;
}

export interface ProjectState {
  id: string; name: string; thesis: string; watchlist: string[]; monitoringRules: string[];
  memory: string[]; activity: ProjectActivity[]; lastVisitedAt: string; sinceLastCount: number;
  savedViews: SavedView[]; notes: ProjectNote[]; layoutState: string;
  chatContextSummary: string; trackingTasks: TrackingTask[]; createdAt: string;
  pinnedViewIds: string[]; lastWorkspace: ProjectWorkspaceSnapshot | null;
}

export interface QuarterPoint { quarter: string; value: number; unit: string; direction: "up" | "flat" | "down"; }
export interface ComparisonSeries { symbol: string; metric: string; quarters: QuarterPoint[]; driver: string; managementExample: string; counterRisk: string; }
export interface GeneratedViewSnapshot {
  id: string; canvasMode: CanvasMode; kind: "comparison" | "analysis" | "earnings" | "since-last";
  symbols: string[]; timeframe: string; summary: string; generatedAt: string; dataAsOf: string;
  isDemo: true; insightKind?: InsightKind; quarterlySeries?: ComparisonSeries[];
}
export interface ProjectWorkspaceSnapshot {
  canvasMode: CanvasMode; selectedSymbol: string; timeframe: string; rightPanel: string;
  comparisonSymbols: string[]; insightKind: InsightKind; generatedView: GeneratedViewSnapshot | null;
  context: WorkspaceContext;
}
export interface SavedView extends GeneratedViewSnapshot { title: string; savedAt: string; }
export interface ProjectNote { id: string; title: string; body: string; sourceViewId: string | null; createdAt: string; }
export interface TrackingTask { id: string; prompt: string; status: "concept" | "waiting"; permission: "analysis-only"; createdAt: string; }

export interface WorkspaceContext {
  selectedSymbols: string[]; currentGeneratedViewId: string | null;
  lastComparedSymbols: string[]; lastModifiedCollection: string[];
  referencedComponentId: string | null; pinnedGeneratedViewIds: string[];
  currentProjectId: string; currentTimeframe: string; currentRightPanel: string;
  recentAnalysisType: string | null; recentResult: { id: string; type: string; symbols: string[]; summary: string } | null;
}

export interface WatchlistPreview {
  title: string; nextSymbols: string[]; keep: string[]; add: string[]; remove: string[];
}

export interface OrderDraft {
  symbol: string; side: "买入" | "卖出"; quantity: number; orderType: "市价单" | "限价单";
  simulatedPrice: number; estimatedAmount: number; source: "chat" | "manual";
}

export interface InlineResult {
  title: string; summary: string; details: string[]; placement: ResultPlacement;
  kind: "action" | "analysis" | "error"; actionId?: string; canOpenResearch?: boolean;
  persistent?: boolean; canInspectActions?: boolean;
}

export interface EventPopoverState {
  id: string; index: 1 | 2; symbol: string; title: string; time: string;
  priceMove: string; cause: string; evidence: string; thesisImpact: string;
}

export interface WorkspaceState {
  selectedSymbol: string; timeframe: string; rightPanel: string; bottomTab: string;
  canvasMode: CanvasMode; comparisonSymbols: string[]; chartRevision: number;
  insightKind: InsightKind; highlightedEvents: boolean; watchlistPreview: WatchlistPreview | null;
  orderDraft: OrderDraft | null; orderModalOpen: boolean; inlineResult: InlineResult | null;
  eventPopover: EventPopoverState | null; projectDrawerOpen: boolean;
  researchDrawerOpen: boolean; researchTab: string; secretaryModalOpen: boolean;
  secretaryPrompt: string; context: WorkspaceContext;
  generatedView: GeneratedViewSnapshot | null;
}

export interface AppState {
  currentProjectId: string; projects: ProjectState[]; workspace: WorkspaceState;
}

export interface ActionSpec {
  type: ActionType; payload?: Record<string, unknown>; placement: ResultPlacement;
}

export interface RoutedCommand {
  raw: string; intent: Intent; actions: ActionSpec[]; summary: string;
}

export type InversePatch =
  | { kind: "workspace"; field: "selectedSymbol" | "timeframe" | "rightPanel" | "bottomTab" | "canvasMode" | "comparisonSymbols" | "insightKind" | "context"; value: unknown }
  | { kind: "watchlist"; projectId: string; name: string; watchlist: string[]; activityIds: string[] }
  | { kind: "project-memory"; projectId: string; memory: string; existed: boolean; activityIds: string[] }
  | { kind: "project-rule"; projectId: string; rule: string; existed: boolean; activityIds: string[] }
  | { kind: "project-switch"; projectId: string; workspace: ProjectWorkspaceSnapshot }
  | { kind: "view-snapshot"; value: ProjectWorkspaceSnapshot }
  | { kind: "project-snapshot"; projects: ProjectState[]; currentProjectId: string; workspace: ProjectWorkspaceSnapshot };

export interface ReceiptStep { type: ActionType; label: string; affectedArea: string; }

export interface ActionReceipt {
  actionId: string; intent: Intent; summary: string; affectedArea: string;
  actions: ActionType[]; inverse: InversePatch[]; timestamp: string; undoable: boolean;
  status: ReceiptStatus; steps: ReceiptStep[];
}

export interface ExecutionResult {
  state: AppState; receipts: ActionReceipt[]; undoneActionId?: string;
}
