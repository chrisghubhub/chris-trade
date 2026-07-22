"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function BottomTradingDrawer({ expanded, height, maxHeight, activeTab, tabs, onToggle, onHeight, onTab, children }: { expanded: boolean; height: number; maxHeight: number; activeTab: string; tabs: string[]; onToggle: () => void; onHeight: (height: number) => void; onTab: (tab: string) => void; children: ReactNode }) {
  const dragRef = useRef<{ y: number; height: number } | null>(null);
  const suppressClickRef = useRef(false);
  useEffect(() => {
    const move = (event: PointerEvent) => { if (!dragRef.current) return; if (Math.abs(event.clientY - dragRef.current.y) > 3) suppressClickRef.current = true; const minimum = Math.min(150, maxHeight); onHeight(Math.max(minimum, Math.min(maxHeight, dragRef.current.height + dragRef.current.y - event.clientY))); };
    const up = () => { dragRef.current = null; document.body.classList.remove("resizing-drawer"); };
    document.addEventListener("pointermove", move); document.addEventListener("pointerup", up);
    return () => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); };
  }, [maxHeight, onHeight]);
  return <section className={`trading-drawer panel ${expanded ? "drawer-expanded" : "drawer-collapsed"}`} style={{ height }}><div className="drawer-handle" role="button" tabIndex={0} aria-label={expanded ? "收起交易抽屉" : "展开交易抽屉"} onClick={() => { if (suppressClickRef.current) { suppressClickRef.current = false; return; } onToggle(); }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onToggle(); }} onPointerDown={(event) => { if (!expanded) return; suppressClickRef.current = false; dragRef.current = { y: event.clientY, height }; document.body.classList.add("resizing-drawer"); }}><i /></div><header><nav>{tabs.map((tab) => <button type="button" className={activeTab === tab ? "active" : ""} key={tab} onClick={() => activeTab === tab && expanded ? onToggle() : onTab(tab)}>{tab}{tab === "持仓" && <em>5</em>}</button>)}</nav><p><span>总资产</span><b>$248,630.42</b><span>当日盈亏</span><strong>+$2,814.19</strong><span>可用资金</span><b>$82,640</b></p><button type="button" className="drawer-toggle" onClick={onToggle}>{expanded ? "收起 ↓" : "展开 ↑"}</button></header>{expanded && <div className="drawer-content">{children}</div>}</section>;
}
