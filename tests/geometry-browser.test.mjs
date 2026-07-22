import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const browserCandidates = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];

const browserPath = browserCandidates.find(existsSync);
let preview;
let browserProcess;
let browserProfile;
let cdp;
let previewPort;
let debugPort;

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

async function waitFor(check, timeout = 12_000) {
  const started = Date.now();
  let lastError;
  while (Date.now() - started < timeout) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) { lastError = error; }
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
  throw lastError ?? new Error("Timed out waiting for browser state");
}

class CdpClient {
  constructor(socket) {
    this.socket = socket;
    this.sequence = 0;
    this.pending = new Map();
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data));
      if (!message.id) return;
      const entry = this.pending.get(message.id);
      if (!entry) return;
      this.pending.delete(message.id);
      if (message.error) entry.reject(new Error(message.error.message));
      else entry.resolve(message.result);
    });
  }

  send(method, params = {}) {
    const id = ++this.sequence;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }
}

async function connectCdp(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  return new CdpClient(socket);
}

async function evaluate(expression) {
  const response = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.text);
  return response.result.value;
}

async function setViewport(width, height, mobile = false) {
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width, height, deviceScaleFactor: 1, mobile,
    screenWidth: width, screenHeight: height,
    screenOrientation: { type: width > height ? "landscapePrimary" : "portraitPrimary", angle: width > height ? 90 : 0 },
  });
  await reloadWorkspace();
  await new Promise((resolve) => setTimeout(resolve, 100));
}

async function clickSelector(selector) {
  const point = await evaluate(`(() => { const e=document.querySelector(${JSON.stringify(selector)}); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()`);
  assert.ok(point, `Missing click target ${selector}`);
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", ...point, button: "left", clickCount: 1 });
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...point, button: "left", clickCount: 1 });
}

async function pressEnter() {
  await cdp.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
}

async function pressEscape() {
  await cdp.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
}

async function reloadWorkspace() {
  const navigationToken = `reload-${Date.now()}-${Math.random()}`;
  await cdp.send("Page.navigate", { url: `http://127.0.0.1:${previewPort}/?test-navigation=${encodeURIComponent(navigationToken)}` });
  await waitFor(() => evaluate(`document.readyState === 'complete' && location.search.includes(${JSON.stringify(navigationToken)}) && !!document.querySelector('.chat-dock')`));
}

async function captureReleaseScreenshot(filename) {
  if (process.env.CAPTURE_RELEASE_SCREENSHOTS !== "1") return;
  const screenshot = await cdp.send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    captureBeyondViewport: false,
  });
  const directory = join(process.cwd(), "docs", "screenshots");
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, filename), Buffer.from(screenshot.data, "base64"));
}

async function fillChat(text) {
  await clickSelector(".chat-dock textarea");
  await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Control", code: "ControlLeft", windowsVirtualKeyCode: 17, modifiers: 2 });
  await cdp.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "a", code: "KeyA", windowsVirtualKeyCode: 65, modifiers: 2 });
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "a", code: "KeyA", windowsVirtualKeyCode: 65, modifiers: 2 });
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Control", code: "ControlLeft", windowsVirtualKeyCode: 17 });
  await cdp.send("Input.insertText", { text });
  await new Promise((resolve) => setTimeout(resolve, 120));
}

const geometryExpression = `(() => {
  const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,h=x>=0&&x<innerWidth&&y>=0&&y<innerHeight?document.elementFromPoint(x,y):null;return{x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom,inViewport:r.left>=-.5&&r.top>=-.5&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5,hit:!!h&&(h===e||e.contains(h))}};
  const overlap=(a,b)=>!!(a&&b&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top);
  const clips=e=>{if(!e)return[];const er=e.getBoundingClientRect(),out=[];for(let p=e.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/(hidden|clip|auto|scroll)/.test(s.overflow+s.overflowX+s.overflowY)){const r=p.getBoundingClientRect();if(er.left<r.left-.5||er.right>r.right+.5||er.top<r.top-.5||er.bottom>r.bottom+.5)out.push(String(p.className||p.tagName));}}return out;};
  const q=s=>document.querySelector(s),chat=q('.chat-dock'),cr=chat?.getBoundingClientRect(),targets={changes:q('.ai-change-strip'),macd:q('.macd-row'),rsi:q('.rsi-row'),last:q('[data-testid="generated-last-content"],.insight-view p:last-of-type'),zone:q('.order-action-zone')},buy=q('[data-testid="order-buy"]'),sell=q('[data-testid="order-sell"]');
  return {viewport:[innerWidth,innerHeight],overflowX:document.documentElement.scrollWidth>innerWidth+1||document.body.scrollWidth>innerWidth+1,chat:rect(chat),targets:Object.fromEntries(Object.entries(targets).map(([k,e])=>[k,rect(e)])),overlaps:Object.fromEntries(Object.entries(targets).map(([k,e])=>[k,overlap(cr,e?.getBoundingClientRect())])),buy:{...rect(buy),clips:clips(buy)},sell:{...rect(sell),clips:clips(sell)},drawer:rect(q('.trading-drawer')),logo:{text:q('.brand-mark span')?.textContent,transform:getComputedStyle(q('.brand-mark span')).transform,fontStyle:getComputedStyle(q('.brand-mark span')).fontStyle}};
})()`;

