import type { AppState, ComparisonSeries, ProjectState, Stock } from "./types";

export const stocks: Stock[] = [
  { symbol: "NVDA", name: "NVIDIA", price: 182.42, change: 2.84, sector: "AI 芯片", pe: 42.6, epsRevision: 6.4, marketCap: "4.45T", volume: "188.3M", market: "美国", exchange: "NASDAQ", currency: "USD", aliases: ["NVIDIA", "英伟达"] },
  { symbol: "AMD", name: "AMD", price: 168.73, change: 1.92, sector: "计算平台", pe: 36.8, epsRevision: 3.1, marketCap: "273.4B", volume: "64.2M", market: "美国", exchange: "NASDAQ", currency: "USD", aliases: ["AMD", "超威半导体"] },
  { symbol: "AVGO", name: "Broadcom", price: 351.16, change: -0.62, sector: "网络芯片", pe: 38.2, epsRevision: 4.8, marketCap: "1.65T", volume: "25.9M", market: "美国", exchange: "NASDAQ", currency: "USD", aliases: ["Broadcom", "博通"] },
  { symbol: "TSM", name: "台积电 ADR", price: 264.18, change: 1.37, sector: "先进制程", pe: 28.4, epsRevision: 2.7, marketCap: "1.37T", volume: "19.8M", market: "美国", exchange: "NYSE", currency: "USD", aliases: ["TSMC", "台积电"] },
  { symbol: "ASML", name: "ASML", price: 1284.92, change: -1.16, sector: "光刻设备", pe: 41.9, epsRevision: 1.4, marketCap: "504.8B", volume: "1.6M", market: "美国", exchange: "NASDAQ", currency: "USD", aliases: ["阿斯麦"] },
  { symbol: "VRT", name: "Vertiv", price: 173.55, change: 3.21, sector: "数据中心电力", pe: 44.3, epsRevision: 7.2, marketCap: "65.2B", volume: "8.4M", market: "美国", exchange: "NYSE", currency: "USD", aliases: ["Vertiv", "维谛技术"] },
  { symbol: "CEG", name: "Constellation", price: 312.64, change: 1.48, sector: "数据中心能源", pe: 31.2, epsRevision: 4.1, marketCap: "97.3B", volume: "3.2M", market: "美国", exchange: "NASDAQ", currency: "USD", aliases: ["Constellation"] },
  { symbol: "ANET", name: "Arista Networks", price: 146.28, change: 2.12, sector: "数据中心网络", pe: 39.7, epsRevision: 5.6, marketCap: "183.7B", volume: "6.8M", market: "美国", exchange: "NYSE", currency: "USD", aliases: ["Arista", "锐捷网络"] },
];

export const stockBySymbol = Object.fromEntries(stocks.map((stock) => [stock.symbol, stock]));

const projects: ProjectState[] = [
  {
    id: "ai-us", name: "美国 AI 投资主线", thesis: "跟踪 AI 计算、网络、先进制程与数据中心基础设施的盈利兑现。",
    watchlist: ["NVDA", "AMD", "AVGO", "TSM", "ASML", "VRT"],
    monitoringRules: ["云厂商 CapEx 指引变化", "Blackwell 交付与先进封装产能", "估值扩张快于盈利上修时提醒"],
    memory: ["用户偏好：先看反证，再看强化证据"],
    savedViews: [], notes: [], layoutState: "三栏行情 + 底部交易抽屉",
    chatContextSummary: "围绕美国 AI 计算、网络、先进制程和基础设施进行持续研究。", trackingTasks: [], pinnedViewIds: [], lastWorkspace: null,
    createdAt: "2026-07-01T09:00:00+08:00",
    activity: [{ id: "seed-1", type: "system", summary: "系统更新了 3 条自上次访问以来的变化", timestamp: "2026-07-19T09:30:00+08:00" }],
    lastVisitedAt: "2026-07-18T18:40:00+08:00", sinceLastCount: 4,
  },
  {
    id: "quality-growth", name: "高质量科技增长", thesis: "寻找自由现金流强、竞争优势明确且盈利预期稳定上修的科技公司。",
    watchlist: ["AVGO", "ASML", "NVDA", "ANET"],
    monitoringRules: ["自由现金流转化率低于 80%", "竞争份额出现连续两个季度下滑"],
    memory: ["用户确认保存：不因单日价格波动改变长期判断"],
    savedViews: [], notes: [], layoutState: "三栏行情 + 底部交易抽屉",
    chatContextSummary: "优先追踪现金流、竞争优势和盈利修正。", trackingTasks: [], pinnedViewIds: [], lastWorkspace: null,
    createdAt: "2026-07-05T10:30:00+08:00",
    activity: [{ id: "seed-2", type: "user", summary: "用户保存了质量增长筛选标准", timestamp: "2026-07-16T15:10:00+08:00" }],
    lastVisitedAt: "2026-07-16T15:10:00+08:00", sinceLastCount: 7,
  },
];

