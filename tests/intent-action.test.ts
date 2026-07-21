import assert from "node:assert/strict";
import test from "node:test";
import { directCommand, executeCommand } from "../app/lib/action-executor";
import { createInitialState } from "../app/lib/demo-data";
import { routeCommand } from "../app/lib/intent-router";
import type { ActionReceipt } from "../app/lib/types";

test("compound command changes security, timeframe and right panel", () => {
  const command = routeCommand("打开 AMD，切到 3 个月，右侧切到资金");
  assert.equal(command.intent, "SEARCH_ENTITY"); assert.deepEqual(command.actions.map((item) => item.type), ["OPEN_SECURITY", "SET_TIME_RANGE", "SET_RIGHT_PANEL"]);
  const result = executeCommand(createInitialState(), command, [], "2026-07-20T10:00:00+08:00");
  assert.equal(result.state.workspace.selectedSymbol, "AMD"); assert.equal(result.state.workspace.timeframe, "3月"); assert.equal(result.state.workspace.rightPanel, "资金"); assert.equal(result.receipts.length, 1); assert.deepEqual(result.receipts[0].actions, ["OPEN_SECURITY", "SET_TIME_RANGE", "SET_RIGHT_PANEL"]);
});

test("comparison and since-last commands land in center canvas", () => {
  const compare = executeCommand(createInitialState(), routeCommand("比较 NVDA 和 AMD 最近三个月的盈利上修和估值"));
  assert.equal(compare.state.workspace.canvasMode, "comparison"); assert.equal(compare.state.workspace.timeframe, "3月");
  const since = executeCommand(compare.state, routeCommand("我离开后发生了什么？"), compare.receipts);
  assert.equal(since.state.workspace.canvasMode, "since-last");
});

test("watchlist preview applies real symbols and undo restores previous list", () => {
  const initial = createInitialState();
  const preview = executeCommand(initial, routeCommand("把左侧换成美国 AI 基础设施，但保留我的当前持仓"));
  assert.ok(preview.state.workspace.watchlistPreview); assert.deepEqual(initial.projects[0].watchlist, preview.state.projects[0].watchlist);
  const applyCommand = directCommand("应用自选变更", "MODIFY_WORKSPACE", [{ type: "REPLACE_WATCHLIST", placement: "LEFT_PANEL_PREVIEW", payload: { preview: false, title: "美国 AI 基础设施", symbols: preview.state.workspace.watchlistPreview!.nextSymbols } }]);
  const applied = executeCommand(preview.state, applyCommand, preview.receipts);
  assert.ok(applied.state.projects[0].watchlist.includes("CEG")); assert.ok(applied.state.projects[0].watchlist.includes("ANET"));
  const history: ActionReceipt[] = [...preview.receipts, ...applied.receipts];
  const undone = executeCommand(applied.state, routeCommand("撤销刚才的变更"), history);
  assert.deepEqual(undone.state.projects[0].watchlist, initial.projects[0].watchlist); assert.equal(undone.undoneActionId, applied.receipts[0].actionId);
});

test("targeted undo preserves later unrelated changes", () => {
  const initial = createInitialState();
  const opened = executeCommand(initial, routeCommand("AMD"));
  const panel = executeCommand(opened.state, routeCommand("右侧切到资金"), opened.receipts);
  const undo = directCommand("定向撤销证券切换", "UNDO_ACTION", [{ type: "UNDO_ACTION_BY_ID", placement: "INLINE_CHAT_CARD", payload: { actionId: opened.receipts[0].actionId } }]);
  const undone = executeCommand(panel.state, undo, [...opened.receipts, ...panel.receipts]);
  assert.equal(undone.state.workspace.selectedSymbol, "NVDA");
  assert.equal(undone.state.workspace.rightPanel, "资金");
});

test("Chinese aliases and distinct analytic intents resolve", () => {
  assert.equal(executeCommand(createInitialState(), routeCommand("英伟达")).state.workspace.selectedSymbol, "NVDA");
  assert.deepEqual(routeCommand("比较台积电和博通").actions[0].payload?.symbols, ["TSM", "AVGO"]);
  assert.equal(routeCommand("NVDA 最新消息影响").intent, "SHOW_NEWS_IMPACT");
  assert.equal(routeCommand("NVDA 有什么反证风险").intent, "SHOW_COUNTEREVIDENCE");
  const fromTsm = executeCommand(createInitialState(), routeCommand("台积电"));
  assert.equal(executeCommand(fromTsm.state, routeCommand("NVDA 基本面怎么变化？"), fromTsm.receipts).state.workspace.selectedSymbol, "NVDA");
});

test("project save updates memory and monitoring rules", () => {
  const result = executeCommand(createInitialState(), routeCommand("保存到当前项目，下次重点提醒反证"));
  assert.ok(result.state.projects[0].memory.includes("保存当前分析结论与上下文")); assert.ok(result.state.projects[0].monitoringRules.includes("反证风险优先")); assert.equal(result.state.workspace.projectDrawerOpen, true);
});