function assertCoreGeometry(report, chart = true, allowZoneOverlap = false) {
  const evidence = JSON.stringify(report);
  assert.equal(report.overflowX, false, evidence);
  assert.ok(report.chat?.inViewport, evidence);
  assert.ok(report.buy?.width > 0 && report.buy?.height > 0 && report.buy.inViewport && report.buy.hit, evidence);
  assert.ok(report.sell?.width > 0 && report.sell?.height > 0 && report.sell.inViewport && report.sell.hit, evidence);
  assert.deepEqual(report.buy.clips, []);
  assert.deepEqual(report.sell.clips, []);
  if (!allowZoneOverlap) assert.equal(report.overlaps.zone, false, evidence);
  if (chart) {
    assert.equal(report.overlaps.changes, false, evidence);
    assert.equal(report.overlaps.macd, false, evidence);
    assert.equal(report.overlaps.rsi, false, evidence);
  }
}

before(async () => {
  assert.ok(browserPath, "Chrome or Edge is required for geometry tests");
  previewPort = await freePort();
  debugPort = await freePort();
  browserProfile = await mkdtemp(join(tmpdir(), "chris-trade-browser-"));
  preview = spawn(process.execPath, ["scripts/local-preview.mjs", String(previewPort)], { cwd: process.cwd(), stdio: ["ignore", "pipe", "pipe"] });
  await waitFor(async () => (await fetch(`http://127.0.0.1:${previewPort}/`)).ok);
  browserProcess = spawn(browserPath, [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    `--remote-debugging-port=${debugPort}`, "--remote-allow-origins=*", `--user-data-dir=${browserProfile}`, "about:blank",
  ], { stdio: "ignore" });
  await waitFor(async () => (await fetch(`http://127.0.0.1:${debugPort}/json/version`)).ok);
  const target = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(`http://127.0.0.1:${previewPort}/`)}`, { method: "PUT" }).then((response) => response.json());
  cdp = await connectCdp(target.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
});

after(async () => {
  try { cdp?.socket?.close(); } catch {}
  if (browserProcess && !browserProcess.killed) {
    browserProcess.kill();
    await new Promise((resolve) => browserProcess.once("exit", resolve));
  }
  if (preview && !preview.killed) {
    preview.kill();
    await new Promise((resolve) => preview.once("exit", resolve));
  }
  if (browserProfile) {
    await waitFor(async () => { try { await rm(browserProfile, { recursive: true, force: true }); return true; } catch { return false; } }, 4_000);
  }
});

test("secretary coachmark is one-time, accurately anchored and keyboard safe", async () => {
  const key = "chris-trade:secretary-coachmark:v1";
  await setViewport(1440, 900);
  await evaluate(`localStorage.removeItem(${JSON.stringify(key)})`);
  await reloadWorkspace();
  await waitFor(() => evaluate("!!document.querySelector('.secretary-coachmark')"), 4_000);
  const desktop = await waitFor(async () => {
    const report = await evaluate(`(() => {
      const q=s=>document.querySelector(s),r=e=>e?.getBoundingClientRect(),overlap=(a,b)=>!!(a&&b&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top);
      const coach=q('.secretary-coachmark'),arrow=q('.coachmark-arrow'),entry=q('.secretary-entry'),chat=q('.chat-dock'),send=q('.send'),zone=q('.order-action-zone'),chart=q('.chart-panel'),changes=q('.ai-change-strip');
      const cr=r(coach),ar=r(arrow),er=r(entry);
      return {title:coach?.querySelector('h3')?.textContent,arrowDelta:Math.abs((ar.left+ar.width/2)-(er.left+er.width/2)),arrowAboveEntry:ar.bottom<=er.top+1,overlaps:{chat:overlap(cr,r(chat)),send:overlap(cr,r(send)),zone:overlap(cr,r(zone)),chart:overlap(cr,r(chart)),changes:overlap(cr,r(changes))},entryText:entry?.textContent?.trim()};
    })()`);
    return report.arrowDelta <= 3 && Object.values(report.overlaps).every((value) => !value) ? report : null;
  }, 6_000);
  assert.equal(desktop.title, "试试 AI 投资秘书");
  assert.ok(desktop.arrowDelta <= 3, JSON.stringify(desktop));
  assert.equal(desktop.arrowAboveEntry, true, JSON.stringify(desktop));
  assert.deepEqual(desktop.overlaps, { chat: false, send: false, zone: false, chart: false, changes: false });
  assert.match(desktop.entryText, /AI 投资秘书/);
  await captureReleaseScreenshot("chris-trade-v10-desktop.png");

  await clickSelector(".coachmark-later");
  await waitFor(() => evaluate("!document.querySelector('.secretary-coachmark')"));
  assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(key)})`), "dismissed");
  assert.equal(await evaluate("document.activeElement === document.querySelector('.secretary-entry')"), true);
  await reloadWorkspace();
  await new Promise((resolve) => setTimeout(resolve, 900));
  assert.equal(await evaluate("!!document.querySelector('.secretary-coachmark')"), false);

  await evaluate(`localStorage.removeItem(${JSON.stringify(key)})`);
  await reloadWorkspace();
  await waitFor(() => evaluate("!!document.querySelector('.secretary-coachmark')"), 4_000);
  await clickSelector(".coachmark-primary");
  await waitFor(() => evaluate("!!document.querySelector('.secretary-modal')"));
  const launch = await evaluate(`(() => ({strategy:document.querySelector('.strategy-grid button.active b')?.textContent,heading:document.querySelector('.decision-map h3')?.textContent,observable:document.querySelector('.observable-state')?.textContent,concept:document.querySelector('.secretary-modal')?.textContent.includes('概念演示 · 仅分析与模拟')}))()`);
  assert.equal(launch.strategy, "基本面恶化提醒");
  assert.match(launch.heading, /基本面恶化提醒/);
  assert.match(launch.observable, /基本面恶化提醒 示例条件/);
  assert.equal(launch.concept, true);
  await clickSelector("[aria-label='关闭投资秘书']");
  await waitFor(() => evaluate("!document.querySelector('.secretary-modal')"));
  assert.equal(await evaluate("document.activeElement === document.querySelector('.secretary-entry')"), true);

  await evaluate(`localStorage.removeItem(${JSON.stringify(key)})`);
  await reloadWorkspace();
  await waitFor(() => evaluate("!!document.querySelector('.secretary-coachmark')"), 4_000);
  await pressEscape();
  await waitFor(() => evaluate("!document.querySelector('.secretary-coachmark')"));
  await waitFor(() => evaluate("document.activeElement === document.querySelector('.secretary-entry')"));

  await setViewport(390, 844, true);
  await evaluate(`localStorage.removeItem(${JSON.stringify(key)})`);
  await reloadWorkspace();
  await waitFor(() => evaluate("!!document.querySelector('.secretary-coachmark')"), 4_000);
  const mobile = await evaluate(`(() => { const q=s=>document.querySelector(s),r=e=>e?.getBoundingClientRect(),o=(a,b)=>!!(a&&b&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top),c=r(q('.secretary-coachmark')); return {entry:q('.secretary-entry')?.textContent?.replace(/\\s+/g,''),overflow:document.documentElement.scrollWidth-innerWidth,overlaps:{chat:o(c,r(q('.chat-dock'))),buy:o(c,r(q('[data-testid=order-buy]'))),sell:o(c,r(q('[data-testid=order-sell]')))}}; })()`);
  assert.match(mobile.entry, /AI秘书/);
  assert.notEqual(mobile.entry, "✦");
  assert.equal(mobile.overflow, 0);
  assert.deepEqual(mobile.overlaps, { chat: false, buy: false, sell: false });
  await captureReleaseScreenshot("chris-trade-v10-mobile.png");
  await pressEscape();
  await waitFor(() => evaluate("!document.querySelector('.secretary-coachmark')"));
});

