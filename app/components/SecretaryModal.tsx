"use client";

import { useMemo, useState } from "react";

const nodes = [
  { id: "monitor", label: "持续监控资本开支预期", metric: "AI CapEx 一致预期", window: "每周", threshold: "持续追踪", permission: "仅分析", approval: "否" },
  { id: "down", label: "连续两周下调？", metric: "预期变化", window: "2 周", threshold: "< 0%", permission: "判断", approval: "否" },
  { id: "exposure", label: "组合暴露高于30%？", metric: "相关风险敞口", window: "当前", threshold: "> 30%", permission: "读取模拟组合", approval: "否" },
  { id: "plans", label: "生成三个调整方案", metric: "风险/收益权衡", window: "触发时", threshold: "3 个方案", permission: "建议", approval: "否" },
  { id: "drawdown", label: "预计回撤超过15%？", metric: "情景回撤", window: "90 日", threshold: "> 15%", permission: "分析", approval: "否" },
  { id: "approve", label: "通知用户审批", metric: "用户确认", window: "触发时", threshold: "必须确认", permission: "通知", approval: "是" },
  { id: "risk", label: "进入紧急风控流程", metric: "高风险条件", window: "触发后", threshold: "审批后", permission: "仅提出方案", approval: "是" },
];

export function SecretaryModal({ prompt, onClose }: { prompt: string; onClose: () => void }) {
  const [activeId, setActiveId] = useState("monitor");
  const [overrides, setOverrides] = useState<Record<string, { window?: string; threshold?: string; permission?: string }>>({});
  const active = useMemo(() => ({ ...nodes.find((node) => node.id === activeId)!, ...overrides[activeId] }), [activeId, overrides]);
  const set = (field: "window" | "threshold" | "permission", value: string) => setOverrides((current) => ({ ...current, [activeId]: { ...current[activeId], [field]: value } }));
  return <div className="modal-backdrop secretary-layer" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="secretary-modal" role="dialog" aria-modal="true" aria-label="AI 投资秘书"><header><div><span>概念演示</span><h2>AI 投资秘书</h2><p>Prompt → Policy → Agent → Observable State</p></div><button type="button" aria-label="关闭投资秘书" onClick={onClose}>×</button></header><div className="secretary-body"><section className="secretary-prompt"><small>示例 Prompt</small><p>{prompt || "如果AI资本开支预期连续两周下调，并且我的相关风险敞口仍高于30%，先提出三个降低风险的方案；除非预计回撤超过15%，否则不要自动交易。"}</p></section><div className="secretary-workspace"><section className="workflow"><small>可视化工作流 · 点击节点编辑</small>{nodes.map((node, index) => <div key={node.id} className="workflow-step"><button type="button" className={activeId === node.id ? "active" : ""} onClick={() => setActiveId(node.id)}><b>{String(index + 1).padStart(2, "0")}</b><span>{node.label}</span><em>{node.approval === "是" ? "需审批" : "可观察"}</em></button>{index < nodes.length - 1 && <i>↓</i>}</div>)}</section><section className="node-editor"><small>节点参数</small><h3>{active.label}</h3><label><span>指标</span><input value={active.metric} readOnly /></label><label><span>时间窗口</span><input value={active.window} onChange={(event) => set("window", event.target.value)} /></label><label><span>阈值</span><input value={active.threshold} onChange={(event) => set("threshold", event.target.value)} /></label><label><span>动作权限</span><select value={active.permission} onChange={(event) => set("permission", event.target.value)}><option>仅分析</option><option>判断</option><option>建议</option><option>通知</option><option>读取模拟组合</option><option>仅提出方案</option></select></label><div className="approval-line"><span>是否需要审批</span><b>{active.approval}</b></div><p>参数修改只保存在当前浏览器，用于表达“编辑节点”，不会启动后台任务。</p></section></div><section className="observable-state"><small>OBSERVABLE STATE</small>{[["当前状态","等待条件"],["上次检查","2026-07-21 14:30 · Demo"],["下一步","继续监控"],["权限","仅分析"],["最近动作","尚无"],["交易审批","必须由用户确认"]].map(([key, value]) => <div key={key}><span>{key}</span><b>{value}</b></div>)}</section></div><footer><p>这是产品概念演示。当前 Demo 不会后台运行、持续监控真实市场或自动执行交易。</p><button type="button" onClick={onClose}>完成查看</button></footer></section></div>;
}
