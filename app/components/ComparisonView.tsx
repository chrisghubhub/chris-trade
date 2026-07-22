import { quarterlyComparisonSeries, stockBySymbol } from "../lib/demo-data";
import type { ComparisonSeries } from "../lib/types";

export function ComparisonView({ symbols, timeframe, series, pinned, onSave, onPin, onAsk, onBack }: { symbols: string[]; timeframe: string; series?: ComparisonSeries[]; pinned: boolean; onSave: () => void; onPin: () => void; onAsk: () => void; onBack: () => void }) {
  const items = symbols.slice(0, 4).map((symbol) => stockBySymbol[symbol]).filter(Boolean);
  const quarterSeries = (series ?? quarterlyComparisonSeries).filter((item) => symbols.includes(item.symbol));
  const isQuarterly = timeframe === "4季" && quarterSeries.length > 0;
  return <section className="comparison-view panel">
    <header><div><small>AI 生成页面 · DEMO / 模拟数据</small><h2>{items.map((item) => item.symbol).join(" vs ")} · {isQuarterly ? "最近四个季度" : `最近${timeframe}`}</h2><p>数据中心业务 · 季度序列、趋势、驱动、管理层表述示例与反证风险</p></div><div className="generated-actions"><button type="button" onClick={onSave}>保存到 Project</button><button type="button" className={pinned ? "active" : ""} onClick={onPin}>{pinned ? "已固定" : "固定到工作区"}</button><button type="button" onClick={onAsk}>追问此视图</button><button type="button" onClick={onBack}>关闭 / 返回</button></div></header>
    {isQuarterly && <div className="quarter-compare" data-testid="quarterly-comparison"><div className="quarter-table-wrap"><table><thead><tr><th>标的 / 指标</th>{[0, 1, 2, 3].map((index) => <th key={index}>{quarterSeries[0]?.quarters[index]?.quarter}</th>)}<th>趋势</th></tr></thead><tbody>{quarterSeries.map((item) => <tr key={item.symbol}><td><b>{item.symbol}</b><small>{item.metric}</small></td>{item.quarters.map((quarter) => <td key={quarter.quarter}>{quarter.unit}{quarter.value.toFixed(1)}</td>)}<td><span className="trend-up">↗ 连续增长</span></td></tr>)}</tbody></table></div><div className="quarter-evidence">{quarterSeries.map((item) => <article key={item.symbol}><header><b>{item.symbol}</b><span>DEMO 序列</span></header><dl><div><dt>业务驱动</dt><dd>{item.driver}</dd></div><div><dt>管理层表述示例</dt><dd>{item.managementExample}</dd></div><div><dt>反证风险</dt><dd>{item.counterRisk}</dd></div></dl></article>)}</div></div>}
    <div className="comparison-price multi" style={{ gridTemplateColumns: `repeat(${items.length},minmax(0,1fr))` }}>{items.map((item, index) => <article key={item.symbol}><span>{item.symbol}</span><b className={item.change >= 0 ? "up" : "down"}>{item.change >= 0 ? "+" : ""}{(Math.abs(item.change) * (1.8 + index * .2)).toFixed(1)}%</b><i style={{ "--score": `${Math.min(92, 42 + item.epsRevision * 6)}%` } as React.CSSProperties} /><small>区间模拟趋势</small></article>)}</div>
    <div className="compare-metrics multi" style={{ "--compare-count": items.length } as React.CSSProperties}>
      <div><span>关键指标</span>{items.map((item) => <b key={item.symbol}>{item.symbol}</b>)}</div>
      <div><span>EPS 预期变化</span>{items.map((item) => <b key={item.symbol}>+{item.epsRevision}%</b>)}</div>
      <div><span>远期 P/E</span>{items.map((item) => <b key={item.symbol}>{item.pe}x</b>)}</div>
      <div><span>业务驱动</span>{items.map((item) => <b key={item.symbol}>{item.sector}</b>)}</div>
      <div><span>管理层表述示例</span>{items.map((item, index) => <b key={item.symbol}>{index === 0 ? "需求可见度增强" : index === 1 ? "产品组合持续改善" : "客户定制需求增长"}</b>)}</div>
      <div><span>反证风险</span>{items.map((item, index) => <b key={item.symbol}>{index === 0 ? "估值领先盈利" : index === 1 ? "兑现节奏" : "客户集中度"}</b>)}</div>
    </div>
    <div className="comparison-thesis multi">{items.map((item, index) => <article key={item.symbol}><small>{item.symbol} · AI 基础判断</small><h3>{item.epsRevision >= 4 ? "盈利修正较强" : "产品兑现仍是核心变量"}</h3><p>{item.sector} 的趋势需要由收入、利润率和客户资本开支交叉验证。{index === 0 ? "当前领先，但安全边际更窄。" : "当前处于追赶或验证阶段。"}</p></article>)}</div>
    <footer className="generated-sources" data-testid="generated-last-content"><span>数据来源：公司披露示例、行业样本与 Chris Trade Demo 模型</span><span>数据时间：2026-07-21 16:00 CST · 模拟数据 · 非实时 · 不构成投资建议</span></footer>
  </section>;
}
