export type Intent =
  | "SEARCH_ENTITY" | "NAVIGATE_VIEW" | "EXPLAIN_MOVE" | "SHOW_NEWS_IMPACT"
  | "SHOW_FUNDAMENTAL_CHANGE" | "SHOW_COUNTEREVIDENCE" | "EXPLAIN_EVENT"
  | "COMPARE_SECURITIES" | "MODIFY_WORKSPACE" | "PROJECT_ACTION"
  | "SUMMARIZE_DELTA" | "UNDO_ACTION" | "TRADE_PREPARE" | "UNKNOWN";

export type ActionType =
  | "OPEN_SECURITY" | "SET_TIME_RANGE" | "SET_RIGHT_PANEL" | "SHOW_MOVE_ANALYSIS"
  | "SHOW_NEWS_IMPACT" | "SHOW_FUNDAMENTAL_CHANGE" | "SHOW_COUNTEREVIDENCE"
  | "SHOW_EVENT_DETAIL" | "SHOW_UNSUPPORTED" | "REPLACE_WATCHLIST"
  | "CREATE_COMPARISON_VIEW" | "OPEN_PROJECT" | "SAVE_TO_PROJECT"
  | "UPDATE_MONITORING_RULE" | "SHOW_SINCE_LAST_VISIT" | "UNDO_ACTION_BY_ID"
  | "PREPARE_ORDER_DRAFT" | "CONFIRM_ORDER_DRAFT" | "CANCEL_ORDER_DRAFT"
  | "RETURN_CHART" | "SET_BOTTOM_TAB" | "CLEAR_PREVIEW" | "OPEN_RESEARCH";

export type ResultPlacement =
  | "INLINE_CHAT_CARD" | "CENTER_CANVAS" | "LEFT_PANEL_PREVIEW" | "RIGHT_PANEL"
  | "PROJECT_PANEL" | "CONFIRMATION_MODAL" | "FULL_RESEARCH_DRAWER" | "EVENT_POPOVER";

export type InsightKind = "move" | "news" | "fundamental" | "counterevidence";
export type CanvasMode = "chart" | "comparison" | "since-last" | "insight";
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
  researchDrawerOpen: boolean; researchTab: string;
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
  | { kind: "workspace"; field: "selectedSymbol" | "timeframe" | "rightPanel" | "bottomTab" | "canvasMode" | "comparisonSymbols" | "insightKind"; value: unknown }
  | { kind: "watchlist"; projectId: string; name: string; watchlist: string[]; activityIds: string[] }
  | { kind: "project-memory"; projectId: string; memory: string; existed: boolean; activityIds: string[] }
  | { kind: "project-rule"; projectId: string; rule: string; existed: boolean; activityIds: string[] }
  | { kind: "project-switch"; projectId: string; selectedSymbol: string; canvasMode: CanvasMode };

export interface ActionReceipt {
  actionId: string; intent: Intent; summary: string; affectedArea: string;
  actions: ActionType[]; inverse: InversePatch[]; timestamp: string; undoable: boolean;
  status: ReceiptStatus;
}

export interface ExecutionResult {
  state: AppState; receipts: ActionReceipt[]; undoneActionId?: string;
}
