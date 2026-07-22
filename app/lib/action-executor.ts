import { quarterlyComparisonSeries, stockBySymbol } from "./demo-data";
import type { ActionReceipt, ActionSpec, AppState, ExecutionResult, GeneratedViewSnapshot, InlineResult, Intent, InversePatch, ProjectWorkspaceSnapshot, RoutedCommand } from "./types";

const clone = <T,>(value: T): T => structuredClone(value);
const nowLabel = () => new Date().toLocaleString("zh-CN", { hour12: false });

function affectedArea(action: ActionSpec["type"]) {
  if (["OPEN_SECURITY", "SET_TIME_RANGE", "SHOW_MOVE_ANALYSIS", "SHOW_NEWS_IMPACT", "SHOW_FUNDAMENTAL_CHANGE", "SHOW_COUNTEREVIDENCE", "CREATE_COMPARISON_VIEW", "CREATE_EARNINGS_VIEW", "RETURN_CHART", "SHOW_SINCE_LAST_VISIT"].includes(action)) return "中央画布";
  if (["REPLACE_WATCHLIST", "ADD_SYMBOLS_TO_WATCHLIST", "CLEAR_PREVIEW"].includes(action)) return "左侧自选";
  if (action === "SET_RIGHT_PANEL") return "右侧面板";
  if (["OPEN_PROJECT", "CREATE_PROJECT", "SAVE_TO_PROJECT", "SAVE_VIEW_TO_PROJECT", "SAVE_NOTE_TO_PROJECT", "UPDATE_MONITORING_RULE"].includes(action)) return "Project";
  if (["PREPARE_ORDER_DRAFT", "CONFIRM_ORDER_DRAFT", "CANCEL_ORDER_DRAFT"].includes(action)) return "模拟订单";
  if (action === "SET_BOTTOM_TAB") return "账户与持仓";
  if (action === "OPEN_SECRETARY") return "投资秘书";
  return "工作区";
}

function actionLabel(action: ActionSpec) {
  const payload = action.payload ?? {};
  const labels: Partial<Record<ActionSpec["type"], string>> = {
    OPEN_SECURITY: `打开 ${String(payload.symbol ?? "证券")}`,
    SET_TIME_RANGE: `K 线切换到 ${String(payload.timeframe ?? "指定周期")}`,
    SET_RIGHT_PANEL: `右侧切换为 ${String(payload.panel ?? "面板")}`,
    SHOW_MOVE_ANALYSIS: "生成价格变化分析并标记关键事件",
    CREATE_COMPARISON_VIEW: `生成 ${(payload.symbols as string[] | undefined)?.join("、") ?? "多标的"} 比较页`,
    ADD_SYMBOLS_TO_WATCHLIST: "更新左侧 Project 自选",
    SAVE_VIEW_TO_PROJECT: "保存当前生成页面",
    SAVE_NOTE_TO_PROJECT: "生成并保存投资笔记",
    CREATE_PROJECT: `创建 ${String(payload.name ?? "Project")}`,
    OPEN_SECRETARY: "打开投资秘书概念任务",
  };
  return labels[action.type] ?? action.type.replaceAll("_", " ").toLowerCase();
}

function isUndoable(action: ActionSpec) {
  return ["OPEN_SECURITY", "SET_TIME_RANGE", "SET_RIGHT_PANEL", "SET_BOTTOM_TAB", "SHOW_MOVE_ANALYSIS", "SHOW_NEWS_IMPACT", "SHOW_FUNDAMENTAL_CHANGE", "SHOW_COUNTEREVIDENCE", "SHOW_SINCE_LAST_VISIT", "RETURN_CHART", "REPLACE_WATCHLIST", "ADD_SYMBOLS_TO_WATCHLIST", "CREATE_COMPARISON_VIEW", "CREATE_EARNINGS_VIEW", "OPEN_PROJECT", "CREATE_PROJECT", "SAVE_TO_PROJECT", "SAVE_VIEW_TO_PROJECT", "SAVE_NOTE_TO_PROJECT", "UPDATE_MONITORING_RULE", "PIN_GENERATED_VIEW"].includes(action.type) && action.payload?.preview !== true;
}

