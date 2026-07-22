import type { NextConfig } from "next";

const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "chris-trade";
const isGitHubPages = process.env.GITHUB_PAGES === "true";
const pagesBasePath = process.env.PAGES_BASE_PATH ?? (isGitHubPages ? `/${repositoryName}` : "");

const nextConfig: NextConfig = {
  ...(isGitHubPages ? {
    output: "export" as const,
    basePath: pagesBasePath,
    assetPrefix: pagesBasePath,
    trailingSlash: true,
  } : {}),
  images: { unoptimized: true },
};

export default nextConfig;
