import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://argus-ai-trading-demo.gskersora.chatgpt.site"),
  title: "Chris Trade · AI Native Trading Workspace",
  description: "高密度、可解释、Chat 驱动的 AI Native 股票交易工作区概念 Demo。",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
  applicationName: "Chris Trade",
  openGraph: { siteName: "Chris Trade", title: "Chris Trade · Chat-driven Investment Workspace", description: "Chat 是控制面，可视化页面是工作面；每个动作都可观察、可撤销、需用户确认。", images: [{ url: "/og.png", width: 1536, height: 1024, alt: "Chris Trade AI Native Trading Workspace" }] },
  twitter: { card: "summary_large_image", title: "Chris Trade · Chat-driven Investment Workspace", description: "AI Native 股票交易工作区概念 Demo", images: ["/og.png"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