function inline(title: string, summary: string, details: string[], kind: InlineResult["kind"] = "action", canOpenResearch = false, persistent = false): InlineResult {
  return { title, summary, details, placement: "INLINE_CHAT_CARD", kind, canOpenResearch, persistent };
}

function viewSnapshot(state: AppState): ProjectWorkspaceSnapshot {
  const ws = state.workspace;
  return { canvasMode: ws.canvasMode, selectedSymbol: ws.selectedSymbol, timeframe: ws.timeframe, rightPanel: ws.rightPanel, comparisonSymbols: clone(ws.comparisonSymbols), insightKind: ws.insightKind, generatedView: clone(ws.generatedView), context: clone(ws.context) };
}

function generatedView(state: AppState, input: Omit<GeneratedViewSnapshot, "generatedAt" | "dataAsOf" | "isDemo">): GeneratedViewSnapshot {
  return { ...input, generatedAt: new Date().toISOString(), dataAsOf: "2026-07-21 16:00 CST · Demo snapshot", isDemo: true };
}

function inverseFor(state: AppState, action: ActionSpec): InversePatch[] {
  const ws = state.workspace; const project = state.projects.find((item) => item.id === state.currentProjectId)!;
  switch (action.type) {
    case "OPEN_SECURITY":
    case "SHOW_MOVE_ANALYSIS":
    case "SHOW_NEWS_IMPACT":
    case "SHOW_FUNDAMENTAL_CHANGE":
    case "SHOW_COUNTEREVIDENCE":
    case "SHOW_SINCE_LAST_VISIT":
    case "RETURN_CHART":
    case "CREATE_COMPARISON_VIEW":
    case "CREATE_EARNINGS_VIEW": return [{ kind: "view-snapshot", value: viewSnapshot(state) }];
    case "SET_TIME_RANGE": return [{ kind: "workspace", field: "timeframe", value: ws.timeframe }];
    case "SET_RIGHT_PANEL": return [{ kind: "workspace", field: "rightPanel", value: ws.rightPanel }];
    case "SET_BOTTOM_TAB": return [{ kind: "workspace", field: "bottomTab", value: ws.bottomTab }];
    case "REPLACE_WATCHLIST": return action.payload?.preview === true ? [] : [{ kind: "watchlist", projectId: project.id, name: project.name, watchlist: clone(project.watchlist), activityIds: project.activity.map((item) => item.id) }];
    case "OPEN_PROJECT": return [{ kind: "project-switch", projectId: state.currentProjectId, workspace: viewSnapshot(state) }];
    case "SAVE_TO_PROJECT": { const memory = String(action.payload?.memory ?? "保存当前分析结论与上下文"); return [{ kind: "project-memory", projectId: project.id, memory, existed: project.memory.includes(memory), activityIds: project.activity.map((item) => item.id) }]; }
    case "UPDATE_MONITORING_RULE": { const rule = String(action.payload?.rule ?? "反证风险优先"); return [{ kind: "project-rule", projectId: project.id, rule, existed: project.monitoringRules.includes(rule), activityIds: project.activity.map((item) => item.id) }]; }
    case "CREATE_PROJECT": case "SAVE_VIEW_TO_PROJECT": case "SAVE_NOTE_TO_PROJECT": case "ADD_SYMBOLS_TO_WATCHLIST": case "OPEN_SECRETARY": return [{ kind: "project-snapshot", projects: clone(state.projects), currentProjectId: state.currentProjectId, workspace: viewSnapshot(state) }];
    case "PIN_GENERATED_VIEW": return [{ kind: "workspace", field: "context", value: clone(ws.context) }];
    default: return [];
  }
}

