"use client";

import { useState } from "react";
import type { Stock } from "../lib/types";

export function ResearchDrawer({ stock, tab, onTab, onClose }: { stock: Stock; tab: string; onTab: (tab: string) => void; onClose: () => void }) {
  const [showBasis, setShowBasis] = useState(false);
  const tabs = ["总览", "关键变化", "最新消息", "基础分析", "风险", "来源"];
  return <div className="research-layer"><button type="button" className="research-scrim" aria-label="关闭完整分析" onClick={onClose} /><section className="research-drawer"><header><div><small>FULL RESEARCH · {stock.symbol} · 模拟数据</small><h2>{stock.name} 完整分析</h2><p>仅在用户主动查看完整研究时展开。</p></div><div><span>Demo 置信度示意</span><button type="button" aria-expanded={showBasis} onClick={() => setShowBasis((value) => !value)}>依据说明 ⓘ</button><button type="button" onClick={onClose}>收起 ↓</button>{showBasis && <aside className="basis-popover"><b>置信度依据</b><p>综合示例证据的一致性、时效性、来源层级与冲突状态；它不是统计概率，也不代表投资建议。</p></aside>}</div></header><nav>{tabs.map((item) => <button type="button" key={item} className={item === tab ? "active" : ""} onClick={() => onTab(item)}>{item}</button>)}</nav><div className="research-content">{tab === "来源" ? <SourceDetails /> : <ResearchContent stock={stock} tab={tab} />}</div></section></div>;
}

function ResearchContent({ stock, tab }: { stock: Stock; tab: string }) {
  return <div className="research-summary"><article><small>{tab} · 一句话判断</small><h3>{stock.symbol} 的盈利预期仍在上修，但估值已经要求交付继续兑现。</h3><p>本区域使用明确标注的模拟数据。系统把新闻映射到盈利假设、估值与反证，而不是把新闻摘要当作结论。</p></article><div>{[["关键变化", "3 项", "交付、CapEx、供应链"], ["EPS 预期", `+${stock.epsRevision}%`, "过去 30 天"], ["远期 P/E", `${stock.pe}x`, "高于历史中枢"], ["反证风险", "中高", "估值领先盈利"]].map(([a,b,c]) => <section key={a}><small>{a}</small><b>{b}</b><p>{c}</p></section>)}</div></div>;
}

function SourceDetails() {
  return <div className="source-details"><div className="example-source-note"><b>示例来源</b><p>以下条目用于演示证据结构，没有伪造外部链接。</p></div>{[["公司公告", "一手来源", "示例：公司投资者关系材料"], ["电话会纪要", "一手来源", "示例：季度业绩电话会"], ["资本开支指引", "交叉验证", "示例：客户公开文件"], ["供应链变化", "待验证", "示例：渠道数据"]].map(([name,type,detail]) => <article key={name}><div><b>{name}</b><span>{type}</span></div><p>{detail}</p><details><summary>展开示例详情</summary><p>此处只展示来源层级、验证状态和摘要结构；下一阶段再接入真实来源与引用定位。</p></details></article>)}</div>;
}
