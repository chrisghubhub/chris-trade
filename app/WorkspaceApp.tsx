"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BottomTradingDrawer } from "./components/BottomTradingDrawer";
import { ChatDock, type SecretaryLaunchOptions } from "./components/ChatDock";
import { ComparisonView } from "./components/ComparisonView";
import { DemoDataBadge } from "./components/DemoDataBadge";
import { EventPopover } from "./components/EventPopover";
import { EarningsView } from "./components/EarningsView";
import { InsightView } from "./components/InsightView";
import { OrderConfirmationModal } from "./components/OrderConfirmationModal";
import { ProjectDrawer } from "./components/ProjectDrawer";
import { ResearchDrawer } from "./components/ResearchDrawer";
import { SecretaryModal } from "./components/SecretaryModal";
import { SinceLastVisitView } from "./components/SinceLastVisitView";
import { WatchlistDiffPreview } from "./components/WatchlistDiffPreview";
import { directCommand, executeCommand } from "./lib/action-executor";
import { createInitialState, stockBySymbol, stocks } from "./lib/demo-data";
import { routeCommand } from "./lib/intent-router";
import { loadProjectState, markProjectDeparture, saveProjectState } from "./lib/project-store";
import type { ActionReceipt, ActionSpec, AppState, Intent, Stock } from "./lib/types";

const SECRETARY_COACHMARK_KEY = "chris-trade:secretary-coachmark:v1";

const tape = [["标普500","6,842.31","+0.68%"],["纳斯达克","24,118.42","+1.02%"],["道琼斯","49,244.18","+0.21%"],["恒生科技","6,214.09","-0.44%"],["美元指数","97.84","-0.18%"],["黄金","3,392.60","+0.31%"]];
const times = ["分时","5日","1月","3月","1年","5年"];
const rightTabs = ["盘口","逐笔","资金","资讯","证据"];
const bottomTabs = ["持仓","委托","成交","账户"];

function candlesFor(symbol: string, timeframe: string, revision: number) {
  const seed = stocks.findIndex((stock) => stock.symbol === symbol) * 7 + times.indexOf(timeframe) * 13 + revision;
  const length = timeframe === "分时" ? 42 : timeframe === "5日" ? 48 : timeframe === "1月" ? 58 : timeframe === "3月" ? 64 : 70;
  return Array.from({ length }, (_, i) => {
    const wave = Math.sin(i * (.37 + (seed % 5) * .018) + seed) * (11 + seed % 7) + Math.cos(i * .16) * 8;
    const drift = i * (.42 + (seed % 4) * .12); const open = 82 + drift + wave + Math.sin(i * 1.7) * 3;
    const close = open + Math.sin(i * 1.23 + seed) * 6; return { open, close, high: Math.max(open, close) + 3 + i % 4, low: Math.min(open, close) - 3 - i % 3, volume: 22 + (i * 17 + seed * 9) % 66 };
  });
}

