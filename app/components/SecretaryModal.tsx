"use client";

import { useMemo, useState } from "react";

export type StrategyId = "take-profit" | "stop-loss" | "fundamental" | "earnings" | "auto-sell";
type NodeTone = "monitor" | "analysis" | "policy" | "risk" | "human" | "simulation" | "future";

const strategies: Array<{ id: StrategyId; title: string; description: string; path: string[] }> = [
  { id: "take-profit", title: "自动止盈", description: "达到收益阈值后仍核验趋势、仓位和税费影响。", path: ["monitor", "signal", "evidence", "analysis", "policy", "risk", "notify", "confirm", "draft", "order", "record"] },
  { id: "stop-loss", title: "自动止损", description: "识别异常波动，避免机械地在噪声中触发卖出。", path: ["monitor", "signal", "evidence", "analysis", "policy", "risk", "notify", "confirm", "draft", "order", "record"] },
  { id: "fundamental", title: "基本面恶化提醒", description: "多来源验证投资逻辑是否失效，并保留反证。", path: ["monitor", "signal", "evidence", "analysis", "policy", "risk", "branch", "notify", "record"] },
  { id: "earnings", title: "财报监控", description: "跟踪财报、指引和关键业务指标的持续变化。", path: ["monitor", "signal", "evidence", "analysis", "branch", "notify", "record"] },
  { id: "auto-sell", title: "自动卖出 · 概念", description: "当前只生成建议与模拟草稿，不能无人值守交易。", path: ["monitor", "signal", "evidence", "analysis", "policy", "risk", "notify", "confirm", "draft", "order", "record", "autonomous"] },
];

const nodes: Array<{ id: string; label: string; tone: NodeTone; detail: string; state: string }> = [
  { id: "monitor", label: "持续监控", tone: "monitor", detail: "监控 NVDA / AI 基础设施项目；当前 Demo 仅展示可观察状态。", state: "等待条件" },
  { id: "signal", label: "信号触发", tone: "monitor", detail: "示例：回撤、止盈、财报指引或关键业务指标发生变化。", state: "已收到示例信号" },
  { id: "evidence", label: "信息与证据收集", tone: "analysis", detail: "检查数据时间、来源一致性、冲突和缺失，不伪造实时引用。", state: "3 条示例证据" },
  { id: "analysis", label: "分析判断", tone: "analysis", detail: "判断变化是噪声、待观察还是足以改变投资逻辑。", state: "置信度：中等" },
  { id: "policy", label: "投资策略校验", tone: "policy", detail: "核对止盈/止损/基本面规则及用户预设条件。", state: "条件部分满足" },
  { id: "risk", label: "风险与权限校验", tone: "risk", detail: "核对数据时效、仓位、风险敞口和动作权限；不满足即阻止。", state: "必须人工确认" },
  { id: "branch", label: "决策分支", tone: "policy", detail: "进入继续观察、重要变化、策略触发或安全阻止四种分支。", state: "策略触发分支" },
  { id: "notify", label: "通知用户", tone: "human", detail: "说明触发原因、证据、不确定性、风险和下一步建议。", state: "待用户处理" },
  { id: "confirm", label: "人工确认 / 继续监控", tone: "human", detail: "用户可确认、取消或让投资秘书继续观察。", state: "确认必需" },
  { id: "draft", label: "生成模拟订单草稿", tone: "simulation", detail: "只创建结构化买卖草稿，不进入真实券商。", state: "未生成" },
  { id: "order", label: "独立订单确认", tone: "human", detail: "必须进入最高业务浮层，由用户再次确认；只能模拟执行或取消。", state: "未进入" },
  { id: "record", label: "记录结果并继续追踪", tone: "monitor", detail: "记录触发、判断、确认结果与 Project 写入状态。", state: "可写入 Project" },
  { id: "autonomous", label: "无人值守自动执行", tone: "future", detail: "未来能力 / P2 / 当前不可用。", state: "锁定" },
];

const branches = [
  ["A · 证据不足", "标记噪声或待观察；不生成交易建议；更新 Tracking Task。", "observe"],
  ["B · 重要但不足以交易", "生成变化摘要并通知；更新 Project / Since last visit。", "notify"],
  ["C · 触发用户策略", "核验时效、置信度、仓位与风险后，提出减仓或卖出建议。", "trade"],
  ["D · 安全或权限不满足", "阻止进入执行阶段，保留证据和阻止原因。", "blocked"],
];