export function createInitialState(): AppState {
  return {
    currentProjectId: "ai-us",
    projects: structuredClone(projects),
    workspace: {
      selectedSymbol: "NVDA", timeframe: "1月", rightPanel: "盘口", bottomTab: "持仓",
      canvasMode: "chart", comparisonSymbols: ["NVDA", "AMD"], chartRevision: 0, insightKind: "move",
      highlightedEvents: true, watchlistPreview: null, orderDraft: null, orderModalOpen: false,
      inlineResult: null, eventPopover: null, projectDrawerOpen: false, researchDrawerOpen: false, researchTab: "总览",
      secretaryModalOpen: false, secretaryPrompt: "", generatedView: null,
      context: { selectedSymbols: ["NVDA"], currentGeneratedViewId: null, lastComparedSymbols: [], lastModifiedCollection: [], referencedComponentId: null, pinnedGeneratedViewIds: [], currentProjectId: "ai-us", currentTimeframe: "1月", currentRightPanel: "盘口", recentAnalysisType: null, recentResult: null },
    },
  };
}

export const quarterlyComparisonSeries: ComparisonSeries[] = [
  { symbol: "NVDA", metric: "数据中心收入（十亿美元）", quarters: [
    { quarter: "FY26 Q3", value: 51.2, unit: "$B", direction: "up" }, { quarter: "FY26 Q4", value: 58.4, unit: "$B", direction: "up" },
    { quarter: "FY27 Q1", value: 64.1, unit: "$B", direction: "up" }, { quarter: "FY27 Q2", value: 69.8, unit: "$B", direction: "up" },
  ], driver: "加速器平台换代与机架级系统交付", managementExample: "需求可见度延伸，但供给与系统部署仍是约束。", counterRisk: "云客户资本开支放缓或机架部署推迟" },
  { symbol: "AMD", metric: "数据中心收入（十亿美元）", quarters: [
    { quarter: "FY25 Q3", value: 4.2, unit: "$B", direction: "up" }, { quarter: "FY25 Q4", value: 4.7, unit: "$B", direction: "up" },
    { quarter: "FY26 Q1", value: 5.0, unit: "$B", direction: "up" }, { quarter: "FY26 Q2", value: 5.5, unit: "$B", direction: "up" },
  ], driver: "Instinct 产品放量与服务器 CPU 组合改善", managementExample: "客户验证扩大，收入确认节奏取决于平台部署。", counterRisk: "加速器份额兑现慢于市场预期" },
  { symbol: "AVGO", metric: "AI 半导体相关收入（十亿美元）", quarters: [
    { quarter: "FY25 Q3", value: 5.1, unit: "$B", direction: "up" }, { quarter: "FY25 Q4", value: 5.8, unit: "$B", direction: "up" },
    { quarter: "FY26 Q1", value: 6.4, unit: "$B", direction: "up" }, { quarter: "FY26 Q2", value: 7.2, unit: "$B", direction: "up" },
  ], driver: "定制加速器与数据中心网络需求", managementExample: "定制项目管线扩大，客户集中度仍需持续披露。", counterRisk: "大客户项目延迟或网络需求波动" },
];

export const sinceLastEvents = [
  { projects: ["ai-us"], symbols: ["NVDA", "VRT"], occurredAt: "2026-07-20T11:24:00+08:00", kind: "新发生", time: "今天 11:24", type: "交付", title: "合作伙伴更新 Blackwell 机架级交付节奏", detail: "交付瓶颈进一步转向数据中心电力与网络侧。", thesisImpact: "强化 AI 基础设施盈利兑现", evidence: "公司材料 + 伙伴交叉验证", tone: "positive" },
  { projects: ["ai-us", "quality-growth"], symbols: ["NVDA", "AVGO", "ANET"], occurredAt: "2026-07-20T10:58:00+08:00", kind: "已更新", time: "今天 10:58", type: "资本开支", title: "云厂商资本开支样本上修", detail: "加权 CapEx 增速由 27% 调整为 31%。", thesisImpact: "需求假设边际上调", evidence: "三家客户公开指引", tone: "positive" },
  { projects: ["ai-us"], symbols: ["NVDA", "TSM"], occurredAt: "2026-07-20T09:20:00+08:00", kind: "已失效", time: "今天 09:20", type: "供应链", title: "HBM 交付延期传闻", detail: "已被两份供应链更新否定，不再进入当前判断。", thesisImpact: "移除原负面假设", evidence: "来源冲突；无法可靠归因", tone: "muted" },
  { projects: ["ai-us"], symbols: ["TSM", "ASML"], occurredAt: "2026-07-20T08:15:00+08:00", kind: "尚待验证", time: "今天 08:15", type: "产能", title: "先进封装月产能继续上调", detail: "目前只有渠道数据，等待公司月度数据验证。", thesisImpact: "若确认将缓解交付约束", evidence: "单一渠道，待公司验证", tone: "warning" },
  { projects: ["quality-growth"], symbols: ["AVGO"], occurredAt: "2026-07-19T16:40:00+08:00", kind: "新发生", time: "昨天 16:40", type: "现金流", title: "Broadcom 现金流转化率保持高位", detail: "模拟样本显示营运资本拖累低于预期。", thesisImpact: "强化质量增长筛选结果", evidence: "财务模型模拟", tone: "positive" },
];
