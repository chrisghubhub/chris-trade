# Chris Trade

Chris Trade 是一个 AI-native 股票交易工作区概念 Demo：Chat 是统一控制面，行情、生成分析、Project、AI 投资秘书与模拟订单是可观察、可撤销、需要用户确认的工作面。

**正式 Demo：** https://chrisghubhub.github.io/chris-trade/

![Chris Trade AI Native Trading Workspace](public/og.png)

## 明星功能：AI 投资秘书

AI 投资秘书把持续监控、策略条件、证据分析、风险校验和人工确认组织为一条可解释的决策路径：

`Prompt → Policy → Agent → Observable State`

- 支持止盈、止损、财报监控、基本面恶化和自动卖出概念策略；
- 展示监控、信号、证据、分析、策略、风险、通知、人工确认和模拟订单节点；
- 每个节点可查看触发时间、证据、判断、风险结果和下一步；
- “无人值守自动执行”明确标记为未来能力 / P2 / 当前不可用。

## 核心能力

- Chat Intent：股票/中文名跳转、周期切换、原因分析、复合命令和上下文指代；
- Project：Saved Views、Pinned Views、Notes、Tracking Tasks 和 Since last visit；
- 页面级与定向 Undo；
- 2–4 个标的比较，以及三标的最近四季度业务序列；
- 传统行情、K线、MACD、RSI、盘口、资金和订单草稿路径；
- 独立模拟订单确认 Modal；
- 桌面端、平板、手机竖屏和手机横屏响应式布局。

## 本地运行

要求 Node.js `>=22.13.0`、pnpm，以及 Microsoft Edge 或 Google Chrome（浏览器几何测试使用）。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

## 质量检查

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build:pages
```

`pnpm test` 自带 Production build，并运行 Intent、状态、SSR 品牌和真实浏览器几何测试，不依赖预先手动构建。`pnpm build:pages` 生成带项目 base path、`.nojekyll` 和刷新回退页的 `out/` 静态产物。

## 技术栈

- React 19、Next.js 16、TypeScript；
- Vinext / Vite 用于原 Sites 构建；
- Next 静态导出用于 GitHub Pages；
- CSS 响应式布局、ResizeObserver、localStorage；
- Node Test Runner + Chrome DevTools Protocol 几何测试；
- GitHub Actions CI 与 Pages 部署。

## 真实性边界

- 不接实时行情或实时新闻；
- 不接真实大模型 API；
- 不接真实券商；
- 不声称后台 Agent 正在持续运行；
- 所有订单仅为模拟草稿和模拟确认；
- 示例数据、证据和管理层表述均明确标记为 Demo；
- 本项目不构成投资建议，也不承诺任何投资收益。