function applyInverse(state: AppState, patches: InversePatch[]) {
  for (const patch of patches) {
    if (patch.kind === "workspace") Object.assign(state.workspace, { [patch.field]: clone(patch.value) });
    if (patch.kind === "project-switch") { state.currentProjectId = patch.projectId; Object.assign(state.workspace, clone(patch.workspace)); }
    if (patch.kind === "view-snapshot") {
      const laterRightPanel = state.workspace.rightPanel;
      const laterContextPanel = state.workspace.context.currentRightPanel;
      Object.assign(state.workspace, clone(patch.value));
      state.workspace.rightPanel = laterRightPanel;
      state.workspace.context.currentRightPanel = laterContextPanel;
    }
    if (patch.kind === "watchlist") { const project = state.projects.find((item) => item.id === patch.projectId); if (project) { project.name = patch.name; project.watchlist = clone(patch.watchlist); project.activity = project.activity.filter((item) => patch.activityIds.includes(item.id)); } }
    if (patch.kind === "project-memory") { const project = state.projects.find((item) => item.id === patch.projectId); if (project) { if (!patch.existed) project.memory = project.memory.filter((item) => item !== patch.memory); project.activity = project.activity.filter((item) => patch.activityIds.includes(item.id)); } }
    if (patch.kind === "project-rule") { const project = state.projects.find((item) => item.id === patch.projectId); if (project) { if (!patch.existed) project.monitoringRules = project.monitoringRules.filter((item) => item !== patch.rule); project.activity = project.activity.filter((item) => patch.activityIds.includes(item.id)); } }
    if (patch.kind === "project-snapshot") { state.projects = clone(patch.projects); state.currentProjectId = patch.currentProjectId; Object.assign(state.workspace, clone(patch.workspace)); }
  }
  return state;
}

function clearTransientForNavigation(state: AppState) {
  state.workspace.inlineResult = null; state.workspace.eventPopover = null; state.workspace.watchlistPreview = null;
}

function setGeneratedContext(state: AppState, snapshot: GeneratedViewSnapshot) {
  const ws = state.workspace;
  ws.generatedView = snapshot;
  ws.context.currentGeneratedViewId = snapshot.id;
  ws.context.currentProjectId = state.currentProjectId;
  ws.context.currentTimeframe = snapshot.timeframe;
  ws.context.currentRightPanel = ws.rightPanel;
  ws.context.recentAnalysisType = snapshot.kind;
  ws.context.recentResult = { id: snapshot.id, type: snapshot.kind, symbols: snapshot.symbols, summary: snapshot.summary };
}

