import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(new Request("http://localhost/", { headers: { accept: "text/html" } }), { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
}

test("server-renders the semantic trading workspace", async () => {
  const response = await render(); assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Chris Trade · AI Native Trading Workspace/);
  assert.match(html, /DEMO · 模拟数据/);
  assert.match(html, /Chris Trade 语义控制层/);
  assert.match(html, /AI 投资秘书/);
  assert.match(html, /让 AI 投资秘书监控 NVDA 基本面变化/);
  assert.match(html, /模拟行情/);
  assert.doesNotMatch(html, /Your site is taking shape|react-loading-skeleton/);
});

test("source is split into router, executor and task components", async () => {
  const [page, app, router, executor, chat, nextConfig, pagesWorkflow] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/WorkspaceApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/lib/intent-router.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/lib/action-executor.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/components/ChatDock.tsx", import.meta.url), "utf8"),
    readFile(new URL("../next.config.ts", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8"),
  ]);
  assert.match(page, /WorkspaceApp/); assert.match(app, /executeCommand/);
  assert.match(router, /COMPARE_SECURITIES/); assert.match(executor, /UNDO_ACTION_BY_ID/);
  assert.match(chat, /focused|expanded/);
  assert.match(chat, /试试 AI 投资秘书/);
  assert.match(app, /chris-trade:secretary-coachmark:v1/);
  assert.match(nextConfig, /output: "export"/);
  assert.match(nextConfig, /basePath/);
  assert.match(pagesWorkflow, /actions\/deploy-pages@v4/);
  assert.doesNotMatch(app, /全局搜索/);
  assert.doesNotMatch(app, />Argus</);
});
