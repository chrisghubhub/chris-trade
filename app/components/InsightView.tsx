import type { InsightKind, Stock } from "../lib/types";

const content = {
  move: { eyebrow: "PRICE MOVE · AI 归因", title: "这次变化不只是价格：预期、事件与估值同时移动", summary: "盈利预期上修是主因，交付消息提供短期催化；估值扩张贡献了部分涨幅，也降低了容错率。", cards: [["变化", "EPS 预期 +6.4%", "过去 30 天一致上修"], ["最新消息", "交付节奏改善", "两条示例来源交叉验证"], ["AI 基础分析", "增长兑现仍强", "估值已反映部分乐观"]] },
  news: { eyebrow: "NEWS IMPACT · 影响链", title: "消息不是结论：先映射到经营假设，再判断价格影响", summary: "系统把最新消息拆到需求、交付、利润率与估值四层，避免用标题情绪替代分析。", cards: [["客户 CapEx", "需求假设上调", "影响收入与订单可见度"], ["交付更新", "兑现概率提高", "影响收入确认节奏"], ["供应链", "仍待验证", "暂不进入基础判断"]] },
  fundamental: { eyebrow: "FUNDAMENTAL CHANGE · 基础面", title: "盈利在变好，但估值安全边际没有同步扩大", summary: "当前判断由盈利修正、收入假设与利润率三组变化构成；价格涨幅已经领先部分基本面变化。", cards: [["EPS 修正", "+6.4%", "过去 30 天"], ["远期 P/E", "42.6x", "高于历史中枢"], ["关键验证", "交付→收入", "下一次业绩前持续追踪"]] },
  counterevidence: { eyebrow: "COUNTEREVIDENCE · 反证优先", title: "先问什么会让当前判断失效", summary: "最重要的风险不是单日下跌，而是交付无法转化为收入、客户资本开支放缓，或估值继续领先盈利。", cards: [["核心反证", "交付兑现变慢", "将直接下调收入假设"], ["集中度", "客户 CapEx", "任一大客户下修会放大影响"], ["证据状态", "一项待验证", "供应链仅有单一渠道"]] },
} satisfies Record<InsightKind, { eyebrow: string; title: string; summary: string; cards: string[][] }>;

export function InsightView({ kind, stock, onBack, onResearch }: { kind: InsightKind; stock: Stock; onBack: () => void; onResearch: () => void }) {
  const item = content[kind];
  return <section className={`insight-view insight-${kind} panel`}><header><div><small>{item.eyebrow} · 模拟数据</small><h2>{stock.symbol} · {item.title}</h2><p>{item.summary}</p></div><button type="button" onClick={onBack}>← 返回行情</button></header><div className="insight-cards">{item.cards.map(([label, value, detail]) => <article key={label}><small>{label}</small><b>{value}</b><p>{detail}</p></article>)}</div><section className="insight-chain"><div><span>01</span><b>事实层</b><p>行情快照、Project 规则与示例来源</p></div><i>→</i><div><span>02</span><b>假设层</b><p>需求、交付、盈利与估值变化</p></div><i>→</i><div><span>03</span><b>判断层</b><p>强化证据、反证与待验证项分开呈现</p></div></section><footer><p>这是结构化演示分析，不构成投资建议。</p><button type="button" onClick={onResearch}>打开完整分析</button></footer></section>;
}