export function SecretaryModal({ prompt, initialStrategy = "stop-loss", initialRunDemo = false, onClose, onRecord }: { prompt: string; initialStrategy?: StrategyId; initialRunDemo?: boolean; onClose: () => void; onRecord: (summary: string) => void }) {
  const [strategyId, setStrategyId] = useState<StrategyId>(initialStrategy);
  const [activeId, setActiveId] = useState(initialStrategy === "fundamental" ? "evidence" : initialStrategy === "auto-sell" ? "risk" : "risk");
  const [ranDemo, setRanDemo] = useState(initialRunDemo);
  const [recorded, setRecorded] = useState(false);
  const strategy = strategies.find((item) => item.id === strategyId)!;
  const active = useMemo(() => nodes.find((node) => node.id === activeId)!, [activeId]);
  const record = () => { onRecord(`${strategy.title} 概念演示：信号已核验，风险校验要求人工确认；未执行真实交易。`); setRecorded(true); };

  return <div className="modal-backdrop secretary-layer" data-overlay="secretary" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="secretary-modal" role="dialog" aria-modal="true" aria-label="AI 投资秘书"><header><div><span>概念演示 · 仅分析与模拟</span><h2>AI 投资秘书</h2><p>Prompt → Policy → Agent → Observable State</p></div><button type="button" aria-label="关闭投资秘书" onClick={onClose}>×</button></header><div className="secretary-body"><section className="secretary-prompt"><small>当前任务 Prompt</small><p>{prompt || "持续监控 AI 资本开支、财报和风险敞口；条件触发时先分析、核验策略与风险，再通知我。任何订单都必须独立确认。"}</p><div><span>Current asset · NVDA</span><span>Timeframe · 长期</span><span>Project · 美国 AI 投资主线</span><span>Data time · 2026-07-21 Demo</span></div></section><section className="strategy-section"><header><div><small>策略与路径联动</small><h3>选择策略查看实际经过的节点</h3></div><button type="button" onClick={() => setRanDemo(true)}>运行概念演示</button></header><div className="strategy-grid">{strategies.map((item) => <button type="button" key={item.id} className={strategyId === item.id ? "active" : ""} onClick={() => { setStrategyId(item.id); setActiveId(item.id === "auto-sell" ? "risk" : item.id === "fundamental" ? "evidence" : "signal"); }}><b>{item.title}</b><span>{item.description}</span>{item.id === "auto-sell" && <em>P2 自动执行锁定</em>}</button>)}</div></section><section className="decision-map" aria-label="投资秘书决策路径图"><header><div><small>投资秘书决策路径图</small><h3>{strategy.title} · 主路径</h3></div><span>点击节点查看证据与状态</span></header><div className="decision-flow">{nodes.map((node, index) => <div className="decision-step" key={node.id}><button type="button" className={`decision-node tone-${node.tone} ${strategy.path.includes(node.id) ? "in-path" : "dimmed"} ${activeId === node.id ? "active" : ""}`} onClick={() => setActiveId(node.id)} aria-pressed={activeId === node.id}><span>{String(index + 1).padStart(2, "0")}</span><b>{node.label}</b><em>{node.state}</em></button>{index < nodes.length - 1 && <i aria-hidden="true">↓</i>}</div>)}</div><div className="decision-detail"><small>SELECTED NODE · {active.tone.toUpperCase()}</small><h4>{active.label}</h4><p>{active.detail}</p><dl><div><dt>触发时间</dt><dd>{ranDemo ? "2026-07-21 14:32 · Demo" : "等待条件"}</dd></div><div><dt>关键证据</dt><dd>{ranDemo ? "价格 / 财报 / 风险规则示例" : "尚未收集"}</dd></div><div><dt>AI 判断</dt><dd>{ranDemo ? "信号需核验，不可直接交易" : "尚无判断"}</dd></div><div><dt>下一步</dt><dd>{active.state}</dd></div></dl></div><div className="decision-branches">{branches.map(([title, description, tone]) => <article className={`branch-${tone}`} key={title}><b>{title}</b><p>{description}</p></article>)}</div></section><section className="observable-state"><small>OBSERVABLE STATE · 可追溯</small>{[["当前节点", ranDemo ? "风险与权限校验" : "持续监控"],["触发信号", ranDemo ? `${strategy.title} 示例条件` : "尚未触发"],["进入下一步原因", ranDemo ? "证据相关但需仓位与权限核验" : "等待可验证信号"],["订单草稿", "未生成"],["用户结果", "未处理"],["Project 写入", recorded ? "已写入概念记录" : "尚未写入"]].map(([key, value]) => <div key={key}><span>{key}</span><b>{value}</b></div>)}<button type="button" onClick={record} disabled={recorded}>{recorded ? "已写入当前 Project" : "把可观察状态写入 Project"}</button></section></div><footer><p>当前可模拟监控、判断、通知、订单草稿与确认；不连接券商，不声称后台 Agent 正在运行。无人值守自动执行为未来能力 / P2 / 当前不可用。</p><button type="button" onClick={onClose}>完成查看</button></footer></section></div>;
}
