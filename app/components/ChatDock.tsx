"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { ActionReceipt, ChatMode, InlineResult, VoicePhase } from "../lib/types";

export type SecretaryLaunchOptions = {
  strategy?: "take-profit" | "stop-loss" | "fundamental" | "earnings" | "auto-sell";
  runDemo?: boolean;
  prompt?: string;
};

interface SpeechRecognitionLike {
  lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null; onend: (() => void) | null;
}

interface ChatDockProps {
  context: Array<{ id: string; label: string; removable?: boolean }>; result: InlineResult | null; receipts: ActionReceipt[];
  onSubmit: (text: string) => void; onUndo: (actionId: string) => void;
  onDismiss: () => void; onOpenResearch: () => void; onClearContext: (id: string) => void;
  onOpenSecretary: (options?: SecretaryLaunchOptions) => void;
  showSecretaryCoachmark: boolean;
  onDismissSecretaryCoachmark: () => void;
  onLayoutChange: (layout: { composerHeight: number; resultHeight: number }) => void;
}

const prompts: Array<{ label: string; prompt: string; secretary?: boolean }> = [
  { label: "✦ 让 AI 投资秘书监控 NVDA 基本面变化", prompt: "让 AI 投资秘书监控 NVDA 基本面变化", secretary: true },
  { label: "我离开后发生了什么？", prompt: "我离开后发生了什么？" },
  { label: "比较 NVDA 和 AVGO", prompt: "比较 NVDA 和 AVGO" },
  { label: "为什么最近一个月上涨？", prompt: "为什么最近一个月上涨？" },
  { label: "修改当前自选", prompt: "修改当前自选" },
];

