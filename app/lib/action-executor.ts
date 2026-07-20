import { stockBySymbol } from "./demo-data";
import type { ActionReceipt, ActionSpec, AppState, ExecutionResult, InlineResult, Intent, InversePatch, RoutedCommand } from "./types";

const clone = <T,>(value: T): T => structuredClone(value);
const nowLabel = () => new Date().toLocaleString("zh-CN", { hour12: false });

function affectedArea(action: ActionSpec["type"]) {
  if (["OPEN_SECURITY", "SET_TIME_RANGE", "SHOW_MOVE_ANALYSIS", "SHOW_NEWS_IMPACT", "SHOW_FUNDAMENTAL_CHANGE", "SHOW_COUNTEREVIDENCE", "CREATE_COMPARISON_VIEW", "RETURN_CHART", "SHOW_SINCE_LAST_VISIT"].includes(action)) return "中央画布";
  if (["REPLACE_WATCHLIST", "CLEAR_PREVIEW"].includes(action)) return "左侧自选";
  if (action === "SET_RIGHT_PANEL") return "右侧面板";
  if (["OPEN_PROJECT", "SAVE_TO_PROJECT", "UPDATE_MONITORING_RULE"].includes(action)) return "Project";
  if (["PREPARE_ORDER_DRAFT", "CONFIRM_ORDER_DRAFT", "CANCEL_ORDER_DRAFT"].includes(action)) return "模拟订单";
  if (action === "SET_BOTTOM_TAB") return "账户与持仓";
  return "工作区";
}

function isUndoable(action: ActionSpec) {
  return ["OPEN_SECURITY", "SET_TIME_RANGE", "SET_RIGHT_PANEL", "SET_BOTTOM_TAB", "REPLACE_WATCHLIST", "CREATE_COMPARISON_VIEW", "OPEN_PROJECT", "SAVE_TO_PROJECT", "UPDATE_MONITORING_RULE"].includes(action.type) && action.payload?.preview !== true;
}

function inline(title: string, summary: string, details: string[], kind: InlineResult["kind"] = "action", canOpenResearch = false): InlineResult {
  return { title, summary, details, placement: "INLINE_CHAT_CARD", kind, canOpenResearch };
}

function inverseFor(state: AppState, action: ActionSpec): InversePatch[] {
  const ws = state.workspace; const project = state.projects.find((item) => item.id === state.currentProjectId)!;
  switch (action.type) {
    case "OPEN_SECURITY": return [{ kind: "workspace", field: "selectedSymbol", value: ws.selectedSymbol }, { kind: "workspace", field: "canvasMode", value: ws.canvasMode }];
    case "SET_TIME_RANGE": return [{ kind: "workspace", field: "timeframe", value: ws.timeframe }];
    case "SET_RIGHT_PANEL": return [{ kind: "workspace", field: "rightPanel", value: ws.rightPanel }];
    case "SET_BOTTOM_TAB": return [{ kind: "workspace", field: "bottomTab", value: ws.bottomTab }];
    case "CREATE_COMPARISON_VIEW": return [{ kind: "workspace", field: "canvasMode", value: ws.canvasMode }, { kind: "workspace", field: "comparisonSymbols", value: clone(ws.comparisonSymbols) }, { kind: "workspace", field: "timeframe", value: ws.timeframe }];
    case "REPLACE_WATCHLIST": return action.payload?.preview === true ? [] : [{ kind: "watchlist", projectId: project.id, name: project.name, watchlist: clone(project.watchlist), activityIds: project.activity.map((item) => item.id) }];
    case "OPEN_PROJECT": return [{ kind: "project-switch", projectId: state.currentProjectId, selectedSymbol: ws.selectedSymbol, canvasMode: ws.canvasMode }];
    case "SAVE_TO_PROJECT": { const memory = String(action.payload?.memory ?? "保存当前分析结论与上下文"); return [{ kind: "project-memory", projectId: project.id, memory, existed: project.memory.includes(memory), activityIds: project.activity.map((item) => item.id) }]; }
    case "UPDATE_MONITORING_RULE": { const rule = String(action.payload?.rule ?? "反证风险优先"); return [{ kind: "project-rule", projectId: project.id, rule, existed: project.monitoringRules.includes(rule), activityIds: project.activity.map((item) => item.id) }]; }
    default: return [];
  }
}

