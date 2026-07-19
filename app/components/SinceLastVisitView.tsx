import { sinceLastEvents } from "../lib/demo-data";

export function SinceLastVisitView({ projectName, lastVisitedAt, onBack }: { projectName: string; lastVisitedAt: string; onBack: () => void }) {
  return <section className="since-view panel"><header><div><small>SINCE LAST VISIT · {projectName}</small><h2>自上次访问以来</h2><p>时间基线：{new Date(lastVisitedAt).toLocaleString("zh-CN", { hour12: false })}</p></div><button type="button" onClick={onBack}>← 返回行情</button></header><div className="since-summary">{["新发生", "已更新", "已失效", "尚待验证"].map((kind) => <div key={kind}><b>{sinceLastEvents.filter((event) => event.kind === kind).length}</b><span>{kind}</span></div>)}</div><div className="since-list">{sinceLastEvents.map((event) => <article key={event.title} className={`tone-${event.tone}`}><span>{event.kind}</span><div><small>{event.time}</small><h3>{event.title}</h3><p>{event.detail}</p></div></article>)}</div></section>;
}