function applyAction(state: AppState, action: ActionSpec) {
  const ws = state.workspace; const payload = action.payload ?? {};
  const project = state.projects.find((item) => item.id === state.currentProjectId)!;
  switch (action.type) {
    case "OPEN_SECURITY": clearTransientForNavigation(state); ws.selectedSymbol = String(payload.symbol ?? "NVDA"); ws.canvasMode = "chart"; ws.generatedView = null; ws.context.selectedSymbols = [ws.selectedSymbol]; ws.context.currentGeneratedViewId = null; ws.context.currentProjectId = state.currentProjectId; ws.context.recentAnalysisType = null; ws.context.recentResult = null; ws.inlineResult = inline("已打开证券", `${ws.selectedSymbol} 已载入中央行情区。`, ["保留当前 Project 与面板布局"]); break;
    case "SET_TIME_RANGE": ws.eventPopover = null; ws.timeframe = String(payload.timeframe ?? "1月"); ws.context.currentTimeframe = ws.timeframe; ws.chartRevision += 1; ws.inlineResult = inline("周期已切换", `K 线已切换到 ${ws.timeframe}。`, ["价格、成交量与事件标记已重算"]); break;
    case "SET_RIGHT_PANEL": ws.rightPanel = String(payload.panel ?? "盘口"); ws.context.currentRightPanel = ws.rightPanel; ws.inlineResult = inline("右侧面板已切换", `当前显示：${ws.rightPanel}`, ["中央行情保持不变"]); break;
    case "SET_BOTTOM_TAB": ws.bottomTab = String(payload.tab ?? "持仓"); ws.inlineResult = inline("交易抽屉已切换", `当前显示：${ws.bottomTab}`, ["点击当前标签或拖拽手柄可收起"]); break;
    case "SHOW_MOVE_ANALYSIS": if (payload.symbol && stockBySymbol[String(payload.symbol)]) ws.selectedSymbol = String(payload.symbol); ws.canvasMode = "insight"; ws.insightKind = "move"; ws.eventPopover = null; ws.context.selectedSymbols = [ws.selectedSymbol]; ws.context.referencedComponentId = "move-analysis"; setGeneratedContext(state, generatedView(state, { id: `view-move-${ws.selectedSymbol}`, canvasMode: "insight", kind: "analysis", symbols: [ws.selectedSymbol], timeframe: ws.timeframe, insightKind: "move", summary: `${ws.selectedSymbol} ${ws.timeframe} 价格变化、关键证据与反证` })); break;
    case "SHOW_NEWS_IMPACT": if (payload.symbol && stockBySymbol[String(payload.symbol)]) ws.selectedSymbol = String(payload.symbol); ws.canvasMode = "insight"; ws.insightKind = "news"; ws.eventPopover = null; ws.context.selectedSymbols = [ws.selectedSymbol]; setGeneratedContext(state, generatedView(state, { id: `view-news-${ws.selectedSymbol}`, canvasMode: "insight", kind: "analysis", symbols: [ws.selectedSymbol], timeframe: ws.timeframe, insightKind: "news", summary: `${ws.selectedSymbol} 最新消息的影响路径` })); break;
    case "SHOW_FUNDAMENTAL_CHANGE": if (payload.symbol && stockBySymbol[String(payload.symbol)]) ws.selectedSymbol = String(payload.symbol); ws.canvasMode = "insight"; ws.insightKind = "fundamental"; ws.eventPopover = null; ws.context.selectedSymbols = [ws.selectedSymbol]; setGeneratedContext(state, generatedView(state, { id: `view-fundamental-${ws.selectedSymbol}`, canvasMode: "insight", kind: "analysis", symbols: [ws.selectedSymbol], timeframe: ws.timeframe, insightKind: "fundamental", summary: `${ws.selectedSymbol} 基本面变化与验证项` })); break;
    case "SHOW_COUNTEREVIDENCE": if (payload.symbol && stockBySymbol[String(payload.symbol)]) ws.selectedSymbol = String(payload.symbol); ws.canvasMode = "insight"; ws.insightKind = "counterevidence"; ws.eventPopover = null; ws.context.selectedSymbols = [ws.selectedSymbol]; setGeneratedContext(state, generatedView(state, { id: `view-risk-${ws.selectedSymbol}`, canvasMode: "insight", kind: "analysis", symbols: [ws.selectedSymbol], timeframe: ws.timeframe, insightKind: "counterevidence", summary: `${ws.selectedSymbol} 反证风险与失效条件` })); break;
    case "SHOW_EVENT_DETAIL": { ws.inlineResult = null; const index = Number(payload.index) === 2 ? 2 : 1; const id = `${ws.selectedSymbol}-event-${index}`; if (ws.eventPopover?.id === id) ws.eventPopover = null; else ws.eventPopover = index === 1 ? { id, index, symbol: ws.selectedSymbol, title: "交付节奏更新", time: "今天 11:24", priceMove: "+1.6% / 42 分钟", cause: "合作伙伴上调机架级交付预期", evidence: "两条示例来源一致；时间新鲜度高", thesisImpact: "强化交付向盈利兑现的判断" } : { id, index, symbol: ws.selectedSymbol, title: "客户 CapEx 样本上修", time: "今天 10:58", priceMove: "+0.9% / 28 分钟", cause: "云客户资本开支增速预期上调", evidence: "客户指引交叉验证；供应链归因待确认", thesisImpact: "提高需求持续性的置信度" }; break; }
    case "SHOW_UNSUPPORTED": ws.inlineResult = inline("当前 Demo 暂不支持这个任务", `“${String(payload.question ?? "该请求")}”没有可靠的可执行映射。`, ["可尝试：打开英伟达", "比较 NVDA 和 AVGO", "解释今日变化", "我离开后发生了什么"], "error"); break;
    case "OPEN_RESEARCH": ws.researchDrawerOpen = true; ws.researchTab = "总览"; ws.inlineResult = null; ws.eventPopover = null; break;
    case "REPLACE_WATCHLIST": {
      const nextSymbols = (payload.symbols as string[]) ?? ["NVDA", "AVGO", "TSM", "VRT", "CEG", "ANET"];
      if (payload.preview === true) { ws.watchlistPreview = { title: String(payload.title ?? "美国 AI 基础设施"), nextSymbols, keep: project.watchlist.filter((s) => nextSymbols.includes(s)), add: nextSymbols.filter((s) => !project.watchlist.includes(s)), remove: project.watchlist.filter((s) => !nextSymbols.includes(s) && !["NVDA", "TSM", "VRT", "AMD"].includes(s)) }; ws.inlineResult = inline("已生成自选 Diff", "左侧显示保留、加入和移除项；持仓标的不会被移除。", ["应用前不会修改 Project", "应用后支持定向 Undo"], "analysis"); }
      else { project.watchlist = nextSymbols; project.name = String(payload.title ?? project.name); project.activity.unshift({ id: `activity-${Date.now()}-${Math.random()}`, type: "user", summary: "用户确认应用了自选组变更", timestamp: nowLabel() }); ws.watchlistPreview = null; ws.inlineResult = inline("自选组已更新", `当前列表包含 ${project.watchlist.length} 个标的。`, ["持仓标的已保留", "Undo 只恢复这次自选变更"]); }
      break;
    }
    case "CLEAR_PREVIEW": ws.watchlistPreview = null; ws.inlineResult = null; break;
    case "CREATE_COMPARISON_VIEW": { const symbols = ((payload.symbols as string[]) ?? ["NVDA", "AMD"]).slice(0, 4); clearTransientForNavigation(state); ws.canvasMode = "comparison"; ws.comparisonSymbols = symbols; ws.timeframe = String(payload.timeframe ?? "3月"); ws.context.selectedSymbols = symbols; ws.context.lastComparedSymbols = symbols; ws.context.referencedComponentId = "comparison-view"; setGeneratedContext(state, generatedView(state, { id: `compare-${symbols.join("-")}-${ws.timeframe}`, canvasMode: "comparison", kind: "comparison", symbols, timeframe: ws.timeframe, summary: `${symbols.join("、")} ${ws.timeframe === "4季" ? "最近四季度数据中心业务" : `${ws.timeframe} 经营与估值`}比较`, quarterlySeries: ws.timeframe === "4季" ? quarterlyComparisonSeries.filter((series) => symbols.includes(series.symbol)) : undefined })); break; }
    case "CREATE_EARNINGS_VIEW": { const symbol = String(payload.symbol ?? ws.selectedSymbol); clearTransientForNavigation(state); ws.selectedSymbol = symbol; ws.canvasMode = "earnings"; ws.context.selectedSymbols = [symbol]; ws.context.referencedComponentId = "earnings-view"; setGeneratedContext(state, generatedView(state, { id: `earnings-${symbol}-4q`, canvasMode: "earnings", kind: "earnings", symbols: [symbol], timeframe: "4季", summary: `${symbol} 最近四个季度财报趋势` })); break; }
    case "RETURN_CHART": clearTransientForNavigation(state); ws.canvasMode = "chart"; ws.generatedView = null; ws.context.currentGeneratedViewId = null; ws.context.referencedComponentId = null; ws.context.recentAnalysisType = null; ws.context.recentResult = null; break;
    case "SHOW_SINCE_LAST_VISIT": clearTransientForNavigation(state); ws.canvasMode = "since-last"; setGeneratedContext(state, generatedView(state, { id: `since-${project.id}`, canvasMode: "since-last", kind: "since-last", symbols: project.watchlist, timeframe: "since-last-visit", summary: `${project.name} 自上次访问以来的变化` })); ws.inlineResult = inline("自上次访问以来", `已按 ${project.name} 的标的池、规则与访问时间过滤。`, ["先看变化总览", "再展开事件证据与论点影响"], "analysis"); break;
    case "OPEN_PROJECT": { const target = state.projects.find((item) => item.id === payload.projectId); if (target && target.id !== project.id) { clearTransientForNavigation(state); project.lastVisitedAt = new Date().toISOString(); project.lastWorkspace = viewSnapshot(state); state.currentProjectId = target.id; if (target.lastWorkspace) Object.assign(ws, clone(target.lastWorkspace)); else { ws.selectedSymbol = target.watchlist[0]; ws.canvasMode = "chart"; ws.generatedView = null; ws.context.selectedSymbols = [ws.selectedSymbol]; ws.context.currentGeneratedViewId = null; } ws.context.currentProjectId = target.id; ws.context.currentTimeframe = ws.timeframe; ws.context.currentRightPanel = ws.rightPanel; ws.projectDrawerOpen = true; } break; }
    case "SAVE_TO_PROJECT": { const memory = String(payload.memory ?? "保存当前分析结论与上下文"); if (!project.memory.includes(memory)) project.memory.unshift(memory); project.activity.unshift({ id: `activity-${Date.now()}-${Math.random()}`, type: "user", summary: memory, timestamp: nowLabel() }); ws.projectDrawerOpen = true; ws.inlineResult = inline("已保存到 Project", memory, ["已记录为用户确认保存内容", "可在 Project Activity 查看"]); break; }
    case "UPDATE_MONITORING_RULE": { const rule = String(payload.rule ?? "反证风险优先"); if (!project.monitoringRules.includes(rule)) project.monitoringRules.unshift(rule); project.activity.unshift({ id: `activity-${Date.now()}-${Math.random()}`, type: "user", summary: `新增监控规则：${rule}`, timestamp: nowLabel() }); ws.projectDrawerOpen = true; break; }
    case "ADD_SYMBOLS_TO_WATCHLIST": { const symbols = (payload.symbols as string[] ?? []).filter((item) => stockBySymbol[item]); project.watchlist = [...new Set([...project.watchlist, ...symbols])]; ws.context.lastModifiedCollection = symbols; project.activity.unshift({ id: `activity-${Date.now()}-${Math.random()}`, type: "user", summary: `加入自选：${symbols.join("、")}`, timestamp: nowLabel() }); ws.inlineResult = inline("左侧列表已更新", `已把 ${symbols.join("、")} 加入 ${project.name}。`, ["引用来源：刚才的比较", "可定向 Undo"]); break; }
    case "CREATE_PROJECT": { const name = String(payload.name ?? "新的投资项目"); const id = `project-${Date.now()}`; project.lastVisitedAt = new Date().toISOString(); project.lastWorkspace = viewSnapshot(state); state.projects.unshift({ id, name, thesis: `围绕“${name}”建立可验证、可更新的长期投资判断。`, watchlist: [ws.selectedSymbol], monitoringRules: ["跟踪核心假设与反证变化"], memory: [], activity: [{ id: `activity-${Date.now()}`, type: "user", summary: `创建 Project：${name}`, timestamp: nowLabel() }], lastVisitedAt: new Date().toISOString(), sinceLastCount: 0, savedViews: [], notes: [], layoutState: `${ws.canvasMode} · ${ws.rightPanel} · ${ws.timeframe}`, chatContextSummary: `当前上下文从 ${ws.selectedSymbol} 与 ${ws.canvasMode} 页面开始。`, trackingTasks: [], pinnedViewIds: [], lastWorkspace: viewSnapshot(state), createdAt: new Date().toISOString() }); state.currentProjectId = id; ws.context.selectedSymbols = [ws.selectedSymbol]; ws.context.currentProjectId = id; ws.inlineResult = inline("Project 已创建", `${name} 已成为当前长期工作空间。`, ["已保存名称、Thesis、标的范围、页面、关注指标与时间"]); ws.projectDrawerOpen = true; break; }
    case "SAVE_VIEW_TO_PROJECT": { const symbols = ws.context.lastComparedSymbols.length ? ws.context.lastComparedSymbols : ws.context.selectedSymbols; const snapshot = ws.generatedView ?? generatedView(state, { id: ws.context.currentGeneratedViewId ?? `view-${Date.now()}`, canvasMode: ws.canvasMode, kind: ws.canvasMode === "comparison" ? "comparison" : ws.canvasMode === "earnings" ? "earnings" : ws.canvasMode === "since-last" ? "since-last" : "analysis", symbols, timeframe: ws.timeframe, summary: `保存自 ${ws.canvasMode} 页面；包含指标、驱动、反证与示例来源。`, insightKind: ws.canvasMode === "insight" ? ws.insightKind : undefined }); if (!project.savedViews.some((view) => view.id === snapshot.id)) project.savedViews.unshift({ ...clone(snapshot), title: `${symbols.join(" vs ")} · ${snapshot.timeframe} AI 生成页`, savedAt: new Date().toISOString() }); project.activity.unshift({ id: `activity-${Date.now()}`, type: "user", summary: `保存生成页面：${symbols.join("、")}`, timestamp: nowLabel() }); ws.inlineResult = inline("页面已保存", `${symbols.join("、")} 的生成页面已写入 ${project.name}。`, ["包含对象、页面类型、生成时间、数据时间与 Demo 标识"]); ws.projectDrawerOpen = true; break; }
    case "SAVE_NOTE_TO_PROJECT": { const sourceViewId = ws.context.currentGeneratedViewId; project.notes.unshift({ id: `note-${Date.now()}`, title: `${ws.selectedSymbol} 投资笔记`, body: `当前结论：盈利修正与资本开支仍是主驱动；需要持续验证交付、估值与需求集中度。`, sourceViewId, createdAt: new Date().toISOString() }); project.activity.unshift({ id: `activity-${Date.now()}`, type: "user", summary: "把当前分析整理成投资笔记", timestamp: nowLabel() }); ws.inlineResult = inline("投资笔记已保存", `已写入 ${project.name} 的 Notes。`, ["包含当前结论、待验证项与来源页面"]); ws.projectDrawerOpen = true; break; }
    case "PIN_GENERATED_VIEW": { const id = String(payload.viewId ?? ws.context.currentGeneratedViewId ?? ""); if (id && !ws.context.pinnedGeneratedViewIds.includes(id)) ws.context.pinnedGeneratedViewIds.push(id); if (id && !project.pinnedViewIds.includes(id)) project.pinnedViewIds.push(id); project.lastWorkspace = viewSnapshot(state); ws.inlineResult = inline("页面已固定", "刷新或再次打开 Project 时会恢复这张页面及其完整上下文。", ["仅保存在当前浏览器"]); break; }
    case "REFERENCE_GENERATED_VIEW": { ws.context.referencedComponentId = ws.context.currentGeneratedViewId ?? ws.context.referencedComponentId; ws.inlineResult = inline("已引用当前页面", `后续问题会携带 ${ws.context.currentGeneratedViewId ?? ws.canvasMode} 上下文。`, ["对象：当前生成页面", `证券：${ws.context.selectedSymbols.join("、") || ws.selectedSymbol}`, `周期：${ws.timeframe}`], "analysis", true, true); break; }
    case "OPEN_SECRETARY": { ws.secretaryPrompt = String(payload.prompt ?? ws.secretaryPrompt); ws.secretaryModalOpen = true; if (ws.secretaryPrompt && !project.trackingTasks.some((task) => task.prompt === ws.secretaryPrompt)) project.trackingTasks.unshift({ id: `secretary-${Date.now()}`, prompt: ws.secretaryPrompt, status: "concept", permission: "analysis-only", createdAt: new Date().toISOString() }); break; }
    case "CLEAR_CONTEXT_ITEM": { const item = String(payload.item ?? ""); if (item === "symbols") ws.context.selectedSymbols = []; if (item === "view") { ws.context.currentGeneratedViewId = null; ws.context.referencedComponentId = null; } if (item === "comparison") ws.context.lastComparedSymbols = []; break; }
    case "PREPARE_ORDER_DRAFT": { const symbol = String(payload.symbol ?? ws.selectedSymbol); const stock = stockBySymbol[symbol]; const quantity = Number(payload.quantity ?? 100); ws.orderDraft = { symbol, side: (payload.side as "买入" | "卖出") ?? "买入", quantity, orderType: "市价单", simulatedPrice: stock.price, estimatedAmount: stock.price * quantity, source: (payload.source as "chat" | "manual") ?? "chat" }; ws.orderModalOpen = true; ws.inlineResult = inline("仅生成订单草稿", `${ws.orderDraft.side} ${quantity} 股 ${symbol}，尚未提交。`, ["必须在独立确认层点击确认", "Chat 中的确认不会提交"]); break; }
    case "CONFIRM_ORDER_DRAFT": if (ws.orderDraft) { ws.bottomTab = "委托"; ws.orderModalOpen = false; ws.inlineResult = inline("模拟委托已确认", `${ws.orderDraft.side} ${ws.orderDraft.quantity} 股 ${ws.orderDraft.symbol}`, ["状态：模拟排队", "未连接真实券商"]); } break;
    case "CANCEL_ORDER_DRAFT": ws.orderModalOpen = false; ws.orderDraft = null; ws.inlineResult = inline("订单草稿已取消", "没有提交任何委托。", []); break;
    case "UNDO_ACTION_BY_ID": break;
  }
  return state;
}

