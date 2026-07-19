import { stockBySymbol } from "./demo-data";
import type { ActionReceipt, ActionSpec, AppState, ExecutionResult, Intent, RoutedCommand } from "./types";

const clone = <T,>(value: T): T => structuredClone(value);
const nowLabel = () => new Date().toLocaleString("zh-CN", { hour12: false });

function affectedArea(action: ActionSpec["type"]) {
  if (["OPEN_SECURITY", "SET_TIME_RANGE", "HIGHLIGHT_EVENTS", "CREATE_COMPARISON_VIEW", "RETURN_CHART", "SHOW_SINCE_LAST_VISIT"].includes(action)) return "中央画布";
  if (["REPLACE_WATCHLIST", "CLEAR_PREVIEW"].includes(action)) return "左侧自选";
  if (action === "SET_RIGHT_PANEL") return "右侧面板";
  if (["OPEN_PROJECT", "SAVE_TO_PROJECT", "UPDATE_MONITORING_RULE"].includes(action)) return "Project";
  if (["PREPARE_ORDER_DRAFT", "CONFIRM_ORDER_DRAFT", "CANCEL_ORDER_DRAFT"].includes(action)) return "模拟订单";
  if (action === "SET_BOTTOM_TAB") return "账户与持仓";
  return "工作区";
}

function isUndoable(action: ActionSpec) {
  return ["OPEN_SECURITY", "SET_TIME_RANGE", "SET_RIGHT_PANEL", "REPLACE_WATCHLIST", "CREATE_COMPARISON_VIEW", "OPEN_PROJECT", "SAVE_TO_PROJECT", "UPDATE_MONITORING_RULE"].includes(action.type) && action.payload?.preview !== true;
}

function makeInline(title: string, summary: string, details: string[], actionId?: string) {
  return { title, summary, details, placement: "INLINE_CHAT_CARD" as const, actionId, canOpenResearch: true };
}

function applyAction(state: AppState, action: ActionSpec) {
  const ws = state.workspace;
  const payload = action.payload ?? {};
  const project = state.projects.find((item) => item.id === state.currentProjectId)!;

  switch (action.type) {
    case "OPEN_SECURITY": {
      ws.selectedSymbol = String(payload.symbol ?? "NVDA"); ws.canvasMode = "chart";
      ws.inlineResult = makeInline("已打开证券", `${ws.selectedSymbol} 已载入中央行情区。`, ["保留当前 Project 与面板布局"]); break;
    }
    case "SET_TIME_RANGE": {
      ws.timeframe = String(payload.timeframe ?? "1月"); ws.chartRevision += 1;
      ws.inlineResult = makeInline("周期已切换", `K 线已切换到 ${ws.timeframe}。`, ["价格数据、成交量与事件标记已重新生成"]); break;
    }
    case "SET_RIGHT_PANEL": {
      ws.rightPanel = String(payload.panel ?? "盘口");
      ws.inlineResult = makeInline("右侧面板已切换", `当前显示：${ws.rightPanel}`, ["原有中央行情与持仓保持不变"]); break;
    }
    case "HIGHLIGHT_EVENTS": {
      ws.highlightedEvents = true;
      if (payload.openResearch) { ws.researchDrawerOpen = true; ws.researchTab = "总览"; }
      else ws.inlineResult = makeInline("上下文解释", `${stockBySymbol[ws.selectedSymbol].name} 当前变化来自交付节奏、客户资本开支与盈利预期。`, ["系统已去重模拟新闻", "关键事件已在图表中标记", "可继续追问或打开完整分析"]);
      break;
    }
    case "REPLACE_WATCHLIST": {
      const nextSymbols = ["NVDA", "AVGO", "TSM", "VRT", "CEG", "ANET"];
      if (payload.preview === true) {
        ws.watchlistPreview = { title: String(payload.title ?? "美国 AI 基础设施"), nextSymbols, keep: project.watchlist.filter((s) => nextSymbols.includes(s)), add: nextSymbols.filter((s) => !project.watchlist.includes(s)), remove: project.watchlist.filter((s) => !nextSymbols.includes(s) && !["NVDA", "TSM", "VRT", "AMD"].includes(s)) };
        ws.inlineResult = makeInline("已生成自选 Diff", "左侧显示保留、加入和移除项；持仓标的不会被移除。", ["应用前不会修改 Project", "应用后支持真实 Undo"]);
      } else {
        project.watchlist = (payload.symbols as string[]) ?? nextSymbols;
        project.name = String(payload.title ?? project.name);
        project.activity.unshift({ id: `activity-${Date.now()}`, type: "user", summary: "用户确认应用了自选组变更", timestamp: nowLabel() });
        ws.watchlistPreview = null;
        ws.inlineResult = makeInline("自选组已更新", `当前列表包含 ${project.watchlist.length} 个标的。`, ["持仓标的已保留", "可点击 Undo 恢复原列表"]);
      }
      break;
    }
    case "CLEAR_PREVIEW": ws.watchlistPreview = null; break;
    case "CREATE_COMPARISON_VIEW": {
      ws.canvasMode = "comparison"; ws.comparisonSymbols = (payload.symbols as string[]) ?? ["NVDA", "AMD"]; ws.timeframe = String(payload.timeframe ?? "3月");
      ws.inlineResult = makeInline("比较视图已生成", "中央画布正在比较 NVDA 与 AMD。", ["价格变化", "EPS 预期变化", "远期 P/E", "驱动与反证风险"]); break;
    }
    case "RETURN_CHART": ws.canvasMode = "chart"; ws.inlineResult = makeInline("已返回行情", `${ws.selectedSymbol} 行情视图已恢复。`, []); break;
    case "SHOW_SINCE_LAST_VISIT": {
      ws.canvasMode = "since-last";
      ws.inlineResult = makeInline("自上次访问以来", `基线：${new Date(project.lastVisitedAt).toLocaleString("zh-CN", { hour12: false })}`, [`新发生 1`, `已更新 1`, `已失效 1`, `尚待验证 1`]); break;
    }
    case "OPEN_PROJECT": {
      const target = state.projects.find((item) => item.id === payload.projectId);
      if (target) { state.currentProjectId = target.id; ws.selectedSymbol = target.watchlist[0]; ws.canvasMode = "chart"; ws.projectDrawerOpen = true; }
      break;
    }
    case "SAVE_TO_PROJECT": {
      const memory = String(payload.memory ?? "保存当前分析结论与上下文");
      if (!project.memory.includes(memory)) project.memory.unshift(memory);
      project.activity.unshift({ id: `activity-${Date.now()}`, type: "user", summary: memory, timestamp: nowLabel() });
      ws.projectDrawerOpen = true;
      ws.inlineResult = makeInline("已保存到 Project", memory, ["已记录为用户确认保存内容", "可在 Project Activity 查看"]); break;
    }
    case "UPDATE_MONITORING_RULE": {
      const rule = String(payload.rule ?? "反证风险优先");
      if (!project.monitoringRules.includes(rule)) project.monitoringRules.unshift(rule);
      project.activity.unshift({ id: `activity-${Date.now()}`, type: "user", summary: `新增监控规则：${rule}`, timestamp: nowLabel() });
      ws.projectDrawerOpen = true; break;
    }
    case "PREPARE_ORDER_DRAFT": {
      const symbol = String(payload.symbol ?? ws.selectedSymbol); const stock = stockBySymbol[symbol]; const quantity = Number(payload.quantity ?? 100);
      ws.orderDraft = { symbol, side: (payload.side as "买入" | "卖出") ?? "买入", quantity, orderType: "市价单", simulatedPrice: stock.price, estimatedAmount: stock.price * quantity, source: (payload.source as "chat" | "manual") ?? "chat" };
      ws.orderModalOpen = true;
      ws.inlineResult = makeInline("仅生成订单草稿", `${ws.orderDraft.side} ${quantity} 股 ${symbol}，尚未提交。`, ["必须在独立确认层点击确认", "Chat 中的‘是/确认/执行’不会提交订单"]); break;
    }
    case "CONFIRM_ORDER_DRAFT": {
      if (ws.orderDraft) { ws.bottomTab = "委托"; ws.orderModalOpen = false; ws.inlineResult = makeInline("模拟委托已确认", `${ws.orderDraft.side} ${ws.orderDraft.quantity} 股 ${ws.orderDraft.symbol}`, ["状态：模拟排队", "未连接真实券商"]); }
      break;
    }
    case "CANCEL_ORDER_DRAFT": ws.orderModalOpen = false; ws.inlineResult = makeInline("订单草稿已取消", "没有提交任何委托。", []); break;
    case "SET_BOTTOM_TAB": ws.bottomTab = String(payload.tab ?? "持仓"); break;
  }
  return state;
}

