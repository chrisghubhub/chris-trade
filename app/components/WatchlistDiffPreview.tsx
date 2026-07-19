import type { WatchlistPreview } from "../lib/types";

export function WatchlistDiffPreview({ preview, onApply, onCancel }: { preview: WatchlistPreview; onApply: () => void; onCancel: () => void }) {
  return <section className="watchlist-diff"><header><div><small>DIFF PREVIEW</small><h3>{preview.title}</h3></div><button type="button" onClick={onCancel}>×</button></header><div className="diff-groups"><div><span className="keep">保留</span><p>{preview.keep.join(" · ")}</p><small>包含当前持仓标的</small></div><div><span className="add">加入</span><p>{preview.add.join(" · ")}</p><small>AI 基础设施扩展</small></div><div><span className="remove">移除</span><p>{preview.remove.length ? preview.remove.join(" · ") : "无"}</p><small>持仓标的不会被移除</small></div></div><footer><button type="button" onClick={onCancel}>取消</button><button type="button" className="primary" onClick={onApply}>应用变更</button></footer></section>;
}
