import { isBareEntity, resolveEntities } from "./entity-resolver";
import type { ActionSpec, Intent, ResultPlacement, RoutedCommand } from "./types";

const action = (type: ActionSpec["type"], placement: ResultPlacement, payload?: Record<string, unknown>): ActionSpec => ({ type, placement, payload });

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
  const entities = resolveEntities(text);
  const symbol = entities[0]?.symbol;
  const timeframe = detectRange(text);
  if (!text) return { raw, intent: "UNKNOWN", actions: [], summary: "没有可执行内容" };

  if (/撤销|undo/i.test(text)) return { raw, intent: "UNDO_ACTION", actions: [action("UNDO_ACTION_BY_ID", "INLINE_CHAT_CARD")], summary: "撤销最近一次可撤销变更" };
  if (/准备.*(买入|卖出)|(?:买入|卖出)\s*\d+\s*股/.test(text)) {
    const side = text.includes("卖出") ? "卖出" : "买入";
    const quantity = Number(text.match(/(\d+)\s*股/)?.[1] ?? 100);
    return { raw, intent: "TRADE_PREPARE", actions: [action("PREPARE_ORDER_DRAFT", "CONFIRMATION_MODAL", { side, quantity, symbol: symbol ?? "NVDA", source: "chat" })], summary: `准备${side} ${quantity} 股 ${symbol ?? "NVDA"} 的模拟订单草稿` };
  }
  if (/完整分析|深度分析|展开研究/.test(text)) return { raw, intent: "EXPLAIN_MOVE", actions: [action("OPEN_RESEARCH", "FULL_RESEARCH_DRAWER")], summary: "打开完整研究抽屉" };
  if (/保存到.*项目|下次.*提醒|反证.*优先/.test(text)) {
    const actions = [action("SAVE_TO_PROJECT", "PROJECT_PANEL", { memory: "保存当前分析结论与上下文" })];
    if (/反证/.test(text)) actions.push(action("UPDATE_MONITORING_RULE", "PROJECT_PANEL", { rule: "反证风险优先" }));
    return { raw, intent: "PROJECT_ACTION", actions, summary: "保存当前分析并更新 Project 监控规则" };
  }
  if (/左侧.*AI.*基础设施|修改.*自选|换成.*基础设施/.test(text)) return { raw, intent: "MODIFY_WORKSPACE", actions: [action("REPLACE_WATCHLIST", "LEFT_PANEL_PREVIEW", { preview: true, title: "美国 AI 基础设施" })], summary: "生成自选组差异预览，并保留当前持仓" };
  if (/离开后|上次访问|发生了什么/.test(text)) return { raw, intent: "SUMMARIZE_DELTA", actions: [action("SHOW_SINCE_LAST_VISIT", "CENTER_CANVAS")], summary: "按当前 Project 与上次访问时间生成变化摘要" };
  if (/比较|对比|vs/i.test(text) && entities.length >= 2) {
    const symbols = entities.slice(0, 2).map((item) => item.symbol);
    return { raw, intent: "COMPARE_SECURITIES", actions: [action("CREATE_COMPARISON_VIEW", "CENTER_CANVAS", { symbols, timeframe: timeframe ?? "3月" })], summary: `生成 ${symbols[0]} 与 ${symbols[1]} 的比较视图` };
  }
  if (/第一个关键事件|事件\s*1/.test(text)) return { raw, intent: "EXPLAIN_EVENT", actions: [action("SHOW_EVENT_DETAIL", "EVENT_POPOVER", { index: 1 })], summary: "解释第一个图表事件" };
  if (/第二个关键事件|事件\s*2/.test(text)) return { raw, intent: "EXPLAIN_EVENT", actions: [action("SHOW_EVENT_DETAIL", "EVENT_POPOVER", { index: 2 })], summary: "解释第二个图表事件" };

  if (/反证|风险|下行|什么会错/.test(text)) return { raw, intent: "SHOW_COUNTEREVIDENCE", actions: [action("SHOW_COUNTEREVIDENCE", "CENTER_CANVAS", { symbol })], summary: "生成反证与风险视图" };
  if (/基本面|盈利|估值|EPS|毛利/i.test(text)) return { raw, intent: "SHOW_FUNDAMENTAL_CHANGE", actions: [action("SHOW_FUNDAMENTAL_CHANGE", "CENTER_CANVAS", { symbol })], summary: "生成基础面变化视图" };
  if (/消息|新闻|资讯|影响/.test(text)) return { raw, intent: "SHOW_NEWS_IMPACT", actions: [action("SHOW_NEWS_IMPACT", "CENTER_CANVAS", { symbol })], summary: "生成消息影响视图" };
  if (/为什么|解释|上涨|下跌|今日变化|聚焦|怎么了/.test(text)) return { raw, intent: "EXPLAIN_MOVE", actions: [action("SHOW_MOVE_ANALYSIS", "CENTER_CANVAS", { symbol, question: text })], summary: "生成价格变化解释" };

  const actions: ActionSpec[] = [];
  if (symbol && (isBareEntity(text) || /打开|切到|查看|进入/i.test(text))) actions.push(action("OPEN_SECURITY", "CENTER_CANVAS", { symbol }));
  if (timeframe && (/切到|周期|打开/.test(text) || actions.length > 0)) actions.push(action("SET_TIME_RANGE", "CENTER_CANVAS", { timeframe }));
  const panel = ["盘口", "逐笔", "资金", "资讯", "证据"].find((name) => text.includes(name));
  if (panel && /右侧|切到|打开/.test(text)) actions.push(action("SET_RIGHT_PANEL", "RIGHT_PANEL", { panel }));
  if (actions.length) return { raw, intent: symbol ? "SEARCH_ENTITY" : "NAVIGATE_VIEW", actions, summary: `执行 ${actions.length} 个工作区操作` };
  return { raw, intent: "UNKNOWN", actions: [action("SHOW_UNSUPPORTED", "INLINE_CHAT_CARD", { question: text })], summary: "说明当前 Demo 支持的任务范围" };
}
