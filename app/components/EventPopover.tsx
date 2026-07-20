"use client";

import { useEffect, useRef } from "react";
import type { EventPopoverState } from "../lib/types";

export function EventPopover({ event, onClose, onFollowUp, onResearch }: { event: EventPopoverState; onClose: () => void; onFollowUp: () => void; onResearch: () => void }) {
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => { const dismiss = (pointer: PointerEvent) => { if (rootRef.current && !rootRef.current.contains(pointer.target as Node) && !(pointer.target as Element).closest?.(".event-marker")) onClose(); }; document.addEventListener("pointerdown", dismiss); return () => document.removeEventListener("pointerdown", dismiss); }, [onClose]);
  return <aside ref={rootRef} className={`event-popover event-popover-${event.index}`} role="dialog" aria-label={`关键事件 ${event.index}`}><header><div><small>{event.time} · {event.symbol} · 事件 {event.index}</small><h3>{event.title}</h3></div><button type="button" aria-label="关闭事件详情" onClick={onClose}>×</button></header><dl><div><dt>价格变化</dt><dd>{event.priceMove}</dd></div><div><dt>原因</dt><dd>{event.cause}</dd></div><div><dt>证据状态</dt><dd>{event.evidence}</dd></div><div><dt>对论点影响</dt><dd>{event.thesisImpact}</dd></div></dl><footer><button type="button" onClick={onFollowUp}>继续追问</button><button type="button" onClick={onResearch}>完整分析</button></footer></aside>;
}
