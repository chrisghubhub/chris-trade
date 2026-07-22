import { isBareEntity, resolveEntities } from "./entity-resolver";
import type { ActionSpec, AppState, ResultPlacement, RoutedCommand } from "./types";

const action = (type: ActionSpec["type"], placement: ResultPlacement, payload?: Record<string, unknown>): ActionSpec => ({ type, placement, payload });

function detectRange(text: string) {
  if (/四个季度|最近四季/.test(text)) return "4季";
  if (/3\s*个?\s*月|三\s*个?\s*月/.test(text)) return "3月";
  if (/1\s*个?\s*月|一\s*个?\s*月|最近一个月/.test(text)) return "1月";
  if (/5\s*日|五\s*日/.test(text)) return "5日";
  if (/1\s*年|一\s*年/.test(text)) return "1年";
  if (/5\s*年|五\s*年/.test(text)) return "5年";
  if (/分时|盘中/.test(text)) return "分时";
  return undefined;
}

function unique(symbols: Array<string | undefined>) {
  return [...new Set(symbols.filter((symbol): symbol is string => Boolean(symbol)))].slice(0, 4);
}

export function routeCommand(raw: string, state?: AppState): RoutedCommand {
  const text = raw.trim();
  const entities = resolveEntities(text);
  const current = state?.workspace.selectedSymbol;
  const contextual = state?.workspace.context;
  const symbol = entities[0]?.symbol ?? (/它|这家公司|当前股票|当前标的/.test(text) ? current : undefined);
  const timeframe = detectRange(text);
  if (!text) return { raw, intent: "UNKNOWN", actions: [], summary: "没有可执行内容" };

  if (/撤销|undo/i.test(text)) return { raw, intent: "UNDO_ACTION", actions: [action("UNDO_ACTION_BY_ID", "INLINE_CHAT_CARD")], summary: "撤销最近一次可撤销变更" };

  if (/以后.*提醒我|持续追踪|持续监控|满足条件时|连续两周|变成秘书任务|秘书任务|Policy|Agent/i.test(text)) {
    return { raw, intent: "CREATE_AGENT_CONCEPT", actions: [action("OPEN_SECRETARY", "CONFIRMATION_MODAL", { prompt: text })], summary: "把长期条件解析为投资秘书概念任务" };
  }

  if (/为.*创建.*项目|创建.*项目/.test(text)) {
    const name = text.match(/为(.+?)创建(?:一个)?项目/)?.[1] ?? text.match(/创建(?:一个)?(.+?)项目/)?.[1] ?? "新的投资项目";
    return { raw, intent: "CREATE_PROJECT", actions: [action("CREATE_PROJECT", "PROJECT_PANEL", { name: name.trim() })], summary: `创建 Project：${name.trim()}` };
  }

  if (/把(?:这三家|这些公司|这些标的|左侧这些股票).*(?:加入|加到).*左侧|加入左侧列表/.test(text)) {
    const symbols = unique((contextual?.lastComparedSymbols ?? []).concat(entities.map((item) => item.symbol), contextual?.selectedSymbols ?? []));
    return { raw, intent: "MODIFY_WORKSPACE", actions: [action("ADD_SYMBOLS_TO_WATCHLIST", "LEFT_PANEL_PREVIEW", { symbols })], summary: `把 ${symbols.join("、")} 加入当前 Project 自选` };
  }

  if (/把刚才的比较保存到当前项目|保存(?:这个|刚才的)?比较|比较.*保存到.*项目|把(?:这些结果|刚才的结果|刚才的页面|当前分析|它)保存到(?:当前)?项目/.test(text)) {
    return { raw, intent: "PROJECT_ACTION", actions: [action("SAVE_VIEW_TO_PROJECT", "PROJECT_PANEL")], summary: "把刚才的比较保存到当前 Project" };
  }
  if (/把当前分析整理成(?:投资)?笔记|整理成笔记/.test(text)) {
    return { raw, intent: "PROJECT_ACTION", actions: [action("SAVE_NOTE_TO_PROJECT", "PROJECT_PANEL")], summary: "把当前分析整理成投资笔记" };
  }
  if (/追问这个页面|追问此视图|追问刚才的比较|追问这个视图|追问(?:这些结果|刚才的结果|刚才的页面|当前分析|这个比较)/.test(text)) {
    return { raw, intent: "REFERENCE_CONTEXT", actions: [action("REFERENCE_GENERATED_VIEW", "INLINE_CHAT_CARD")], summary: "把当前生成页面加入 Chat 上下文" };
  }
  if (/这些结果|刚才的结果|这个比较|刚才的页面|当前分析/.test(text) && contextual?.recentResult) {
    return { raw, intent: "REFERENCE_CONTEXT", actions: [action("REFERENCE_GENERATED_VIEW", "INLINE_CHAT_CARD")], summary: `引用刚才的${contextual.recentResult.type}结果` };
  }
  if (/打开.*(?:四个季度|四季).*财报|(?:四个季度|四季).*财报/.test(text)) {
    return { raw, intent: "REFERENCE_CONTEXT", actions: [action("CREATE_EARNINGS_VIEW", "CENTER_CANVAS", { symbol: symbol ?? current ?? "NVDA" })], summary: `生成 ${symbol ?? current ?? "NVDA"} 最近四个季度财报视图` };
  }

  if (/准备.*(买入|卖出)|(?:买入|卖出)\s*\d+\s*股/.test(text)) {
    const side = text.includes("卖出") ? "卖出" : "买入";
    const quantity = Number(text.match(/(\d+)\s*股/)?.[1] ?? 100);
    return { raw, intent: "TRADE_PREPARE", actions: [action("PREPARE_ORDER_DRAFT", "CONFIRMATION_MODAL", { side, quantity, symbol: symbol ?? current ?? "NVDA", source: "chat" })], summary: `准备${side} ${quantity} 股 ${symbol ?? current ?? "NVDA"} 的模拟订单草稿` };
  }
  if (/完整分析|深度分析|展开研究/.test(text)) return { raw, intent: "EXPLAIN_MOVE", actions: [action("OPEN_RESEARCH", "FULL_RESEARCH_DRAWER")], summary: "打开完整研究抽屉" };
  if (/保存到.*项目|下次.*提醒|反证.*优先/.test(text)) {
    const actions = [action("SAVE_TO_PROJECT", "PROJECT_PANEL", { memory: "保存当前分析结论与上下文" })];
    if (/反证/.test(text)) actions.push(action("UPDATE_MONITORING_RULE", "PROJECT_PANEL", { rule: "反证风险优先" }));
    return { raw, intent: "PROJECT_ACTION", actions, summary: "保存当前分析并更新 Project 监控规则" };
  }
  if (/在这个项目中重点关注|当前项目.*重点关注/.test(text)) {
    const rule = text.replace(/^.*?重点关注/, "重点关注");
    return { raw, intent: "PROJECT_ACTION", actions: [action("UPDATE_MONITORING_RULE", "PROJECT_PANEL", { rule })], summary: `更新 Project 监控规则：${rule}` };
  }
  if (/左侧.*AI.*基础设施|修改.*自选|换成.*基础设施/.test(text)) return { raw, intent: "MODIFY_WORKSPACE", actions: [action("REPLACE_WATCHLIST", "LEFT_PANEL_PREVIEW", { preview: true, title: "美国 AI 基础设施" })], summary: "生成自选组差异预览，并保留当前持仓" };
  if (/离开后|上次访问|发生了什么/.test(text)) return { raw, intent: "SUMMARIZE_DELTA", actions: [action("SHOW_SINCE_LAST_VISIT", "CENTER_CANVAS")], summary: "按当前 Project 与上次访问时间生成变化摘要" };

  if (/比较|对比|放在一起|对照看|\bvs\b/i.test(text)) {
    const symbols = unique((/和.*对照看/.test(text) && entities.length < 3 ? [current] : []).concat(entities.map((item) => item.symbol)));
    if (symbols.length >= 2) return { raw, intent: "COMPARE_SECURITIES", actions: [action("CREATE_COMPARISON_VIEW", "CENTER_CANVAS", { symbols, timeframe: timeframe ?? "3月" })], summary: `生成 ${symbols.join("、")} 的 AI 比较页面` };
  }
  if (/第一个关键事件|事件\s*1/.test(text)) return { raw, intent: "EXPLAIN_EVENT", actions: [action("SHOW_EVENT_DETAIL", "EVENT_POPOVER", { index: 1 })], summary: "解释第一个图表事件" };
  if (/第二个关键事件|事件\s*2/.test(text)) return { raw, intent: "EXPLAIN_EVENT", actions: [action("SHOW_EVENT_DETAIL", "EVENT_POPOVER", { index: 2 })], summary: "解释第二个图表事件" };

  if (/最近一个月/.test(text) && /为什么|上涨|下跌|变化/.test(text)) {
    return { raw, intent: "EXPLAIN_MOVE", actions: [action("SET_TIME_RANGE", "CENTER_CANVAS", { timeframe: "1月" }), action("SHOW_MOVE_ANALYSIS", "CENTER_CANVAS", { symbol: symbol ?? current, question: text })], summary: `生成 ${symbol ?? current ?? "当前证券"} 最近一个月的价格变化分析并标记关键事件` };
  }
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