test("1440×900 and 1280×720 preserve chart, chat and order geometry", async () => {
  for (const [width, height] of [[1440, 900], [1280, 720]]) {
    await setViewport(width, height);
    const report = await evaluate(geometryExpression);
    assertCoreGeometry(report);
    assert.equal(report.logo.text, "C");
    assert.equal(report.logo.transform, "none");
    assert.equal(report.logo.fontStyle, "normal");

    await clickSelector("[data-testid='order-buy']");
    await waitFor(() => evaluate("!!document.querySelector('[data-overlay=order]')"));
    assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-overlay=order]')).zIndex"), "120");
    await pressEscape();
    await waitFor(() => evaluate("!document.querySelector('[data-overlay=order]')"));

    await clickSelector(".drawer-toggle");
    await new Promise((resolve) => setTimeout(resolve, 80));
    const handle = await evaluate("(() => { const r=document.querySelector('.drawer-handle').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()");
    await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", ...handle, button: "left", clickCount: 1 });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: handle.x, y: Math.max(90, handle.y - 120), button: "left" });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: handle.x, y: Math.max(90, handle.y - 120), button: "left", clickCount: 1 });
    await new Promise((resolve) => setTimeout(resolve, 360));
    assertCoreGeometry(await evaluate(geometryExpression));
    await clickSelector(".drawer-toggle");
  }
});

