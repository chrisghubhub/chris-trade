"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { ActionReceipt, ChatMode, InlineResult, VoicePhase } from "../lib/types";

interface SpeechRecognitionLike {
  lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null; onend: (() => void) | null;
}

interface ChatDockProps {
  context: Array<{ id: string; label: string; removable?: boolean }>; result: InlineResult | null; receipts: ActionReceipt[];
  onSubmit: (text: string) => void; onUndo: (actionId: string) => void;
  onDismiss: () => void; onOpenResearch: () => void; onClearContext: (id: string) => void;
  onOpenSecretary: () => void;
  onLayoutChange: (layout: { composerHeight: number; resultHeight: number }) => void;
}

const prompts = ["我离开后发生了什么？", "比较 NVDA 和 AVGO", "为什么最近一个月上涨？", "修改当前自选"];

export function ChatDock({ context, result, receipts, onSubmit, onUndo, onDismiss, onOpenResearch, onClearContext, onOpenSecretary, onLayoutChange }: ChatDockProps) {
  const [mode, setMode] = useState<ChatMode>("focused"); const [input, setInput] = useState("");
  const [composerHeight, setComposerHeight] = useState(76);
  const [voicePhase, setVoicePhase] = useState<VoicePhase>("idle"); const [voiceError, setVoiceError] = useState("");
  const [showSteps, setShowSteps] = useState(false);
  const rootRef = useRef<HTMLElement>(null); const formRef = useRef<HTMLFormElement>(null); const resultRef = useRef<HTMLDivElement>(null); const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null); const timerRef = useRef<number | null>(null);
  const remainingRef = useRef(5000); const startedRef = useRef(0);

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
      if (event.key === "Escape" && mode === "expanded") { event.preventDefault(); event.stopImmediatePropagation(); setMode("focused"); }
    };
    const onPointer = (event: PointerEvent) => { if (result && !result.persistent && rootRef.current && !rootRef.current.contains(event.target as Node)) onDismiss(); };
    document.addEventListener("keydown", onKey); document.addEventListener("pointerdown", onPointer);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onPointer); };
  }, [mode, result, onDismiss]);

  useEffect(() => {
    const measure = () => onLayoutChange({ composerHeight: Math.ceil(formRef.current?.getBoundingClientRect().height ?? composerHeight), resultHeight: Math.ceil(resultRef.current?.getBoundingClientRect().height ?? 0) });
    measure();
    const observer = new ResizeObserver(measure);
    if (formRef.current) observer.observe(formRef.current);
    if (resultRef.current) observer.observe(resultRef.current);
    return () => observer.disconnect();
  }, [composerHeight, onLayoutChange, result, showSteps]);

  const entities = useMemo(() => ["NVDA", "AMD", "AVGO", "英伟达", "台积电", "买入", "卖出", "100股"].filter((token) => input.toUpperCase().includes(token.toUpperCase())), [input]);
  const hasTradeTerms = entities.some((item) => ["买入", "卖出", "100股"].includes(item));
  const activeReceipt = result?.actionId ? receipts.find((receipt) => receipt.actionId === result.actionId) : undefined;

  function resizeInput() { const input = inputRef.current; if (!input) return; input.style.height = "24px"; const textHeight = Math.min(72, input.scrollHeight); input.style.height = `${textHeight}px`; setComposerHeight(76 + Math.max(0, textHeight - 24)); }
  function run(text: string) { const value = text.trim(); if (!value) return; setVoicePhase("executing"); onSubmit(value); setInput(""); setComposerHeight(76); requestAnimationFrame(resizeInput); window.setTimeout(() => setVoicePhase("idle"), 400); }
  function submit(event?: FormEvent) { event?.preventDefault(); run(input); }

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

  return <section ref={rootRef} className={`chat-dock chat-${mode}`} style={{ height: composerHeight }} aria-label="Chris Trade 语义控制层">
    <div className="chat-shell" style={{ height: composerHeight }}>
      {result && <div ref={resultRef} className={`chat-result-card result-${result.kind}`} onPointerEnter={() => { if (timerRef.current) { remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedRef.current)); clearDismissTimer(); } }} onPointerLeave={scheduleDismiss}><button type="button" className="result-close" aria-label="关闭结果" onClick={onDismiss}>×</button><div><small>{result.title}</small><b>{result.summary}</b>{showSteps && <ul>{(activeReceipt?.steps.map((step) => step.label) ?? result.details).map((detail) => <li key={detail}>{detail}</li>)}</ul>}</div><div className="result-actions">{activeReceipt?.undoable && activeReceipt.status === "completed" && <button type="button" onClick={() => onUndo(activeReceipt.actionId)}>Undo</button>}{(result.canInspectActions || result.details.length > 0) && <button type="button" onClick={() => setShowSteps((value) => !value)}>{showSteps ? "收起动作" : "查看动作"}</button>}{result.canOpenResearch && <button type="button" onClick={onOpenResearch}>完整研究</button>}</div></div>}
      {mode === "expanded" && <CommandHistory receipts={receipts} onUndo={onUndo} onClose={() => setMode("focused")} />}
      <div className="prompt-chips">{prompts.map((prompt) => <button type="button" key={prompt} onClick={() => run(prompt)}>执行：{prompt}</button>)}</div>
      {voicePhase !== "idle" && voicePhase !== "executing" && <div className={`voice-strip voice-${voicePhase}`}><span>{voicePhase === "listening" ? "正在聆听…" : voicePhase === "ready" ? "转写完成，可编辑后执行" : voiceError || "识别失败，请重试。"}</span><div>{entities.map((entity) => <b key={entity}>{entity}</b>)}</div>{hasTradeTerms && <em>交易词只生成草稿，仍需独立确认</em>}<div className="voice-actions">{voicePhase === "error" && <button type="button" onClick={startVoice}>重试</button>}{voicePhase === "error" && <button type="button" onClick={useDemoVoice}>使用演示语音</button>}{voicePhase === "ready" && <button type="button" onClick={() => run(input)}>确认并执行</button>}</div></div>}
      <form ref={formRef} onSubmit={submit}><div className="composer-meta"><span className="chat-orb" /><div className="context-capsules" aria-label="当前工作区上下文">{context.map((item) => item.removable ? <button type="button" key={item.id} className="context-capsule removable" onClick={() => onClearContext(item.id)} aria-label={`移除上下文 ${item.label}`}>{item.label}<span>×</span></button> : <span key={item.id} className="context-capsule context-info">{item.label}</span>)}</div><button type="button" className="secretary-entry" onClick={onOpenSecretary}>✦ 投资秘书</button><button type="button" className="history-button" onClick={() => setMode(mode === "expanded" ? "focused" : "expanded")}>历史 {receipts.length ? Math.min(receipts.length, 9) : ""}</button></div><textarea ref={inputRef} rows={1} aria-label="向 Chris Trade 输入命令" value={input} onFocus={() => window.setTimeout(() => inputRef.current?.scrollIntoView({ block: "nearest" }), 180)} onChange={(event) => { setInput(event.target.value); resizeInput(); }} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); run(input); } }} placeholder="搜索股票、提问，或直接控制页面……" /><button type="button" className={`mic voice-${voicePhase}`} aria-label="语音输入" onClick={startVoice}>◉</button><button type="submit" className="send" aria-label="发送">↑</button></form>
    </div>
  </section>;
}

function CommandHistory({ receipts, onUndo, onClose }: { receipts: ActionReceipt[]; onUndo: (actionId: string) => void; onClose: () => void }) {
  return <section className="command-history"><header><div><small>COMMAND HISTORY</small><h3>最近动作 · 定向撤销</h3></div><button type="button" onClick={onClose}>收起 ↓</button></header><div>{receipts.slice(-9).reverse().map((receipt) => <article key={receipt.actionId}><span className={`receipt-status status-${receipt.status}`} /><div><b>{receipt.summary}</b><p>{receipt.intent} · {receipt.actions.join(" + ")} · {receipt.affectedArea}</p></div><em>{receipt.status === "undone" ? "已撤销" : receipt.status === "expired" ? "已过期" : receipt.status === "preview" ? "待应用" : receipt.status === "prepared" ? "待确认" : "已执行"}</em>{receipt.undoable && receipt.status === "completed" && <button type="button" onClick={() => onUndo(receipt.actionId)}>Undo</button>}</article>)}</div>{!receipts.length && <p className="empty-history">执行页面操作后，回执会出现在这里。</p>}</section>;
}