export default function WorkspaceApp() {
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [receipts, setReceipts] = useState<ActionReceipt[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [orderQty, setOrderQty] = useState(100);
  const [orderSide, setOrderSide] = useState<"买入"|"卖出">("买入");
  const [feature, setFeature] = useState<string | null>(null);
  const [tradeDrawerExpanded, setTradeDrawerExpanded] = useState(false);
  const [tradeDrawerExpandedHeight, setTradeDrawerExpandedHeight] = useState(292);
  const [viewportHeight, setViewportHeight] = useState(900);
  const [viewportWidth, setViewportWidth] = useState(1440);
  const [chatLayout, setChatLayout] = useState({ composerHeight: 76, resultHeight: 0 });
  const [mobilePanel, setMobilePanel] = useState<"left" | "right" | null>(null);
  const [showSecretaryCoachmark, setShowSecretaryCoachmark] = useState(false);
  const [secretaryLaunch, setSecretaryLaunch] = useState<SecretaryLaunchOptions>({ strategy: "stop-loss", runDemo: false });
  const focusReturnRef = useRef<HTMLElement | null>(null);
  const overlayWasOpenRef = useRef(false);
  const overlayHistoryRef = useRef<string[]>([]);
  const suppressPopRef = useRef(false);
  const closingFromPopRef = useRef(false);
  const setOverlay = useCallback((patch: Partial<AppState["workspace"]>) => { setState((current) => ({ ...current, workspace: { ...current.workspace, ...patch } })); }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { setState(loadProjectState(createInitialState())); setHydrated(true); }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      if (!window.localStorage.getItem(SECRETARY_COACHMARK_KEY) && !state.workspace.secretaryModalOpen) setShowSecretaryCoachmark(true);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [hydrated, state.workspace.secretaryModalOpen]);
  useEffect(() => { if (hydrated) saveProjectState(state); }, [state, hydrated]);
  useEffect(() => {
    const onLeave = () => saveProjectState(markProjectDeparture(state));
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [state]);
  useEffect(() => {
    const onResize = () => { setViewportHeight(window.innerHeight); setViewportWidth(window.innerWidth); }; onResize(); window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const closeTopOverlay = useCallback(() => {
    if (state.workspace.orderModalOpen) { setOverlay({ orderModalOpen: false }); return true; }
    if (state.workspace.secretaryModalOpen) { setOverlay({ secretaryModalOpen: false }); return true; }
    if (feature) { setFeature(null); return true; }
    if (state.workspace.researchDrawerOpen) { setOverlay({ researchDrawerOpen: false }); return true; }
    if (state.workspace.projectDrawerOpen) { setOverlay({ projectDrawerOpen: false }); return true; }
    if (state.workspace.eventPopover) { setOverlay({ eventPopover: null }); return true; }
    if (state.workspace.inlineResult) { setOverlay({ inlineResult: null }); return true; }
    if (mobilePanel) { setMobilePanel(null); return true; }
    if (tradeDrawerExpanded) { setTradeDrawerExpanded(false); return true; }
    return false;
  }, [feature, mobilePanel, setOverlay, state.workspace.eventPopover, state.workspace.inlineResult, state.workspace.orderModalOpen, state.workspace.projectDrawerOpen, state.workspace.researchDrawerOpen, state.workspace.secretaryModalOpen, tradeDrawerExpanded]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && closeTopOverlay()) event.preventDefault(); };
    document.addEventListener("keydown", onKey); return () => document.removeEventListener("keydown", onKey);
  }, [closeTopOverlay]);

  const ws = state.workspace;
  const project = state.projects.find((item) => item.id === state.currentProjectId)!;
  const selected = stockBySymbol[ws.selectedSymbol];

  function dispatch(command: ReturnType<typeof routeCommand>) {
    const result = executeCommand(state, command, receipts);
    if (result.state.workspace.secretaryModalOpen && !state.workspace.secretaryModalOpen) {
      window.localStorage.setItem(SECRETARY_COACHMARK_KEY, "seen");
      setShowSecretaryCoachmark(false);
    }
    setState(result.state);
    setReceipts((current) => [...current.map((receipt) => receipt.actionId === result.undoneActionId ? { ...receipt, status: "undone" as const } : receipt), ...result.receipts]);
  }
  function task(text: string) { dispatch(routeCommand(text, state)); }
  function action(raw: string, intent: Intent, spec: ActionSpec) { dispatch(directCommand(raw, intent, [spec])); }
  const dismissInline = useCallback(() => setOverlay({ inlineResult: null }), [setOverlay]);
  function undoAction(actionId: string) { dispatch(directCommand("定向撤销", "UNDO_ACTION", [{ type: "UNDO_ACTION_BY_ID", placement: "INLINE_CHAT_CARD", payload: { actionId } }])); }
  const headerHeight = viewportHeight <= 430 ? 62 : 79;
  const minimumWorkspace = viewportHeight <= 430 ? 150 : viewportHeight <= 760 ? 210 : 300;
  const orderActionHeight = viewportHeight <= 760 ? 104 : 94;
  const chatBottomGap = 12;
  const chatOccupiedHeight = chatLayout.composerHeight + chatLayout.resultHeight + (chatLayout.resultHeight ? 8 : 0);
  const desktopChartChrome = (viewportHeight <= 760 ? 58 + 38 : 72 + 45) + 261 + 34;
  const desktopDrawerLimit = viewportHeight - headerHeight - desktopChartChrome - chatOccupiedHeight - chatBottomGap - 8;
  const mobileDrawerLimit = viewportHeight - headerHeight - minimumWorkspace - chatLayout.composerHeight - chatLayout.resultHeight - orderActionHeight;
  const maxDrawerHeight = Math.min(420, Math.max(viewportWidth > 900 ? 72 : 150, viewportWidth > 900 ? desktopDrawerLimit : mobileDrawerLimit));
  const tradeDrawerHeight = tradeDrawerExpanded ? Math.min(tradeDrawerExpandedHeight, maxDrawerHeight) : 42;
  const layoutStyle = { "--trade-drawer-height": `${tradeDrawerHeight}px`, "--chat-composer-height": `${chatLayout.composerHeight}px`, "--chat-result-height": `${chatLayout.resultHeight}px`, "--chat-bottom-gap": `${chatBottomGap}px`, "--chat-offset": `${tradeDrawerHeight + chatBottomGap}px`, "--canvas-chat-safe-area": `${chatOccupiedHeight + chatBottomGap + 8}px`, "--right-action-height": `${orderActionHeight}px`, "--drawer-max-height": `${maxDrawerHeight}px` } as CSSProperties;
  const overlayOpen = Boolean(feature || ws.orderModalOpen || ws.projectDrawerOpen || ws.researchDrawerOpen || ws.secretaryModalOpen || ws.eventPopover);
  const overlaySignature = [
    tradeDrawerExpanded ? "trading" : null,
    ws.inlineResult ? "chat-result" : null,
    mobilePanel ? `mobile-${mobilePanel}` : null,
    ws.eventPopover ? "event" : null,
    ws.projectDrawerOpen ? "project" : null,
    ws.researchDrawerOpen ? "research" : null,
    feature ? "feature" : null,
    ws.secretaryModalOpen ? "secretary" : null,
    ws.orderModalOpen ? "order" : null,
  ].filter((value): value is string => Boolean(value)).join("|");
  useEffect(() => {
    const overlayStack = overlaySignature ? overlaySignature.split("|") : [];
    const previous = overlayHistoryRef.current;
    if (closingFromPopRef.current) { closingFromPopRef.current = false; overlayHistoryRef.current = overlayStack; return; }
    const openedOnTop = overlayStack.length > previous.length && previous.every((value, index) => overlayStack[index] === value);
    const closedFromTop = overlayStack.length < previous.length && overlayStack.every((value, index) => previous[index] === value);
    if (openedOnTop) window.history.pushState({ ...window.history.state, chrisTradeOverlay: overlayStack.at(-1) }, "");
    else if (closedFromTop && window.history.state?.chrisTradeOverlay) { suppressPopRef.current = true; window.history.back(); }
    else if (overlaySignature !== previous.join("|")) window.history.replaceState({ ...window.history.state, chrisTradeOverlay: overlayStack.at(-1) ?? null }, "");
    overlayHistoryRef.current = overlayStack;
  }, [overlaySignature]);
  useEffect(() => {
    const onPopState = () => {
      if (suppressPopRef.current) { suppressPopRef.current = false; return; }
      if (overlayHistoryRef.current.length) { closingFromPopRef.current = true; closeTopOverlay(); }
    };
    window.addEventListener("popstate", onPopState); return () => window.removeEventListener("popstate", onPopState);
  }, [closeTopOverlay]);
  useEffect(() => {
    if (overlayOpen && !overlayWasOpenRef.current) { focusReturnRef.current = document.activeElement as HTMLElement; window.setTimeout(() => document.querySelector<HTMLElement>("[data-overlay='order'] [aria-label*='关闭'], [role='dialog'] [aria-label*='关闭'], .project-drawer [aria-label*='关闭'], .research-drawer button, .event-popover [aria-label*='关闭']")?.focus(), 0); }
    if (!overlayOpen && overlayWasOpenRef.current) focusReturnRef.current?.focus();
    overlayWasOpenRef.current = overlayOpen;
  }, [overlayOpen]);
  const contextCapsules = [
    { id: "project", label: `Project · ${project.name}` },
    { id: "symbols", label: ws.context.selectedSymbols.length > 1 ? `${ws.context.selectedSymbols.length} 家公司` : (ws.context.selectedSymbols[0] ?? selected.symbol), removable: ws.context.selectedSymbols.length > 0 },
    { id: "timeframe", label: ws.timeframe },
    ...(ws.context.currentGeneratedViewId ? [{ id: "view", label: "当前生成页面", removable: true }] : []),
  ];

  const availablePower = 82640;
  function setPercent(percent: number) { setOrderQty(Math.max(1, Math.floor((availablePower * percent / 100) / selected.price))); }
  function prepareManualOrder(side = orderSide) { setOrderSide(side); action("手动准备模拟订单", "TRADE_PREPARE", { type: "PREPARE_ORDER_DRAFT", placement: "CONFIRMATION_MODAL", payload: { symbol: selected.symbol, side, quantity: orderQty, source: "manual" } }); }
  function dismissSecretaryCoachmark() { window.localStorage.setItem(SECRETARY_COACHMARK_KEY, "dismissed"); setShowSecretaryCoachmark(false); }
  function openSecretary(options: SecretaryLaunchOptions = {}) {
    window.localStorage.setItem(SECRETARY_COACHMARK_KEY, "seen");
    setShowSecretaryCoachmark(false);
    setSecretaryLaunch({ strategy: options.strategy ?? "stop-loss", runDemo: options.runDemo ?? false, prompt: options.prompt });
    action(options.prompt ?? "打开投资秘书", "CREATE_AGENT_CONCEPT", { type: "OPEN_SECRETARY", placement: "CONFIRMATION_MODAL", payload: options.prompt ? { prompt: options.prompt } : {} });
  }

  return <main className="trading-app semantic-workspace" style={layoutStyle}>
    <DemoDataBadge />
    {feature && <FeatureInfoModal name={feature} onClose={() => setFeature(null)} />}
    {ws.secretaryModalOpen && <SecretaryModal prompt={ws.secretaryPrompt} initialStrategy={secretaryLaunch.strategy} initialRunDemo={secretaryLaunch.runDemo} onClose={() => setOverlay({ secretaryModalOpen: false })} onRecord={(summary) => action("记录投资秘书状态", "PROJECT_ACTION", { type: "SAVE_TO_PROJECT", placement: "PROJECT_PANEL", payload: { memory: summary } })} />}
    {ws.orderDraft && ws.orderModalOpen && <OrderConfirmationModal draft={ws.orderDraft} onCancel={() => action("取消订单草稿","TRADE_PREPARE",{type:"CANCEL_ORDER_DRAFT",placement:"INLINE_CHAT_CARD"})} onConfirm={() => action("独立确认模拟订单","TRADE_PREPARE",{type:"CONFIRM_ORDER_DRAFT",placement:"INLINE_CHAT_CARD"})} />}
    {ws.projectDrawerOpen && <ProjectDrawer projects={state.projects} currentId={state.currentProjectId} onClose={() => setOverlay({projectDrawerOpen:false})} onSwitch={(id) => action("切换 Project","PROJECT_ACTION",{type:"OPEN_PROJECT",placement:"PROJECT_PANEL",payload:{projectId:id}})} />}
    {ws.researchDrawerOpen && <ResearchDrawer stock={selected} tab={ws.researchTab} onClose={() => setOverlay({researchDrawerOpen:false})} onTab={(tab) => setOverlay({researchTab:tab})} />}

    <section className="market-tape" aria-label="全球市场概览"><span className="live-dot"/><strong>全球市场</strong>{tape.map(([name,value,change]) => <div className="tape-item" key={name}><span>{name}</span><b>{value}</b><em className={change.startsWith("+")?"up":"down"}>{change}</em></div>)}<span className="market-time">DEMO · 延迟模拟</span></section>
    <header className="topbar"><div className="brand"><span className="brand-mark" aria-hidden="true"><span>C</span></span><div><b>Chris Trade</b><small>AI NATIVE TRADING</small></div></div><nav aria-label="主导航">{["市场","指数","自选","资讯","交易","工作区"].map((item)=><button type="button" className={item==="工作区"?"active":""} key={item} onClick={()=>setFeature(item)}>{item}</button>)}</nav><div className="mobile-top-actions"><button type="button" onClick={()=>setMobilePanel("left")} aria-label="打开自选与 Project">☰ 自选</button><button type="button" onClick={()=>setMobilePanel("right")} aria-label="打开信息与交易">交易 ▤</button></div><button type="button" className="workspace-name project-trigger" onClick={()=>setOverlay({projectDrawerOpen:true})}><span>项目</span><b>{project.name}</b><i>新增 {project.sinceLastCount}</i></button><div className="top-actions"><button type="button" aria-label="通知" onClick={()=>setFeature("通知")}>●<span className="notif">3</span></button><button type="button" aria-label="布局" onClick={()=>setFeature("布局")}>▦</button><button type="button" className="avatar" aria-label="账户" onClick={()=>setFeature("账户")}>CH</button></div></header>

    <section className="workspace">
      {mobilePanel && <button type="button" className="mobile-panel-scrim" aria-label="关闭移动面板" onClick={()=>setMobilePanel(null)} />}
      <aside className={`left-panel panel ${mobilePanel==="left"?"mobile-open":""}`}><button type="button" className="mobile-panel-close" aria-label="关闭自选与 Project" onClick={()=>setMobilePanel(null)}>×</button><button type="button" className="panel-heading project-heading" onClick={()=>setOverlay({projectDrawerOpen:true})}><div><small>PROJECT · {project.id}</small><h2>{project.name}</h2></div><span>›</span></button><div className="project-meta"><span>{project.watchlist.length} 个标的</span><span className="sync">AI 持续整理</span></div><div className="watch-head"><span>标的</span><span>最新价 / 涨跌</span></div><div className="watch-list">{project.watchlist.map((symbol)=>{const stock=stockBySymbol[symbol];return <button type="button" key={symbol} className={`watch-row ${selected.symbol===symbol?"selected":""}`} onClick={()=>{action(`打开 ${symbol}`,"SEARCH_ENTITY",{type:"OPEN_SECURITY",placement:"CENTER_CANVAS",payload:{symbol}});setMobilePanel(null);}}><span className={`logo logo-${symbol.toLowerCase()}`}>{symbol[0]}</span><span className="stock-name"><b>{symbol}</b><small>{stock.name} · {stock.sector}</small></span><span className="stock-price"><b>{stock.price.toFixed(2)}</b><small className={stock.change>=0?"up":"down"}>{stock.change>=0?"+":""}{stock.change.toFixed(2)}%</small></span></button>})}</div><div className="left-insight"><span className="spark">✦</span><div><b>上下文触发点</b><p>VRT 量价共振进入自选前列。</p></div><button type="button" onClick={()=>task("解释 VRT 今日变化")}>解释</button></div>{ws.watchlistPreview&&<WatchlistDiffPreview preview={ws.watchlistPreview} onCancel={()=>action("取消自选预览","MODIFY_WORKSPACE",{type:"CLEAR_PREVIEW",placement:"LEFT_PANEL_PREVIEW"})} onApply={()=>action("应用美国 AI 基础设施自选","MODIFY_WORKSPACE",{type:"REPLACE_WATCHLIST",placement:"LEFT_PANEL_PREVIEW",payload:{preview:false,title:ws.watchlistPreview!.title,symbols:ws.watchlistPreview!.nextSymbols}})} />}</aside>

      <section className={`center-stage canvas-${ws.canvasMode}`}>
        {ws.canvasMode==="comparison" ? <ComparisonView symbols={ws.comparisonSymbols} timeframe={ws.timeframe} series={ws.generatedView?.quarterlySeries} pinned={Boolean(ws.context.currentGeneratedViewId && ws.context.pinnedGeneratedViewIds.includes(ws.context.currentGeneratedViewId))} onSave={()=>action("保存当前比较页","PROJECT_ACTION",{type:"SAVE_VIEW_TO_PROJECT",placement:"PROJECT_PANEL"})} onPin={()=>action("固定当前比较页","MODIFY_WORKSPACE",{type:"PIN_GENERATED_VIEW",placement:"CENTER_CANVAS"})} onAsk={()=>action("追问此视图","REFERENCE_CONTEXT",{type:"REFERENCE_GENERATED_VIEW",placement:"INLINE_CHAT_CARD"})} onBack={()=>action("返回行情","NAVIGATE_VIEW",{type:"RETURN_CHART",placement:"CENTER_CANVAS"})}/>
        : ws.canvasMode==="earnings" ? <EarningsView stock={selected} pinned={Boolean(ws.context.currentGeneratedViewId && ws.context.pinnedGeneratedViewIds.includes(ws.context.currentGeneratedViewId))} onSave={()=>action("保存当前财报页","PROJECT_ACTION",{type:"SAVE_VIEW_TO_PROJECT",placement:"PROJECT_PANEL"})} onPin={()=>action("固定当前财报页","MODIFY_WORKSPACE",{type:"PIN_GENERATED_VIEW",placement:"CENTER_CANVAS"})} onAsk={()=>action("追问此视图","REFERENCE_CONTEXT",{type:"REFERENCE_GENERATED_VIEW",placement:"INLINE_CHAT_CARD"})} onBack={()=>action("返回行情","NAVIGATE_VIEW",{type:"RETURN_CHART",placement:"CENTER_CANVAS"})}/>
        : ws.canvasMode==="since-last" ? <SinceLastVisitView project={project} onBack={()=>action("返回行情","NAVIGATE_VIEW",{type:"RETURN_CHART",placement:"CENTER_CANVAS"})}/>
        : ws.canvasMode==="insight" ? <InsightView kind={ws.insightKind} stock={selected} onBack={()=>action("返回行情","NAVIGATE_VIEW",{type:"RETURN_CHART",placement:"CENTER_CANVAS"})} onResearch={()=>task("打开完整分析")}/>
        : <ChartWorkspace stock={selected} timeframe={ws.timeframe} revision={ws.chartRevision} onTime={(timeframe)=>action(`切换到 ${timeframe}`,"NAVIGATE_VIEW",{type:"SET_TIME_RANGE",placement:"CENTER_CANVAS",payload:{timeframe}})} onTask={task} onFeature={setFeature} />}
        {ws.eventPopover && <EventPopover event={ws.eventPopover} onClose={()=>setOverlay({eventPopover:null})} onFollowUp={()=>task(`${ws.eventPopover!.symbol} 这个事件对基本面有什么影响？`)} onResearch={()=>task("打开完整分析")}/>}
      </section>

      <aside className={`right-panel panel ${mobilePanel==="right"?"mobile-open":""}`}><button type="button" className="mobile-panel-close" aria-label="关闭信息与交易" onClick={()=>setMobilePanel(null)}>×</button><div className="right-tabs">{rightTabs.map((tab)=><button type="button" key={tab} className={ws.rightPanel===tab?"active":""} onClick={()=>action(`右侧切到${tab}`,"NAVIGATE_VIEW",{type:"SET_RIGHT_PANEL",placement:"RIGHT_PANEL",payload:{panel:tab}})}>{tab}</button>)}</div><div className="right-scroll-region"><div className="right-content">{ws.rightPanel==="盘口"?<OrderBook price={selected.price}/>:ws.rightPanel==="逐笔"?<Trades price={selected.price}/>:ws.rightPanel==="资金"?<FlowPanel/>:ws.rightPanel==="资讯"?<NewsPanel symbol={selected.symbol} onOpen={()=>setFeature("资讯详情")}/>:<EvidencePanel onOpen={()=>task("打开完整分析")}/>}</div><div className="order-ticket"><div className="order-tabs"><button type="button" className={orderSide==="买入"?"buy active":""} onClick={()=>setOrderSide("买入")}>买入</button><button type="button" className={orderSide==="卖出"?"sell active":""} onClick={()=>setOrderSide("卖出")}>卖出</button></div><label><span>委托类型</span><button type="button" className="selectlike" onClick={()=>setFeature("订单类型")}>市价单⌄</button></label><label><span>数量</span><div className="stepper"><button type="button" onClick={()=>setOrderQty(Math.max(1,orderQty-10))}>−</button><input aria-label="订单数量" value={orderQty} onChange={(event)=>setOrderQty(Number(event.target.value)||1)}/><button type="button" onClick={()=>setOrderQty(orderQty+10)}>＋</button></div></label><div className="quick-qty">{[25,50,75,100].map((percent)=><button type="button" key={percent} onClick={()=>setPercent(percent)}>{percent}%</button>)}</div><div className="order-summary"><span>预计金额</span><b>${(selected.price*orderQty).toLocaleString(undefined,{maximumFractionDigits:0})}</b><small>可用购买力 ${availablePower.toLocaleString()}</small></div></div></div><div className="order-action-zone" data-testid="order-action-zone"><button type="button" data-testid="order-buy" className="order-submit buy" onClick={()=>prepareManualOrder("买入")}>准备买入草稿（模拟）</button><button type="button" data-testid="order-sell" className="order-submit sell" onClick={()=>prepareManualOrder("卖出")}>准备卖出草稿（模拟）</button></div></aside>
    </section>

    <BottomTradingDrawer expanded={tradeDrawerExpanded} height={tradeDrawerHeight} maxHeight={maxDrawerHeight} activeTab={ws.bottomTab} tabs={bottomTabs} onToggle={()=>setTradeDrawerExpanded((value)=>!value)} onHeight={setTradeDrawerExpandedHeight} onTab={(tab)=>{ action(`打开${tab}`,"NAVIGATE_VIEW",{type:"SET_BOTTOM_TAB",placement:"CENTER_CANVAS",payload:{tab}}); setTradeDrawerExpanded(true); }}><div className="table-wrap">{ws.bottomTab==="持仓"?<Positions/>:ws.bottomTab==="账户"?<Account/>:<Orders type={ws.bottomTab}/>}</div></BottomTradingDrawer>

    <ChatDock context={contextCapsules} result={ws.inlineResult} receipts={receipts} onSubmit={task} onUndo={undoAction} onDismiss={dismissInline} onOpenResearch={()=>task("打开完整分析")} onClearContext={(item)=>action(`移除 ${item} 上下文`,"REFERENCE_CONTEXT",{type:"CLEAR_CONTEXT_ITEM",placement:"INLINE_CHAT_CARD",payload:{item}})} onOpenSecretary={openSecretary} showSecretaryCoachmark={showSecretaryCoachmark} onDismissSecretaryCoachmark={dismissSecretaryCoachmark} onLayoutChange={setChatLayout}/>
  </main>;
}

function ChartWorkspace({stock,timeframe,revision,onTime,onTask,onFeature}:{stock:Stock;timeframe:string;revision:number;onTime:(time:string)=>void;onTask:(text:string)=>void;onFeature:(name:string)=>void}){
  useEffect(() => {
    const labels = ["前复权", "蜡烛图", "指标 2", "图表设置"];
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>(".chart-tools button"));
    const handlers = buttons.map((button, index) => { const handler = () => onFeature(labels[index] ?? "图表工具"); button.addEventListener("click", handler); return handler; });
    return () => buttons.forEach((button, index) => button.removeEventListener("click", handlers[index]));
  }, [onFeature]);
  const candles=useMemo(()=>candlesFor(stock.symbol,timeframe,revision),[stock.symbol,timeframe,revision]); const min=Math.min(...candles.map(c=>c.low));const max=Math.max(...candles.map(c=>c.high));const range=max-min;const mapY=(value:number)=>8+((max-value)/range)*80;const eventLeft1=35+(times.indexOf(timeframe)*5)%23;const eventLeft2=68-(times.indexOf(timeframe)*3)%17;
  return <><div className="security-header panel"><div className="security-title"><span className={`logo logo-${stock.symbol.toLowerCase()}`}>{stock.symbol[0]}</span><div><h1>{stock.name}<small>{stock.symbol} · {stock.exchange} · {stock.currency}</small></h1><p>{stock.sector} · {stock.market} · 模拟行情</p></div></div><div className="quote"><strong>{stock.price.toFixed(2)}</strong><span className={stock.change>=0?"up":"down"}>{stock.change>=0?"+":""}{stock.change.toFixed(2)}%</span><small>DEMO 快照</small></div><button type="button" className="focus-btn" onClick={()=>onTask(`${stock.symbol} 当前最值得聚焦什么？`)}>✦ AI 聚焦</button></div><div className="metrics panel">{[["今开",(stock.price-1.82).toFixed(2)],["最高",(stock.price+4.31).toFixed(2)],["最低",(stock.price-3.76).toFixed(2)],["昨收",(stock.price/(1+stock.change/100)).toFixed(2)],["成交量",stock.volume],["市值",stock.marketCap],["远期 P/E",`${stock.pe}x`],["EPS 修正",`+${stock.epsRevision}%`]].map(([key,value])=><div key={key}><span>{key}</span><b>{value}</b></div>)}</div><div className="chart-panel panel"><div className="chart-toolbar"><div>{times.map((time)=><button type="button" className={timeframe===time?"active":""} key={time} onClick={()=>onTime(time)}>{time}</button>)}</div><div className="chart-tools"><button type="button">前复权</button><button type="button">蜡烛图</button><button type="button">指标 2</button><button type="button">⚙</button></div></div><div className="chart-legend"><span>价格与成交量</span><span>事件标记 2</span><span>区间模拟变化 <i className="up">+18.4%</i></span><b>{stock.currency}</b></div><div className="price-chart" aria-label={`${stock.symbol} ${timeframe} K线图`}><div className="grid-lines"><i/><i/><i/><i/></div><div className="price-axis"><span>{(max+3).toFixed(0)}</span><span>{(max-range*.3).toFixed(0)}</span><span>{(max-range*.65).toFixed(0)}</span><span>{(min-2).toFixed(0)}</span></div><div className="candles">{candles.map((c,i)=>{const yh=mapY(c.high),yl=mapY(c.low),yo=mapY(c.open),yc=mapY(c.close),rise=c.close>=c.open;return <span className={`candle ${rise?"rise":"fall"}`} style={{left:`${i*(100/candles.length)+.3}%`}} key={`${timeframe}-${i}`}><i style={{top:`${yh}%`,height:`${Math.max(1,yl-yh)}%`}}/><b style={{top:`${Math.min(yo,yc)}%`,height:`${Math.max(2,Math.abs(yc-yo))}%`}}/></span>})}</div><button type="button" className="event-marker" style={{left:`${eventLeft1}%`,top:"31%"}} onClick={()=>onTask("解释第一个关键事件")}>1</button><button type="button" className="event-marker" style={{left:`${eventLeft2}%`,top:"15%"}} onClick={()=>onTask("解释第二个关键事件")}>2</button><div className="current-line"><span>{stock.price.toFixed(2)}</span></div></div><div className="indicator-row volume-row"><span>VOL {stock.volume}</span>{candles.map((c,i)=><i className={c.close>=c.open?"rise":"fall"} style={{height:`${c.volume}%`}} key={`v-${timeframe}-${i}`}/>)}</div><div className="indicator-row macd-row"><span>MACD 12,26,9</span>{candles.slice(8).map((_,i)=><i className={i%7<5?"rise":"fall"} style={{height:`${12+(i*13+revision)%28}%`}} key={`m-${timeframe}-${i}`}/>)}</div><div className="rsi-row"><span>RSI 14 <b>61.8</b></span><span className="rsi-state">偏强 · 未过热</span></div></div><button type="button" className="ai-change-strip" onClick={()=>onTask("我离开后发生了什么？")}><span className="spark">✦</span><b>3 个关键变化</b><span>交付节奏更新</span><span>CapEx 上修</span><span>供应链待验证</span><em>进入变化任务 →</em></button></>;
}