test("trade language only prepares a draft until independent confirm action", () => {
  const prepared = executeCommand(createInitialState(), routeCommand("准备买入100股NVDA"));
  assert.equal(prepared.state.workspace.orderDraft?.quantity, 100); assert.equal(prepared.state.workspace.orderModalOpen, true); assert.equal(prepared.state.workspace.bottomTab, "持仓");
  const confirm = directCommand("独立确认模拟订单", "TRADE_PREPARE", [{ type: "CONFIRM_ORDER_DRAFT", placement: "INLINE_CHAT_CARD" }]);
  const submitted = executeCommand(prepared.state, confirm, prepared.receipts);
  assert.equal(submitted.state.workspace.orderModalOpen, false); assert.equal(submitted.state.workspace.bottomTab, "委托");
});

test("the same chart event toggles its anchored popover", () => {
  const first = executeCommand(createInitialState(), routeCommand("解释第一个关键事件"));
  assert.equal(first.state.workspace.eventPopover?.index, 1);
  const other = executeCommand(createInitialState(), routeCommand("解释第二个关键事件"));
  assert.equal(other.state.workspace.eventPopover?.index, 2);
  assert.notEqual(first.state.workspace.eventPopover?.title, other.state.workspace.eventPopover?.title);
  const second = executeCommand(first.state, routeCommand("解释第一个关键事件"), first.receipts);
  assert.equal(second.state.workspace.eventPopover, null);
});

test("one-month move changes timeframe and returns one compound receipt", () => {
  const initial = createInitialState(); initial.workspace.timeframe = "5日";
  const result = executeCommand(initial, routeCommand("最近一个月为什么上涨？", initial));
  assert.equal(result.state.workspace.timeframe, "1月");
  assert.equal(result.state.workspace.canvasMode, "insight");
  assert.equal(result.receipts.length, 1);
  assert.deepEqual(result.receipts[0].actions, ["SET_TIME_RANGE", "SHOW_MOVE_ANALYSIS"]);
  assert.equal(result.state.workspace.inlineResult?.title, "已执行2个页面动作");
});

test("comparison supports three entities and later pronoun adds the same set", () => {
  const initial = createInitialState();
  const compared = executeCommand(initial, routeCommand("比较 NVIDIA、AMD 和 Broadcom", initial));
  assert.deepEqual(compared.state.workspace.comparisonSymbols, ["NVDA", "AMD", "AVGO"]);
  const add = routeCommand("把这三家公司加入左侧列表", compared.state);
  assert.deepEqual(add.actions[0].payload?.symbols, ["NVDA", "AMD", "AVGO"]);
  const updated = executeCommand(compared.state, add, compared.receipts);
  assert.ok(updated.state.projects[0].watchlist.includes("AVGO"));
  assert.deepEqual(updated.state.workspace.context.lastModifiedCollection, ["NVDA", "AMD", "AVGO"]);
});

test("current entity resolves pronouns into a four-quarter earnings page", () => {
  const initial = createInitialState();
  const opened = executeCommand(initial, routeCommand("AMD", initial));
  const earnings = executeCommand(opened.state, routeCommand("打开它最近四个季度的财报", opened.state), opened.receipts);
  assert.equal(earnings.state.workspace.selectedSymbol, "AMD");
  assert.equal(earnings.state.workspace.canvasMode, "earnings");
  assert.equal(earnings.state.workspace.context.currentGeneratedViewId, "earnings-AMD-4q");
});

test("tracking prompts route to secretary concept before normal risk analysis", () => {
  const initial = createInitialState();
  const command = routeCommand("持续追踪资本开支风险，连续两周下调时提醒我", initial);
  assert.equal(command.intent, "CREATE_AGENT_CONCEPT");
  const result = executeCommand(initial, command);
  assert.equal(result.state.workspace.secretaryModalOpen, true);
  assert.equal(result.state.projects[0].trackingTasks.length, 1);
});

test("generated view saves real project data and notes", () => {
  const initial = createInitialState();
  const compared = executeCommand(initial, routeCommand("NVDA vs AMD vs AVGO", initial));
  const saved = executeCommand(compared.state, routeCommand("把刚才的比较保存到当前项目", compared.state), compared.receipts);
  assert.equal(saved.state.projects[0].savedViews.length, 1);
  const noted = executeCommand(saved.state, routeCommand("把当前分析整理成投资笔记", saved.state), [...compared.receipts, ...saved.receipts]);
  assert.equal(noted.state.projects[0].notes.length, 1);
});

test("chat can create a durable project skeleton", () => {
  const initial = createInitialState();
  const created = executeCommand(initial, routeCommand("为美国AI产业链创建一个项目", initial));
  assert.equal(created.state.projects[0].name, "美国AI产业链");
  assert.equal(created.state.currentProjectId, created.state.projects[0].id);
  assert.ok(created.state.projects[0].thesis);
  assert.equal(created.state.projects[0].layoutState.includes("chart"), true);
});