test("Chat result, multiline composer and generated page keep a shared safe area", async () => {
  await setViewport(1280, 720);
  await fillChat("最近一个月为什么上涨？");
  await pressEnter();
  await waitFor(() => evaluate("!!document.querySelector('.chat-result-card') && !!document.querySelector('.insight-view')"));
  await evaluate("document.querySelector('.insight-view').scrollTop=document.querySelector('.insight-view').scrollHeight");
  const analysis = await evaluate(geometryExpression);
  assert.equal(analysis.overlaps.last, false);

  await fillChat("比较 NVIDIA、AMD 和 Broadcom 最近四个季度。\n说明业务驱动、管理层表述与反证风险。\n最后给出下一步监控建议。");
  const expanded = await evaluate("(() => { const a=document.querySelector('.chat-dock').getBoundingClientRect(),b=document.querySelector('.chat-dock form').getBoundingClientRect(),s=document.querySelector('.send').getBoundingClientRect(),h=document.elementFromPoint(s.left+s.width/2,s.top+s.height/2); return {dock:a.height,form:b.height,sendHit:h===document.querySelector('.send')||document.querySelector('.send').contains(h)}; })()");
  assert.ok(expanded.dock > 76 && Math.abs(expanded.form - expanded.dock) < 1 && expanded.sendHit, JSON.stringify(expanded));
  await pressEnter();
  await waitFor(() => evaluate("!!document.querySelector('[data-testid=quarterly-comparison]')"));
  const quarterly = await evaluate("(() => { const r=document.querySelector('[data-testid=quarterly-comparison]'); return {rows:r.querySelectorAll('tbody tr').length,quarters:r.querySelectorAll('thead th').length-2,evidence:r.querySelectorAll('.quarter-evidence article').length}; })()");
  assert.deepEqual(quarterly, { rows: 3, quarters: 4, evidence: 3 });
  await evaluate("document.querySelector('.comparison-view').scrollTop=document.querySelector('.comparison-view').scrollHeight");
  assert.equal((await evaluate(geometryExpression)).overlaps.last, false);
});

test("mobile and tablet viewports have no overflow and expose real drawer actions", async () => {
  for (const [width, height] of [[390, 844], [430, 932], [844, 390], [768, 1024]]) {
    await setViewport(width, height, true);
    const base = await evaluate(geometryExpression);
    assert.equal(base.overflowX, false);
    assert.ok(base.chat?.inViewport && base.chat.hit);
    await clickSelector("[aria-label='打开信息与交易']");
    await waitFor(() => evaluate("(() => { const e=document.querySelector('.right-panel'); return e.classList.contains('mobile-open') && e.getBoundingClientRect().right <= innerWidth + .5; })()"));
    const open = await evaluate(geometryExpression);
    assertCoreGeometry(open, false, true);
    const close = await evaluate("(() => { const e=document.querySelector('.right-panel .mobile-panel-close'),r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return {inside:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,hit:h===e||e.contains(h)}; })()");
    assert.deepEqual(close, { inside: true, hit: true });
    if (width === 390) {
      const history = await cdp.send("Page.getNavigationHistory");
      assert.ok(history.currentIndex > 0);
      await cdp.send("Page.navigateToHistoryEntry", { entryId: history.entries[history.currentIndex - 1].id });
      await waitFor(() => evaluate("!document.querySelector('.right-panel').classList.contains('mobile-open')"));
    } else await clickSelector(".right-panel .mobile-panel-close");
  }
});