function OrderBook({price}:{price:number}){const sells=[5,4,3,2,1].map(n=>[price+n*.12,320+n*91]);const buys=[1,2,3,4,5].map(n=>[price-n*.11,280+n*84]);return <div className="order-book"><div className="book-head"><span>档位</span><span>价格</span><span>数量</span></div>{sells.reverse().map(([p,q],i)=><div className="book-row sell" key={`s${i}`}><span>卖{5-i}</span><b>{p.toFixed(2)}</b><em style={{width:`${25+i*11}%`}}/><span>{q}</span></div>)}<div className="book-mid"><b>{price.toFixed(2)}</b><span>+2.84%</span><small>模拟中间价</small></div>{buys.map(([p,q],i)=><div className="book-row buy" key={`b${i}`}><span>买{i+1}</span><b>{p.toFixed(2)}</b><em style={{width:`${63-i*8}%`}}/><span>{q}</span></div>)}</div>}
function Trades({price}:{price:number}){return <div className="trade-list"><div className="book-head"><span>时间</span><span>价格</span><span>数量</span></div>{Array.from({length:12},(_,i)=><div key={i}><span>11:37:{String(24-i).padStart(2,"0")}</span><b className={i%3?"up":"down"}>{(price+Math.sin(i)*.19).toFixed(2)}</b><span>{(i*73+40)%620}</span></div>)}</div>}
function FlowPanel(){return <div className="flow-panel"><h3>模拟资金结构</h3><strong>+$84.2M</strong><p>过去 30 分钟净流入扩大</p><div className="flow-bars">{[48,63,39,72,86,78,92].map(v=><i style={{height:`${v}%`}} key={v}/>)}</div><dl><div><dt>超大单</dt><dd className="up">+$42.7M</dd></div><div><dt>大单</dt><dd className="up">+$41.5M</dd></div><div><dt>散户</dt><dd className="down">-$18.3M</dd></div></dl></div>}
function NewsPanel({symbol,onOpen}:{symbol:string;onOpen:()=>void}){return <div className="news-list">{[["11:24 · 公司",`${symbol} 合作伙伴更新平台交付节奏`],["10:58 · 产业","云厂商上修 AI 基础设施 CapEx"],["09:42 · 供应链","先进封装交期边际改善"]].map(([time,title])=><button type="button" className="news-item" key={title} onClick={onOpen}><small>{time} · 示例来源</small><b>{title}</b><span>打开示例详情 →</span></button>)}</div>}
function EvidencePanel({onOpen}:{onOpen:()=>void}){return <div className="ai-panel"><div className="ai-label">CONTEXT & EVIDENCE</div><h3>当前任务证据</h3><p>右侧不再提供第二个 AI 助手，只展示当前 Chat Task 使用的上下文与证据状态。</p><ol><li><b>行情</b><span>模拟快照</span></li><li><b>Project</b><span>已连接</span></li><li><b>来源</b><span>4 条示例</span></li></ol><button type="button" onClick={onOpen}>查看完整分析</button></div>}
function Positions(){const rows=[["NVDA","NVIDIA","240","162.84","182.42","+$4,699.20","+12.03%"],["TSM","台积电 ADR","160","239.15","264.18","+$4,004.80","+10.47%"],["AVGO","Broadcom","80","332.20","351.16","+$1,516.80","+5.71%"],["VRT","Vertiv","120","151.08","173.55","+$2,696.40","+14.87%"],["AMD","AMD","100","171.42","168.73","-$269.00","-1.57%"]];return <table><thead><tr>{["标的","数量","成本价","现价","持仓盈亏","收益率","仓位"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r[0]}><td><b>{r[0]}</b><small>{r[1]}</small></td><td>{r[2]}</td><td>{r[3]}</td><td>{r[4]}</td><td className={i===4?"down":"up"}>{r[5]}</td><td className={i===4?"down":"up"}>{r[6]}</td><td><div className="position-bar"><i style={{width:`${68-i*9}%`}}/></div></td></tr>)}</tbody></table>}
function Orders({type}:{type:string}){return <table><thead><tr>{["时间","标的","方向","数量","委托价","状态","来源"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody><tr><td>11:35:12</td><td><b>NVDA</b></td><td className="up">买入</td><td>100</td><td>市价</td><td><span className="status-pill">{type==="成交"?"已成交":"模拟排队"}</span></td><td>独立确认</td></tr></tbody></table>}
function Account(){return <div className="account-cards"><div><span>净资产</span><b>$248,630.42</b><small>较昨日 +$2,814.19</small></div><div><span>现金</span><b>$82,640.00</b><small>33.2% 现金仓位</small></div><div><span>风险敞口</span><b>中等</b><small>科技板块 72.4%</small></div><div><span>模拟账户</span><b>DEMO-0286</b><small>非真实交易</small></div></div>}
function FeatureInfoModal({name,onClose}:{name:string;onClose:()=>void}){const essential=["市场","指数","自选","资讯","交易"].includes(name);return <div className="modal-backdrop" onPointerDown={(event)=>{if(event.target===event.currentTarget)onClose();}}><section className="feature-modal" role="dialog" aria-modal="true"><div className="feature-modal-head"><div><span>{essential?"必备基础能力":"AI NATIVE 设计"}</span><h2>{name}</h2></div><button type="button" onClick={onClose}>×</button></div><div className="feature-basic"><small>功能意义</small><p>{essential?`${name}是专业交易工作区的必备功能；保留熟悉的鼠标路径。`:`${name}允许系统根据当前任务调整工作面，同时保留用户确认和撤销。`}</p></div><div className="feature-native"><small>AI Native 革新点</small><p>Chat 是统一语义控制层；按钮仍然可直接操作，二者进入同一 Action Executor 并产生可审计回执。</p></div><footer><p>Demo 阶段不连接真实数据或券商。</p><button type="button" onClick={onClose}>明白了</button></footer></section></div>}