export function directCommand(raw: string, intent: Intent, actions: ActionSpec[]): RoutedCommand {
  return { raw, intent, actions, summary: raw };
}

export function executeCommand(inputState: AppState, command: RoutedCommand, history: ActionReceipt[] = [], timestamp = new Date().toISOString()): ExecutionResult {
  let state = clone(inputState);
  const receipts: ActionReceipt[] = [];

  for (const [index, action] of command.actions.entries()) {
    if (action.type === "UNDO_LAST_ACTION") {
      const target = [...history].reverse().find((receipt) => receipt.undoable && receipt.status !== "undone");
      if (!target) {
        state.workspace.inlineResult = makeInline("没有可撤销动作", "最近的动作均不可撤销或已撤销。", []);
        continue;
      }
      state = clone(target.previousState);
      state.workspace.inlineResult = makeInline("已撤销", `已恢复：${target.summary}`, [`区域：${target.affectedArea}`, `动作：${target.actionId}`]);
      receipts.push({ actionId: `act-${Date.now()}-${index}`, intent: "UNDO_ACTION", actions: ["UNDO_LAST_ACTION"], summary: `撤销：${target.summary}`, affectedArea: target.affectedArea, previousState: clone(inputState), nextState: clone(state), timestamp, undoable: false, status: "completed" });
      return { state, receipts, undoneActionId: target.actionId };
    }

    state = applyAction(state, action);
  }

  if (command.actions.length) {
    const actionId = `act-${Date.now()}`;
    const areas = [...new Set(command.actions.map((item) => affectedArea(item.type)))].join("、");
    const preview = command.actions.some((item) => item.payload?.preview === true);
    const prepared = command.actions.some((item) => item.type === "PREPARE_ORDER_DRAFT");
    receipts.push({ actionId, intent: command.intent, actions: command.actions.map((item) => item.type), summary: command.summary, affectedArea: areas, previousState: clone(inputState), nextState: clone(state), timestamp, undoable: command.actions.some(isUndoable), status: preview ? "preview" : prepared ? "prepared" : "completed" });
    if (state.workspace.inlineResult) state.workspace.inlineResult.actionId = actionId;
  }
  return { state, receipts };
}