export function ChatDock({ context, result, receipts, onSubmit, onUndo, onDismiss, onOpenResearch, onClearContext, onOpenSecretary, showSecretaryCoachmark, onDismissSecretaryCoachmark, onLayoutChange }: ChatDockProps) {
  const [mode, setMode] = useState<ChatMode>("focused"); const [input, setInput] = useState("");
  const [composerHeight, setComposerHeight] = useState(76);
  const [voicePhase, setVoicePhase] = useState<VoicePhase>("idle"); const [voiceError, setVoiceError] = useState("");
  const [showSteps, setShowSteps] = useState(false);
  const rootRef = useRef<HTMLElement>(null); const shellRef = useRef<HTMLDivElement>(null); const formRef = useRef<HTMLFormElement>(null); const resultRef = useRef<HTMLDivElement>(null); const inputRef = useRef<HTMLTextAreaElement>(null);
  const secretaryRef = useRef<HTMLButtonElement>(null); const coachmarkRef = useRef<HTMLElement>(null);
  const [coachmarkGeometry, setCoachmarkGeometry] = useState({ left: 8, width: 320, arrow: 264 });
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null); const timerRef = useRef<number | null>(null);
  const remainingRef = useRef(5000); const startedRef = useRef(0);
  const dismissCoachmark = useCallback(() => {
    onDismissSecretaryCoachmark();
    window.requestAnimationFrame(() => secretaryRef.current?.focus());
  }, [onDismissSecretaryCoachmark]);

  const clearDismissTimer = () => { if (timerRef.current) window.clearTimeout(timerRef.current); timerRef.current = null; };
  const scheduleDismiss = () => { clearDismissTimer(); if (!result || result.persistent || result.kind === "analysis") return; startedRef.current = Date.now(); timerRef.current = window.setTimeout(onDismiss, remainingRef.current); };
  useEffect(() => {
    remainingRef.current = 5000;
    const reset = window.setTimeout(() => setShowSteps(false), 0);
    clearDismissTimer();
    if (result && !result.persistent && result.kind !== "analysis") { startedRef.current = Date.now(); timerRef.current = window.setTimeout(onDismiss, remainingRef.current); }
    return () => { window.clearTimeout(reset); clearDismissTimer(); };
  }, [onDismiss, result]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); inputRef.current?.focus(); }
      if (event.key === "Escape" && showSecretaryCoachmark) { event.preventDefault(); event.stopImmediatePropagation(); dismissCoachmark(); }
      else if (event.key === "Escape" && mode === "expanded") { event.preventDefault(); event.stopImmediatePropagation(); setMode("focused"); }
    };
    const onPointer = (event: PointerEvent) => { if (result && !result.persistent && rootRef.current && !rootRef.current.contains(event.target as Node)) onDismiss(); };
    document.addEventListener("keydown", onKey); document.addEventListener("pointerdown", onPointer);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onPointer); };
  }, [dismissCoachmark, mode, result, onDismiss, showSecretaryCoachmark]);

  const measureCoachmark = useCallback(() => {
    const shell = shellRef.current?.getBoundingClientRect();
    const trigger = secretaryRef.current?.getBoundingClientRect();
    if (!shell || !trigger) return;
    const width = Math.min(340, Math.max(250, shell.width - 16));
    const triggerCenter = trigger.left + trigger.width / 2 - shell.left;
    const left = Math.min(shell.width - width - 8, Math.max(8, triggerCenter - width + 74));
    setCoachmarkGeometry({ left, width, arrow: Math.min(width - 18, Math.max(18, triggerCenter - left)) });
  }, []);

  useEffect(() => {
    if (!showSecretaryCoachmark) return;
    measureCoachmark();
    const observer = new ResizeObserver(measureCoachmark);
    if (shellRef.current) observer.observe(shellRef.current);
    if (secretaryRef.current) observer.observe(secretaryRef.current);
    window.addEventListener("resize", measureCoachmark);
    return () => { observer.disconnect(); window.removeEventListener("resize", measureCoachmark); };
  }, [measureCoachmark, showSecretaryCoachmark]);

  useEffect(() => {
    const measure = () => {
      const resultHeight = Math.ceil(resultRef.current?.getBoundingClientRect().height ?? 0);
      const coachmarkHeight = showSecretaryCoachmark ? Math.ceil((coachmarkRef.current?.getBoundingClientRect().height ?? 0) + 12) : 0;
      onLayoutChange({ composerHeight: Math.ceil(formRef.current?.getBoundingClientRect().height ?? composerHeight), resultHeight: Math.max(resultHeight, coachmarkHeight) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (formRef.current) observer.observe(formRef.current);
    if (resultRef.current) observer.observe(resultRef.current);
    if (coachmarkRef.current) observer.observe(coachmarkRef.current);
    return () => observer.disconnect();
  }, [composerHeight, onLayoutChange, result, showSteps, showSecretaryCoachmark]);

  const entities = useMemo(() => ["NVDA", "AMD", "AVGO", "英伟达", "台积电", "买入", "卖出", "100股"].filter((token) => input.toUpperCase().includes(token.toUpperCase())), [input]);
  const hasTradeTerms = entities.some((item) => ["买入", "卖出", "100股"].includes(item));
  const activeReceipt = result?.actionId ? receipts.find((receipt) => receipt.actionId === result.actionId) : undefined;

  function resizeInput() { const input = inputRef.current; if (!input) return; input.style.height = "24px"; const textHeight = Math.min(72, input.scrollHeight); input.style.height = `${textHeight}px`; setComposerHeight(76 + Math.max(0, textHeight - 24)); }
  function run(text: string) { const value = text.trim(); if (!value) return; setVoicePhase("executing"); onSubmit(value); setInput(""); setComposerHeight(76); requestAnimationFrame(resizeInput); window.setTimeout(() => setVoicePhase("idle"), 400); }
  function submit(event?: FormEvent) { event?.preventDefault(); run(input); }

  function openSecretaryFromCoachmark() {
    onDismissSecretaryCoachmark();
    secretaryRef.current?.focus();
    onOpenSecretary({ strategy: "fundamental", runDemo: true, prompt: "让 AI 投资秘书监控 NVDA 基本面变化" });
  }

  function startVoice() {
    if (voicePhase === "listening") { recognitionRef.current?.stop(); return; }
    setVoiceError(""); setVoicePhase("listening");
    const speechWindow = window as typeof window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) { setVoicePhase("error"); setVoiceError("此浏览器没有提供语音识别。你可以重试，或明确使用演示语音。"); return; }
    const recognition = new Recognition(); recognition.lang = "zh-CN"; recognition.interimResults = true; recognition.continuous = false;
    recognition.onresult = (event) => { const transcript = Array.from(event.results).map((item) => item[0]?.transcript ?? "").join("").trim(); if (!transcript) { setVoicePhase("error"); setVoiceError("没有识别到文本，请重试。"); return; } setInput(transcript); setVoicePhase("ready"); requestAnimationFrame(resizeInput); };
    recognition.onerror = (event) => { setVoicePhase("error"); setVoiceError(event.error === "not-allowed" ? "麦克风权限被拒绝。请允许权限后重试。" : `语音识别失败${event.error ? `：${event.error}` : ""}。`); };
    recognition.onend = () => setVoicePhase((phase) => phase === "listening" ? "error" : phase);
    recognitionRef.current = recognition; try { recognition.start(); } catch { setVoicePhase("error"); setVoiceError("无法启动麦克风，请重试。"); }
  }

  function useDemoVoice() { setInput("打开 AMD，切到三个月"); setVoicePhase("ready"); setVoiceError(""); requestAnimationFrame(resizeInput); }

  return <section ref={rootRef} className={`chat-dock chat-${mode} ${showSecretaryCoachmark ? "coachmark-visible" : ""}`} style={{ height: composerHeight }} aria-label="Chris Trade 语义控制层">
    <div ref={shellRef} className="chat-shell" style={{ height: composerHeight }}>
      {result && <div ref={resultRef} className={`chat-result-card result-${result.kind}`} onPointerEnter={() => { if (timerRef.current) { remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedRef.current)); clearDismissTimer(); } }} onPointerLeave={scheduleDismiss}><button type="button" className="result-close" aria-label="关闭结果" onClick={onDismiss}>×</button><div><small>{result.title}</small><b>{result.summary}</b>{showSteps && <ul>{(activeReceipt?.steps.map((step) => step.label) ?? result.details).map((detail) => <li key={detail}>{detail}</li>)}</ul>}</div><div className="result-actions">{activeReceipt?.undoable && activeReceipt.status === "completed" && <button type="button" onClick={() => onUndo(activeReceipt.actionId)}>Undo</button>}{(result.canInspectActions || result.details.length > 0) && <button type="button" onClick={() => setShowSteps((value) => !value)}>{showSteps ? "收起动作" : "查看动作"}</button>}{result.canOpenResearch && <button type="button" onClick={onOpenResearch}>完整研究</button>}</div></div>}
      {mode === "expanded" && <CommandHistory receipts={receipts} onUndo={onUndo} onClose={() => setMode("focused")} />}
      <div className="prompt-chips">{prompts.map((item) => <button type="button" key={item.prompt} className={item.secretary ? "secretary-prompt-chip" : ""} onClick={() => item.secretary ? onOpenSecretary({ strategy: "fundamental", runDemo: true, prompt: item.prompt }) : run(item.prompt)}>{item.secretary ? item.label : `执行：${item.label}`}</button>)}</div>
      {showSecretaryCoachmark && <aside ref={coachmarkRef} className="secretary-coachmark" role="dialog" aria-label="试试 AI 投资秘书" style={{ left: coachmarkGeometry.left, width: coachmarkGeometry.width, "--coach-arrow-x": `${coachmarkGeometry.arrow}px` } as CSSProperties}><button type="button" className="coachmark-close" aria-label="关闭投资秘书引导" onClick={dismissCoachmark}>×</button><small>AI-NATIVE STAR FEATURE</small><h3>试试 AI 投资秘书</h3><p>把持续监控、策略条件与人工确认转成一条可解释的决策路径。</p><div><button type="button" className="coachmark-primary" onClick={openSecretaryFromCoachmark}>打开投资秘书</button><button type="button" className="coachmark-later" onClick={dismissCoachmark}>稍后</button></div><span className="coachmark-arrow" aria-hidden="true" /></aside>}
      {voicePhase !== "idle" && voicePhase !== "executing" && <div className={`voice-strip voice-${voicePhase}`}><span>{voicePhase === "listening" ? "正在聆听…" : voicePhase === "ready" ? "转写完成，可编辑后执行" : voiceError || "识别失败，请重试。"}</span><div>{entities.map((entity) => <b key={entity}>{entity}</b>)}</div>{hasTradeTerms && <em>交易词只生成草稿，仍需独立确认</em>}<div className="voice-actions">{voicePhase === "error" && <button type="button" onClick={startVoice}>重试</button>}{voicePhase === "error" && <button type="button" onClick={useDemoVoice}>使用演示语音</button>}{voicePhase === "ready" && <button type="button" onClick={() => run(input)}>确认并执行</button>}</div></div>}
      <form ref={formRef} onSubmit={submit}><div className="composer-meta"><span className="chat-orb" /><div className="context-capsules" aria-label="当前工作区上下文">{context.map((item) => item.removable ? <button type="button" key={item.id} className="context-capsule removable" onClick={() => onClearContext(item.id)} aria-label={`移除上下文 ${item.label}`}>{item.label}<span>×</span></button> : <span key={item.id} className="context-capsule context-info">{item.label}</span>)}</div><button ref={secretaryRef} type="button" className={`secretary-entry ${showSecretaryCoachmark ? "discovery" : ""}`} aria-label="打开 AI 投资秘书" onClick={() => onOpenSecretary()}><span aria-hidden="true">✦</span><span className="secretary-label-full">AI 投资秘书</span><span className="secretary-label-mobile">AI秘书</span></button><button type="button" className="history-button" onClick={() => setMode(mode === "expanded" ? "focused" : "expanded")}>历史 {receipts.length ? Math.min(receipts.length, 9) : ""}</button></div><textarea ref={inputRef} rows={1} aria-label="向 Chris Trade 输入命令" value={input} onFocus={() => window.setTimeout(() => inputRef.current?.scrollIntoView({ block: "nearest" }), 180)} onChange={(event) => { setInput(event.target.value); resizeInput(); }} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); run(input); } }} placeholder="搜索股票、提问，或直接控制页面……" /><button type="button" className={`mic voice-${voicePhase}`} aria-label="语音输入" onClick={startVoice}>◉</button><button type="submit" className="send" aria-label="发送">↑</button></form>
    </div>
  </section>;
}

function CommandHistory({ receipts, onUndo, onClose }: { receipts: ActionReceipt[]; onUndo: (actionId: string) => void; onClose: () => void }) {
  return <section className="command-history"><header><div><small>COMMAND HISTORY</small><h3>最近动作 · 定向撤销</h3></div><button type="button" onClick={onClose}>收起 ↓</button></header><div>{receipts.slice(-9).reverse().map((receipt) => <article key={receipt.actionId}><span className={`receipt-status status-${receipt.status}`} /><div><b>{receipt.summary}</b><p>{receipt.intent} · {receipt.actions.join(" + ")} · {receipt.affectedArea}</p></div><em>{receipt.status === "undone" ? "已撤销" : receipt.status === "expired" ? "已过期" : receipt.status === "preview" ? "待应用" : receipt.status === "prepared" ? "待确认" : "已执行"}</em>{receipt.undoable && receipt.status === "completed" && <button type="button" onClick={() => onUndo(receipt.actionId)}>Undo</button>}</article>)}</div>{!receipts.length && <p className="empty-history">执行页面操作后，回执会出现在这里。</p>}</section>;
}