export function directCommand(raw: string, intent: Intent, actions: ActionSpec[]): RoutedCommand { return { raw, intent, actions, summary: raw }; }

export function executeCommand(inputState: AppState, command: RoutedCommand, history: ActionReceipt[] = [], timestamp = new Date().toISOString()): ExecutionResult {
  let state = clone(inputState); const receipts: ActionReceipt[] = [];
  const undoAction = command.actions.find((item) => item.type === "UNDO_ACTION_BY_ID");
  if (undoAction) {
    const requestedId = String(undoAction.payload?.actionId ?? "");
    const target = requestedId ? history.find((receipt) => receipt.actionId === requestedId) : [...history].reverse().find((receipt) => receipt.undoable && receipt.status === "completed");
    if (!target || !target.undoable || target.status !== "completed") { state.workspace.inlineResult = inline("无法撤销", target?.status === "undone" ? "这个动作已经撤销。" : "目标动作不可撤销或已经过期。", [], "error"); return { state, receipts }; }
    state = applyInverse(state, clone(target.inverse)); state.workspace.inlineResult = inline("已定向撤销", target.summary, [`区域：${target.affectedArea}`, "后续无关操作保持不变"]);
    receipts.push({ actionId: `act-${Date.now()}-undo`, intent: "UNDO_ACTION", actions: ["UNDO_ACTION_BY_ID"], summary: `撤销：${target.summary}`, affectedArea: target.affectedArea, inverse: [], timestamp, undoable: false, status: "completed", steps: [{ type: "UNDO_ACTION_BY_ID", label: `撤销：${target.summary}`, affectedArea: target.affectedArea }] });
    return { state, receipts, undoneActionId: target.actionId };
  }

  const inverse: InversePatch[] = [];
  for (const action of command.actions) { inverse.unshift(...inverseFor(state, action)); state = applyAction(state, action); }
  if (command.actions.length) {
    const actionId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const areas = [...new Set(command.actions.map((item) => affectedArea(item.type)))].join("、");
    const preview = command.actions.some((item) => item.payload?.preview === true); const prepared = command.actions.some((item) => item.type === "PREPARE_ORDER_DRAFT");
    const steps = command.actions.map((item) => ({ type: item.type, label: actionLabel(item), affectedArea: affectedArea(item.type) }));
    receipts.push({ actionId, intent: command.intent, actions: command.actions.map((item) => item.type), summary: command.summary, affectedArea: areas, inverse, timestamp, undoable: command.actions.some(isUndoable), status: preview ? "preview" : prepared ? "prepared" : "completed", steps });
    const canvasGeneration = command.actions.some((item) => ["SHOW_MOVE_ANALYSIS", "SHOW_NEWS_IMPACT", "SHOW_FUNDAMENTAL_CHANGE", "SHOW_COUNTEREVIDENCE", "CREATE_COMPARISON_VIEW", "CREATE_EARNINGS_VIEW", "SHOW_SINCE_LAST_VISIT"].includes(item.type));
    if (command.actions.length > 1) state.workspace.inlineResult = { ...inline(`已执行${command.actions.length}个页面动作`, command.summary, steps.map((step) => step.label)), canInspectActions: true };
    else if (canvasGeneration) state.workspace.inlineResult = { ...inline("页面已生成", command.summary, ["完整内容已进入中央画布"]), canOpenResearch: command.actions[0].type !== "CREATE_COMPARISON_VIEW", canInspectActions: true };
    if (state.workspace.inlineResult) state.workspace.inlineResult.actionId = actionId;
  }
  return { state, receipts };
}
