import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const port = Number(process.argv[2] ?? 3011);
const clientRoot = join(process.cwd(), "dist", "client");
const { default: worker } = await import("../dist/server/index.js");
const mime = { ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };

async function assetResponse(request) {
  const pathname = decodeURIComponent(new URL(typeof request === "string" ? request : request.url, `http://127.0.0.1:${port}`).pathname);
  const relative = normalize(pathname).replace(/^([/\\])+/, "");
  const filePath = join(clientRoot, relative);
  if (!filePath.startsWith(clientRoot)) return new Response("Not found", { status: 404 });
  try { return new Response(await readFile(filePath), { headers: { "content-type": mime[extname(filePath)] ?? "application/octet-stream" } }); }
  catch { return new Response("Not found", { status: 404 }); }
}

createServer(async (incoming, outgoing) => {
  const url = `http://${incoming.headers.host ?? `127.0.0.1:${port}`}${incoming.url ?? "/"}`;
  const asset = incoming.url?.startsWith("/assets/") || incoming.url === "/favicon.svg";
  const response = asset ? await assetResponse(url) : await worker.fetch(new Request(url, { method: incoming.method, headers: incoming.headers }), { ASSETS: { fetch: assetResponse } }, { waitUntil() {}, passThroughOnException() {} });
  outgoing.writeHead(response.status, Object.fromEntries(response.headers.entries()));
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}).listen(port, "0.0.0.0", () => console.log(`Chris Trade preview: http://127.0.0.1:${port}`));
