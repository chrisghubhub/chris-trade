import { sinceLastEvents } from "../lib/demo-data";
import type { ProjectState } from "../lib/types";

export function SinceLastVisitView({ project, onBack }: { project: ProjectState; onBack: () => void }) {
  const events = sinceLastEvents.filter((event) => new Date(event.occurredAt) > new Date(project.lastVisitedAt) && event.projects.includes(project.id) && event.symbols.some((symbol) => project.watchlist.includes(symbol)));
  return <section className="since-view panel"><header><div><small>SINCE LAST VISIT · {project.name}</small><h2>自上次访问以来</h2><p>时间基线：{new Date(project.lastVisitedAt).toLocaleString("zh-CN", { hour12: false })} · 已按 Project 标的池与监控规则过滤</p></div><button type="button" onClick={onBack}>← 返回行情</button></header><div className="since-summary">{["新发生", "已更新", "已失效", "尚待验证"].map((kind) => <div key={kind}><b>{events.filter((event) => event.kind === kind).length}</b><span>{kind}</span></div>)}</div><div className="since-list">{events.map((event) => <article key={event.title} className={`tone-${event.tone}`}><span>{event.kind}</span><div><small>{event.time} · {event.symbols.join(" / ")} · {event.type}</small><h3>{event.title}</h3><p>{event.detail}</p><dl><div><dt>对论点影响</dt><dd>{event.thesisImpact}</dd></div><div><dt>证据状态</dt><dd>{event.evidence}</dd></div></dl></div></article>)}</div></section>;
}