function applyInverse(state: AppState, patches: InversePatch[]) {
  for (const patch of patches) {
    if (patch.kind === "workspace") Object.assign(state.workspace, { [patch.field]: clone(patch.value) });
    if (patch.kind === "project-switch") { state.currentProjectId = patch.projectId; state.workspace.selectedSymbol = patch.selectedSymbol; state.workspace.canvasMode = patch.canvasMode; }
    if (patch.kind === "watchlist") { const project = state.projects.find((item) => item.id === patch.projectId); if (project) { project.name = patch.name; project.watchlist = clone(patch.watchlist); project.activity = project.activity.filter((item) => patch.activityIds.includes(item.id)); } }
    if (patch.kind === "project-memory") { const project = state.projects.find((item) => item.id === patch.projectId); if (project) { if (!patch.existed) project.memory = project.memory.filter((item) => item !== patch.memory); project.activity = project.activity.filter((item) => patch.activityIds.includes(item.id)); } }
    if (patch.kind === "project-rule") { const project = state.projects.find((item) => item.id === patch.projectId); if (project) { if (!patch.existed) project.monitoringRules = project.monitoringRules.filter((item) => item !== patch.rule); project.activity = project.activity.filter((item) => patch.activityIds.includes(item.id)); } }
  }
  return state;
}

function clearTransientForNavigation(state: AppState) {
  state.workspace.inlineResult = null; state.workspace.eventPopover = null; state.workspace.watchlistPreview = null;
}

