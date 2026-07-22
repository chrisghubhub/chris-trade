import type { Metadata } from "next";
import "./globals.css";

const defaultSiteUrl = "https://argus-ai-trading-demo.gskersora.chatgpt.site";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? defaultSiteUrl;
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const assetUrl = (path: string) => new URL(`${basePath}${path}`, siteUrl).toString();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Chris Trade · AI Native Trading Workspace",
  description: "高密度、可解释、Chat 驱动的 AI Native 股票交易工作区概念 Demo。",
  icons: { icon: assetUrl("/favicon.svg"), shortcut: assetUrl("/favicon.svg") },
  applicationName: "Chris Trade",
  openGraph: { siteName: "Chris Trade", title: "Chris Trade · Chat-driven Investment Workspace", description: "Chat 是控制面，可视化页面是工作面；每个动作都可观察、可撤销、需用户确认。", url: siteUrl, images: [{ url: assetUrl("/og.png"), width: 1536, height: 1024, alt: "Chris Trade AI Native Trading Workspace" }] },
  twitter: { card: "summary_large_image", title: "Chris Trade · Chat-driven Investment Workspace", description: "AI Native 股票交易工作区概念 Demo", images: [assetUrl("/og.png")] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
