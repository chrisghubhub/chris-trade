import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the Argus trading workspace", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>Argus · AI Native Trading Workspace<\/title>/i);
  assert.match(html, /Ask Argus/);
  assert.match(html, /AI Native/);
  assert.match(html, /模拟行情/);
  assert.doesNotMatch(html, /Your site is taking shape|react-loading-skeleton/);
});

test("keeps Chat as the only semantic input and includes explanation layers", async () => {
  const [page, css] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(page, /featureDocs/);
  assert.match(page, /AnalysisDrawer/);
  assert.match(page, /关键变化/);
  assert.match(page, /最新消息/);
  assert.match(page, /基础分析/);
  assert.match(page, /来源优先于结论/);
  assert.equal((page.match(/<input/g) ?? []).length, 2);
  assert.doesNotMatch(page, /全局搜索|搜索股票/);
  assert.match(css, /\.chat-shell/);
  assert.match(css, /\.analysis-drawer/);
  assert.match(css, /\.ma-line,.rsi-row>i\{display:none!important\}/);
});
