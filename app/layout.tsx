import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Argus · AI Native Trading Workspace",
  description: "高密度、可解释、Chat 驱动的 AI Native 股票交易工作区概念 Demo。",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