function applyAction(state: AppState, action: ActionSpec) {
  const ws = state.workspace; const payload = action.payload ?? {};
  const project = state.projects.find((item) => item.id === state.currentProjectId)!;
  switch (action.type) {
    case "OPEN_SECURITY": clearTransientForNavigation(state); ws.selectedSymbol = String(payload.symbol ?? "NVDA"); ws.canvasMode = "chart"; ws.inlineResult = inline("已打开证券", `${ws.selectedSymbol} 已载入中央行情区。`, ["保留当前 Project 与面板布局"]); break;
    case "SET_TIME_RANGE": ws.eventPopover = null; ws.timeframe = String(payload.timeframe ?? "1月"); ws.chartRevision += 1; ws.inlineResult = inline("周期已切换", `K 线已切换到 ${ws.timeframe}。`, ["价格、成交量与事件标记已重算"]); break;
    case "SET_RIGHT_PANEL": ws.rightPanel = String(payload.panel ?? "盘口"); ws.inlineResult = inline("右侧面板已切换", `当前显示：${ws.rightPanel}`, ["中央行情保持不变"]); break;
    case "SET_BOTTOM_TAB": ws.bottomTab = String(payload.tab ?? "持仓"); ws.inlineResult = inline("交易抽屉已切换", `当前显示：${ws.bottomTab}`, ["点击当前标签或拖拽手柄可收起"]); break;
    case "SHOW_MOVE_ANALYSIS": if (payload.symbol && stockBySymbol[String(payload.symbol)]) ws.selectedSymbol = String(payload.symbol); ws.canvasMode = "insight"; ws.insightKind = "move"; ws.eventPopover = null; ws.inlineResult = inline("价格变化", `${stockBySymbol[ws.selectedSymbol]?.name ?? ws.selectedSymbol} 的价格变化由盈利上修、客户 CapEx 与估值共同驱动。`, ["变化：预期上修", "最新消息：交付节奏改善", "AI 基础分析：估值已反映部分乐观"], "analysis", true); break;
    case "SHOW_NEWS_IMPACT": if (payload.symbol && stockBySymbol[String(payload.symbol)]) ws.selectedSymbol = String(payload.symbol); ws.canvasMode = "insight"; ws.insightKind = "news"; ws.eventPopover = null; ws.inlineResult = inline("消息影响", "系统已把三条示例消息映射到收入、利润率与估值假设。", ["正面：客户 CapEx 上修", "中性：交付节奏符合预期", "待验证：供应链渠道数据"], "analysis", true); break;
    case "SHOW_FUNDAMENTAL_CHANGE": if (payload.symbol && stockBySymbol[String(payload.symbol)]) ws.selectedSymbol = String(payload.symbol); ws.canvasMode = "insight"; ws.insightKind = "fundamental"; ws.eventPopover = null; ws.inlineResult = inline("基础面变化", "盈利预期继续上修，但估值安全边际收窄。", ["EPS 30 日修正为正", "收入假设上调", "远期 P/E 高于历史中枢"], "analysis", true); break;
    case "SHOW_COUNTEREVIDENCE": if (payload.symbol && stockBySymbol[String(payload.symbol)]) ws.selectedSymbol = String(payload.symbol); ws.canvasMode = "insight"; ws.insightKind = "counterevidence"; ws.eventPopover = null; ws.inlineResult = inline("反证优先", "当前最重要的反证是交付兑现慢于资本开支扩张。", ["估值领先盈利", "供应链单一来源待确认", "需求集中度仍高"], "analysis", true); break;
    case "SHOW_EVENT_DETAIL": { const index = Number(payload.index) === 2 ? 2 : 1; const id = `${ws.selectedSymbol}-event-${index}`; if (ws.eventPopover?.id === id) ws.eventPopover = null; else ws.eventPopover = index === 1 ? { id, index, symbol: ws.selectedSymbol, title: "交付节奏更新", time: "今天 11:24", priceMove: "+1.6% / 42 分钟", cause: "合作伙伴上调机架级交付预期", evidence: "两条示例来源一致；时间新鲜度高", thesisImpact: "强化交付向盈利兑现的判断" } : { id, index, symbol: ws.selectedSymbol, title: "客户 CapEx 样本上修", time: "今天 10:58", priceMove: "+0.9% / 28 分钟", cause: "云客户资本开支增速预期上调", evidence: "客户指引交叉验证；供应链归因待确认", thesisImpact: "提高需求持续性的置信度" }; break; }
    case "SHOW_UNSUPPORTED": ws.inlineResult = inline("当前 Demo 暂不支持这个任务", `“${String(payload.question ?? "该请求")}”没有可靠的可执行映射。`, ["可尝试：打开英伟达", "比较 NVDA 和 AVGO", "解释今日变化", "我离开后发生了什么"], "error"); break;
    case "OPEN_RESEARCH": ws.researchDrawerOpen = true; ws.researchTab = "总览"; ws.inlineResult = null; ws.eventPopover = null; break;
    case "REPLACE_WATCHLIST": {
      const nextSymbols = (payload.symbols as string[]) ?? ["NVDA", "AVGO", "TSM", "VRT", "CEG", "ANET"];
      if (payload.preview === true) { ws.watchlistPreview = { title: String(payload.title ?? "美国 AI 基础设施"), nextSymbols, keep: project.watchlist.filter((s) => nextSymbols.includes(s)), add: nextSymbols.filter((s) => !project.watchlist.includes(s)), remove: project.watchlist.filter((s) => !nextSymbols.includes(s) && !["NVDA", "TSM", "VRT", "AMD"].includes(s)) }; ws.inlineResult = inline("已生成自选 Diff", "左侧显示保留、加入和移除项；持仓标的不会被移除。", ["应用前不会修改 Project", "应用后支持定向 Undo"], "analysis"); }
      else { project.watchlist = nextSymbols; project.name = String(payload.title ?? project.name); project.activity.unshift({ id: `activity-${Date.now()}-${Math.random()}`, type: "user", summary: "用户确认应用了自选组变更", timestamp: nowLabel() }); ws.watchlistPreview = null; ws.inlineResult = inline("自选组已更新", `当前列表包含 ${project.watchlist.length} 个标的。`, ["持仓标的已保留", "Undo 只恢复这次自选变更"]); }
      break;
    }
    case "CLEAR_PREVIEW": ws.watchlistPreview = null; ws.inlineResult = null; break;
    case "CREATE_COMPARISON_VIEW": { const symbols = (payload.symbols as string[]) ?? ["NVDA", "AMD"]; clearTransientForNavigation(state); ws.canvasMode = "comparison"; ws.comparisonSymbols = symbols; ws.timeframe = String(payload.timeframe ?? "3月"); ws.inlineResult = inline("比较视图已生成", `中央画布正在比较 ${symbols[0]} 与 ${symbols[1]}。`, ["价格变化", "EPS 修正", "估值", "驱动与反证"], "analysis", true); break; }
    case "RETURN_CHART": clearTransientForNavigation(state); ws.canvasMode = "chart"; break;
    case "SHOW_SINCE_LAST_VISIT": clearTransientForNavigation(state); ws.canvasMode = "since-last"; ws.inlineResult = inline("自上次访问以来", `已按 ${project.name} 的标的池、规则与访问时间过滤。`, ["先看变化总览", "再展开事件证据与论点影响"], "analysis"); break;
    case "OPEN_PROJECT": { const target = state.projects.find((item) => item.id === payload.projectId); if (target) { clearTransientForNavigation(state); state.currentProjectId = target.id; ws.selectedSymbol = target.watchlist[0]; ws.canvasMode = "chart"; ws.projectDrawerOpen = true; } break; }
    case "SAVE_TO_PROJECT": { const memory = String(payload.memory ?? "保存当前分析结论与上下文"); if (!project.memory.includes(memory)) project.memory.unshift(memory); project.activity.unshift({ id: `activity-${Date.now()}-${Math.random()}`, type: "user", summary: memory, timestamp: nowLabel() }); ws.projectDrawerOpen = true; ws.inlineResult = inline("已保存到 Project", memory, ["已记录为用户确认保存内容", "可在 Project Activity 查看"]); break; }
    case "UPDATE_MONITORING_RULE": { const rule = String(payload.rule ?? "反证风险优先"); if (!project.monitoringRules.includes(rule)) project.monitoringRules.unshift(rule); project.activity.unshift({ id: `activity-${Date.now()}-${Math.random()}`, type: "user", summary: `新增监控规则：${rule}`, timestamp: nowLabel() }); ws.projectDrawerOpen = true; break; }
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
    receipts.push({ actionId: `act-${Date.now()}-undo`, intent: "UNDO_ACTION", actions: ["UNDO_ACTION_BY_ID"], summary: `撤销：${target.summary}`, affectedArea: target.affectedArea, inverse: [], timestamp, undoable: false, status: "completed" });
    return { state, receipts, undoneActionId: target.actionId };
  }

  const inverse: InversePatch[] = [];
  for (const action of command.actions) { inverse.unshift(...inverseFor(state, action)); state = applyAction(state, action); }
  if (command.actions.length) {
    const actionId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const areas = [...new Set(command.actions.map((item) => affectedArea(item.type)))].join("、");
    const preview = command.actions.some((item) => item.payload?.preview === true); const prepared = command.actions.some((item) => item.type === "PREPARE_ORDER_DRAFT");
    receipts.push({ actionId, intent: command.intent, actions: command.actions.map((item) => item.type), summary: command.summary, affectedArea: areas, inverse, timestamp, undoable: command.actions.some(isUndoable), status: preview ? "preview" : prepared ? "prepared" : "completed" });
    if (state.workspace.inlineResult) state.workspace.inlineResult.actionId = actionId;
  }
  return { state, receipts };
}
