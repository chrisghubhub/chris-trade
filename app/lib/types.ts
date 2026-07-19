export type Intent =
  | "SEARCH_ENTITY" | "NAVIGATE_VIEW" | "ANSWER_CONTEXTUAL" | "MUTATE_UI"
  | "COMPARE_CREATE" | "PROJECT_MANAGE" | "SUMMARIZE_DELTA" | "UNDO_ACTION"
  | "TRADE_PREPARE" | "UNKNOWN";

export type ActionType =
  | "OPEN_SECURITY" | "SET_TIME_RANGE" | "SET_RIGHT_PANEL" | "HIGHLIGHT_EVENTS"
  | "REPLACE_WATCHLIST" | "CREATE_COMPARISON_VIEW" | "OPEN_PROJECT" | "SAVE_TO_PROJECT"
  | "UPDATE_MONITORING_RULE" | "SHOW_SINCE_LAST_VISIT" | "UNDO_LAST_ACTION"
  | "PREPARE_ORDER_DRAFT" | "CONFIRM_ORDER_DRAFT" | "CANCEL_ORDER_DRAFT"
  | "RETURN_CHART" | "SET_BOTTOM_TAB" | "CLEAR_PREVIEW";

export type ResultPlacement =
  | "INLINE_CHAT_CARD" | "CENTER_CANVAS" | "LEFT_PANEL_PREVIEW" | "RIGHT_PANEL"
  | "PROJECT_PANEL" | "CONFIRMATION_MODAL" | "FULL_RESEARCH_DRAWER";

export type CanvasMode = "chart" | "comparison" | "since-last";
export type ChatMode = "collapsed" | "focused" | "expanded";
export type VoicePhase = "idle" | "listening" | "transcribing" | "ready" | "executing" | "error";

export interface Stock {
  symbol: string; name: string; price: number; change: number; sector: string;
  pe: number; epsRevision: number; marketCap: string; volume: string;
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
  actionId?: string; canOpenResearch?: boolean;
}

export interface WorkspaceState {
  selectedSymbol: string; timeframe: string; rightPanel: string; bottomTab: string;
  canvasMode: CanvasMode; comparisonSymbols: string[]; chartRevision: number;
  highlightedEvents: boolean; watchlistPreview: WatchlistPreview | null;
  orderDraft: OrderDraft | null; orderModalOpen: boolean; inlineResult: InlineResult | null;
  projectDrawerOpen: boolean; researchDrawerOpen: boolean; researchTab: string;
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

export interface ActionReceipt {
  actionId: string; intent: Intent; summary: string; affectedArea: string;
  actions: ActionType[];
  previousState: AppState; nextState: AppState; timestamp: string; undoable: boolean;
  status: "completed" | "preview" | "prepared" | "undone";
}

export interface ExecutionResult {
  state: AppState; receipts: ActionReceipt[]; undoneActionId?: string;
}
