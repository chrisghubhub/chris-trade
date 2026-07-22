import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "chris-trade";
const repositoryOwner = process.env.GITHUB_REPOSITORY_OWNER ?? "chrisghubhub";
const basePath = process.env.PAGES_BASE_PATH ?? `/${repositoryName}`;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? `https://${repositoryOwner}.github.io/${repositoryName}/`;
const nextBin = join(process.cwd(), "node_modules", "next", "dist", "bin", "next");

const result = spawnSync(process.execPath, [nextBin, "build"], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    GITHUB_PAGES: "true",
    PAGES_BASE_PATH: basePath,
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_SITE_URL: siteUrl,
  },
  stdio: "inherit",
});

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const outputDir = join(process.cwd(), "out");
const indexFile = join(outputDir, "index.html");
if (!existsSync(indexFile)) throw new Error("GitHub Pages export did not produce out/index.html");

copyFileSync(indexFile, join(outputDir, "404.html"));
writeFileSync(join(outputDir, ".nojekyll"), "", "utf8");
console.log(`GitHub Pages export ready: ${outputDir} (base path ${basePath})`);
