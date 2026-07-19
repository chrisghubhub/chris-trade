import type { ActionSpec, Intent, ResultPlacement, RoutedCommand } from "./types";

const action = (type: ActionSpec["type"], placement: ResultPlacement, payload?: Record<string, unknown>): ActionSpec => ({ type, placement, payload });

function detectSymbol(text: string) {
  const upper = text.toUpperCase();
  return ["NVDA", "AMD", "AVGO", "TSM", "ASML", "VRT", "CEG", "ANET"].find((symbol) => upper.includes(symbol));
}

function detectRange(text: string) {
  if (/3\s*个?\s*月|三\s*个?\s*月/.test(text)) return "3月";
  if (/1\s*个?\s*月|一\s*个?\s*月|最近一个月/.test(text)) return "1月";
  if (/5\s*日|五\s*日/.test(text)) return "5日";
  if (/1\s*年|一\s*年/.test(text)) return "1年";
  if (/5\s*年|五\s*年/.test(text)) return "5年";
  if (/分时|盘中/.test(text)) return "分时";
  return undefined;
}

export function routeCommand(raw: string): RoutedCommand {
  const text = raw.trim();
  const actions: ActionSpec[] = [];
  let intent: Intent = "UNKNOWN";

  if (!text) return { raw, intent, actions, summary: "没有可执行内容" };

  if (/撤销|undo/i.test(text)) {
    return { raw, intent: "UNDO_ACTION", actions: [action("UNDO_LAST_ACTION", "INLINE_CHAT_CARD")], summary: "撤销最近一次可撤销变更" };
  }

  if (/准备.*(买入|卖出)|(?:买入|卖出)\s*\d+\s*股/.test(text)) {
    const side = text.includes("卖出") ? "卖出" : "买入";
    const quantity = Number(text.match(/(\d+)\s*股/)?.[1] ?? 100);
    const symbol = detectSymbol(text) ?? "NVDA";
    return { raw, intent: "TRADE_PREPARE", actions: [action("PREPARE_ORDER_DRAFT", "CONFIRMATION_MODAL", { side, quantity, symbol, source: "chat" })], summary: `准备${side} ${quantity} 股 ${symbol} 的模拟订单草稿` };
  }

  if (/保存到.*项目|下次.*提醒|反证.*优先/.test(text)) {
    intent = "PROJECT_MANAGE";
    actions.push(action("SAVE_TO_PROJECT", "PROJECT_PANEL", { memory: "保存当前分析结论与上下文" }));
    if (/反证/.test(text)) actions.push(action("UPDATE_MONITORING_RULE", "PROJECT_PANEL", { rule: "反证风险优先" }));
    return { raw, intent, actions, summary: "保存当前分析并更新 Project 监控规则" };
  }

  if (/左侧.*AI.*基础设施|修改.*自选|换成.*基础设施/.test(text)) {
    return { raw, intent: "MUTATE_UI", actions: [action("REPLACE_WATCHLIST", "LEFT_PANEL_PREVIEW", { preview: true, title: "美国 AI 基础设施" })], summary: "生成自选组差异预览，并保留当前持仓" };
  }

  if (/离开后|上次访问|发生了什么/.test(text)) {
    return { raw, intent: "SUMMARIZE_DELTA", actions: [action("SHOW_SINCE_LAST_VISIT", "CENTER_CANVAS")], summary: "按上次访问时间生成 Project 变化摘要" };
  }

  if (/比较|对比/.test(text) && /NVDA/i.test(text) && /AMD/i.test(text)) {
    return { raw, intent: "COMPARE_CREATE", actions: [action("CREATE_COMPARISON_VIEW", "CENTER_CANVAS", { symbols: ["NVDA", "AMD"], timeframe: detectRange(text) ?? "3月" })], summary: "生成 NVDA 与 AMD 的三个月比较视图" };
  }

  const symbol = detectSymbol(text);
  const timeframe = detectRange(text);
  if (symbol && /打开|切到|查看|进入/i.test(text)) {
    intent = "MUTATE_UI";
    actions.push(action("OPEN_SECURITY", "CENTER_CANVAS", { symbol }));
  }
  if (timeframe && (/切到|周期|打开/.test(text) || actions.length > 0)) {
    intent = "MUTATE_UI";
    actions.push(action("SET_TIME_RANGE", "CENTER_CANVAS", { timeframe }));
  }
  const panel = ["盘口", "逐笔", "资金", "资讯", "证据"].find((name) => text.includes(name));
  if (panel && /右侧|切到|打开/.test(text)) {
    intent = "MUTATE_UI";
    actions.push(action("SET_RIGHT_PANEL", "RIGHT_PANEL", { panel }));
  }
  if (actions.length) return { raw, intent, actions, summary: `执行 ${actions.length} 个工作区操作` };

  if (/完整分析|深度分析|展开研究/.test(text)) {
    return { raw, intent: "ANSWER_CONTEXTUAL", actions: [action("HIGHLIGHT_EVENTS", "FULL_RESEARCH_DRAWER", { openResearch: true })], summary: "打开完整研究抽屉" };
  }

  if (/为什么|解释|基本面|估值|消息|新闻|风险|聚焦|变化/.test(text)) {
    return { raw, intent: "ANSWER_CONTEXTUAL", actions: [action("HIGHLIGHT_EVENTS", "INLINE_CHAT_CARD", { question: text })], summary: "基于当前工作区生成上下文解释" };
  }

  return { raw, intent: "UNKNOWN", actions: [action("HIGHLIGHT_EVENTS", "INLINE_CHAT_CARD", { question: text })], summary: "返回当前 Demo 支持的命令范围" };
}
