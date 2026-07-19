"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { ActionReceipt, ChatMode, InlineResult, VoicePhase } from "../lib/types";

interface SpeechRecognitionLike {
  lang: string; interimResults: boolean; continuous: boolean;
  start: () => void; stop: () => void;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
}

interface ChatDockProps {
  context: string; result: InlineResult | null; receipts: ActionReceipt[];
  onSubmit: (text: string) => void; onUndo: () => void; onOpenResearch: () => void;
}

const prompts = ["我离开后发生了什么？", "比较 NVDA 和 AMD", "为什么最近一个月上涨？", "修改当前自选"];

export function ChatDock({ context, result, receipts, onSubmit, onUndo, onOpenResearch }: ChatDockProps) {
  const [mode, setMode] = useState<ChatMode>("collapsed");
  const [input, setInput] = useState("");
  const [voicePhase, setVoicePhase] = useState<VoicePhase>("idle");
  const rootRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault(); setMode("focused"); requestAnimationFrame(() => inputRef.current?.focus());
      }
      if (event.key === "Escape") setMode("collapsed");
    };
    const onPointer = (event: PointerEvent) => {
      if (mode === "focused" && rootRef.current && !rootRef.current.contains(event.target as Node)) setMode("collapsed");
    };
    document.addEventListener("keydown", onKey); document.addEventListener("pointerdown", onPointer);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onPointer); };
  }, [mode]);

  const entities = useMemo(() => {
    const found: string[] = [];
    for (const token of ["NVDA", "AMD", "3月", "三个月", "资金", "右侧", "买入", "卖出", "100股"]) if (input.toUpperCase().includes(token.toUpperCase())) found.push(token);
    return found;
  }, [input]);
  const hasTradeTerms = entities.some((item) => ["买入", "卖出", "100股"].includes(item));
  const activeReceipt = result?.actionId ? receipts.find((receipt) => receipt.actionId === result.actionId) : undefined;

  function submit(event?: FormEvent) {
    event?.preventDefault(); const text = input.trim(); if (!text) return;
    setVoicePhase("executing"); onSubmit(text); setInput("");
    window.setTimeout(() => { setVoicePhase("idle"); setMode("collapsed"); }, 450);
  }

  function startVoice() {
    if (voicePhase === "listening") { recognitionRef.current?.stop(); return; }
    setMode("focused"); setVoicePhase("listening"); setInput("");
    const speechWindow = window as typeof window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (Recognition) {
      const recognition = new Recognition(); recognition.lang = "zh-CN"; recognition.interimResults = true; recognition.continuous = false;
      recognition.onresult = (event) => { const transcript = Array.from(event.results).map((item) => item[0].transcript).join(""); setInput(transcript); setVoicePhase("transcribing"); };
      recognition.onerror = () => { setInput("打开 AMD，切到三个月"); setVoicePhase("ready"); };
      recognition.onend = () => setVoicePhase((phase) => phase === "error" ? "error" : "ready");
      recognitionRef.current = recognition; recognition.start();
    } else {
      window.setTimeout(() => { setVoicePhase("transcribing"); setInput("打开 AMD，切到三个月"); }, 550);
      window.setTimeout(() => setVoicePhase("ready"), 1150);
    }
  }

  return <section ref={rootRef} className={`chat-dock chat-${mode}`} aria-label="Argus 语义控制层">
    <div className="chat-shell">
      {result && <div className="chat-result-card"><div><small>{result.title}</small><b>{result.summary}</b><p>{result.details.join(" · ")}</p></div><div className="result-actions">{activeReceipt?.undoable && activeReceipt.status !== "undone" && <button type="button" onClick={onUndo}>Undo</button>}{result.canOpenResearch && <button type="button" onClick={onOpenResearch}>完整分析</button>}</div></div>}
      {mode === "expanded" && <CommandHistory receipts={receipts} onUndo={onUndo} onClose={() => setMode("focused")} />}
      {mode === "focused" && <div className="prompt-chips">{prompts.map((prompt) => <button type="button" key={prompt} onClick={() => { setInput(prompt); inputRef.current?.focus(); }}>{prompt}</button>)}</div>}
      {voicePhase !== "idle" && <div className={`voice-strip voice-${voicePhase}`}><span>{voicePhase === "listening" ? "正在聆听" : voicePhase === "transcribing" ? "正在转写" : voicePhase === "ready" ? "转写完成，确认后执行" : voicePhase === "executing" ? "正在执行" : "识别失败，请修改后重试"}</span><div>{entities.map((entity) => <b key={entity}>{entity}</b>)}</div>{hasTradeTerms && <em>检测到交易词：只会生成订单草稿，必须独立确认</em>}{voicePhase === "ready" && <button type="button" onClick={() => submit()}>确认并执行</button>}</div>}
      <form onSubmit={submit}>
        <span className="chat-orb" /><span className="context-tag">{context}</span>
        <input ref={inputRef} aria-label="向 Argus 输入命令" value={input} onFocus={() => setMode("focused")} onChange={(event) => setInput(event.target.value)} placeholder="搜索、导航或操作当前工作区…" />
        <button type="button" className="history-button" onClick={() => setMode(mode === "expanded" ? "focused" : "expanded")}>历史 {receipts.length ? Math.min(receipts.length, 5) : ""}</button>
        <button type="button" className={`mic voice-${voicePhase}`} onClick={startVoice}>{voicePhase === "listening" ? "停止" : "语音"}</button>
        <button type="submit" className="send">发送 ↑</button>
      </form>
    </div>
  </section>;
}

function CommandHistory({ receipts, onUndo, onClose }: { receipts: ActionReceipt[]; onUndo: () => void; onClose: () => void }) {
  return <section className="command-history"><header><div><small>COMMAND HISTORY</small><h3>最近动作</h3></div><button type="button" onClick={onClose}>收起 ↓</button></header><div>{receipts.slice(-5).reverse().map((receipt) => <article key={receipt.actionId}><span className={`receipt-status status-${receipt.status}`} /> <div><b>{receipt.summary}</b><p>{receipt.intent} · {receipt.actions.join(" + ")} · {receipt.affectedArea} · {new Date(receipt.timestamp).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</p></div><em>{receipt.status === "undone" ? "已撤销" : receipt.status === "preview" ? "待应用" : receipt.status === "prepared" ? "待确认" : "已执行"}</em>{receipt.undoable && receipt.status !== "undone" && <button type="button" onClick={onUndo}>Undo</button>}</article>)}</div>{!receipts.length && <p className="empty-history">执行页面操作后，回执会出现在这里。</p>}</section>;
}
