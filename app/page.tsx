"use client";

import { FormEvent, useMemo, useState } from "react";

type Stock = {
  symbol: string;
  name: string;
  price: number;
  change: number;
  sector: string;
  pe: string;
  marketCap: string;
  volume: string;
};

type FeatureInfo = {
  title: string;
  label: string;
  description: string;
  aiValue: string;
  principles: string[];
};

const featureDocs: Record<string, FeatureInfo> = {
  市场: { title: "市场总览", label: "必备基础能力", description: "集中查看跨市场行情、涨跌结构与交易时段。", aiValue: "AI 不替代行情屏，而是在行情发生变化时解释‘什么值得看、为什么现在值得看’。", principles: ["高密度浏览", "实时状态清晰", "允许 AI 引导但不强迫用户改变路径"] },
  指数: { title: "指数与风格", label: "必备基础能力", description: "观察大盘、行业与风格因子的共同变化。", aiValue: "AI 会把个股波动拆成市场、行业与公司特异性三层，减少把系统性行情误判为公司逻辑。", principles: ["先市场后个股", "暴露来源透明", "结论可追溯"] },
  自选: { title: "自选与项目", label: "必备基础能力", description: "保存关注标的，并按投资主线组织。", aiValue: "AI Native 的变化是：自选不只是静态列表，而是可以根据自然语言生成、重组和持续维护的研究对象。", principles: ["用户确认后修改", "变更可预览", "支持撤销"] },
  资讯: { title: "资讯工作台", label: "必备基础能力", description: "聚合公告、新闻、电话会与产业信息。", aiValue: "AI 的核心不是摘要更多新闻，而是合并重复信息、标记新变化，并把新闻连接到盈利假设和持仓影响。", principles: ["去重", "按影响排序", "保留来源与时间"] },
  交易: { title: "交易与执行", label: "必备基础能力", description: "查看订单、成交与账户风险，并完成交易操作。", aiValue: "AI 可以准备订单、解释风险和检查冲突，但最终下单仍需用户明确确认；建议与执行之间保持可见边界。", principles: ["人类最终确认", "模拟与真实状态分离", "执行前风险提示"] },
  工作区: { title: "AI Native 工作区", label: "核心革新", description: "把行情、研究、持仓和行动放在同一个上下文中。", aiValue: "Chat 不是额外的聊天机器人，而是整个工作区的语义控制层：选股、切周期、做归因、重组项目都从同一个入口完成。", principles: ["一个语义入口", "传统工具仍可直接操作", "所有 AI 动作可解释、可撤销"] },
  通知: { title: "AI 优先级通知", label: "注意力管理", description: "把价格、事件、持仓与研究提醒统一排队。", aiValue: "传统通知按时间堆积；AI Native 通知按对当前投资假设的影响排序，并解释为什么打扰你。", principles: ["只提醒真正变化", "与持仓和假设关联", "可调节打扰强度"] },
  布局: { title: "上下文布局", label: "可组合工作台", description: "保存研究、盯盘和交易场景的面板布局。", aiValue: "AI 可根据任务临时编排界面，例如在财报后自动把电话会、预期差与持仓风险放到同一屏，但不会擅自覆盖用户布局。", principles: ["任务驱动", "布局可预览", "保留用户肌肉记忆"] },
  项目菜单: { title: "项目记忆与治理", label: "长期上下文", description: "管理项目范围、观察规则、记忆与协作者。", aiValue: "项目让 AI 记住一条投资主线的术语、关注指标、反证条件和历史决策，而不是每次从空白对话开始。", principles: ["记忆边界清晰", "来源可审计", "项目之间隔离"] },
  前复权: { title: "复权方式", label: "图表基础能力", description: "处理分红、拆股等公司行为对历史价格的影响。", aiValue: "AI 在引用历史涨跌时会同步说明采用的复权口径，避免图表与文字结论口径不一致。", principles: ["口径显式", "历史比较一致", "不隐藏数据处理"] },
  蜡烛图: { title: "图表类型", label: "图表基础能力", description: "在 K 线、分时与收益曲线之间切换。", aiValue: "AI 可以推荐更适合当前问题的视图，但用户仍能用熟悉的图表直接验证结论。", principles: ["可验证", "不以生成式图形替代原始行情", "推荐不等于强制"] },
  指标: { title: "指标与证据层", label: "辅助判断", description: "管理成交量、波动率、相对强弱与基本面事件标记。", aiValue: "AI 应优先展示与当前问题有关的少量证据，而不是堆叠指标；每个指标都要能说明它回答了什么问题。", principles: ["相关性优先", "避免视觉噪音", "指标可关闭"] },
  图表设置: { title: "图表设置", label: "个性化", description: "管理颜色、坐标、交易时段与事件标记。", aiValue: "设置会成为项目偏好，AI 生成的新视图也遵守相同规则，减少每次重新配置。", principles: ["偏好可继承", "跨会话一致", "用户可随时覆盖"] },
  订单类型: { title: "订单类型", label: "执行基础能力", description: "选择市价、限价、止损与条件订单。", aiValue: "AI 可以根据流动性和风险解释不同订单的代价，但不会替用户悄悄改变执行方式。", principles: ["执行意图显式", "成本可解释", "最终确认"] },
  账户: { title: "账户与权限", label: "控制中心", description: "管理模拟/真实账户、权限、数据源和隐私设置。", aiValue: "AI Native 系统必须清楚区分‘能看见什么、能建议什么、能执行什么’，权限状态始终可见。", principles: ["最小权限", "模拟与真实隔离", "关键动作有确认"] },
};

const analysisTabs = ["总览", "关键变化", "最新消息", "基础分析", "风险", "来源"];

const stocks: Stock[] = [
  { symbol: "NVDA", name: "NVIDIA", price: 182.42, change: 2.84, sector: "AI 芯片", pe: "42.6", marketCap: "4.45T", volume: "188.3M" },
  { symbol: "AMD", name: "AMD", price: 168.73, change: 1.92, sector: "计算平台", pe: "36.8", marketCap: "273.4B", volume: "64.2M" },
  { symbol: "AVGO", name: "Broadcom", price: 351.16, change: -0.62, sector: "网络芯片", pe: "38.2", marketCap: "1.65T", volume: "25.9M" },
  { symbol: "TSM", name: "台积电 ADR", price: 264.18, change: 1.37, sector: "先进制程", pe: "28.4", marketCap: "1.37T", volume: "19.8M" },
  { symbol: "ASML", name: "ASML", price: 1284.92, change: -1.16, sector: "光刻设备", pe: "41.9", marketCap: "504.8B", volume: "1.6M" },
  { symbol: "VRT", name: "Vertiv", price: 173.55, change: 3.21, sector: "数据中心电力", pe: "44.3", marketCap: "65.2B", volume: "8.4M" },
];

const tape = [
  ["标普500", "6,842.31", "+0.68%"], ["纳斯达克", "24,118.42", "+1.02%"],
  ["道琼斯", "49,244.18", "+0.21%"], ["恒生科技", "6,214.09", "-0.44%"],
  ["美元指数", "97.84", "-0.18%"], ["黄金", "3,392.60", "+0.31%"],
];

const times = ["分时", "5日", "1月", "3月", "1年", "5年"];
const rightTabs = ["盘口", "逐笔", "资金", "资讯", "AI"];
const bottomTabs = ["持仓", "委托", "成交", "账户"];

function seededCandles(seed: number) {
  return Array.from({ length: 58 }, (_, i) => {
    const wave = Math.sin(i * 0.47 + seed) * 15 + Math.cos(i * 0.18) * 9;
    const drift = i * 0.78;
    const open = 80 + drift + wave + Math.sin(i * 1.9) * 3;
    const close = open + Math.sin(i * 1.31 + seed) * 7;
    const high = Math.max(open, close) + 3 + (i % 4);
    const low = Math.min(open, close) - 3 - (i % 3);
    return { open, close, high, low, volume: 22 + ((i * 17 + seed * 9) % 66) };
  });
}

export default function TradingWorkspace() {
  const [selected, setSelected] = useState(stocks[0]);
  const [timeframe, setTimeframe] = useState("1月");
  const [rightTab, setRightTab] = useState("盘口");
  const [bottomTab, setBottomTab] = useState("持仓");
  const [side, setSide] = useState<"买入" | "卖出">("买入");
  const [qty, setQty] = useState(100);
  const [chat, setChat] = useState("");
  const [answer, setAnswer] = useState("开盘前 3 个变化已整理：Blackwell 交付提速、云厂商资本开支上修、供应链交期改善。");
  const [preview, setPreview] = useState(false);
  const [listTitle, setListTitle] = useState("AI 核心资产");
  const [notice, setNotice] = useState("");
  const [listening, setListening] = useState(false);
  const [feature, setFeature] = useState<FeatureInfo | null>(null);
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [analysisTab, setAnalysisTab] = useState("总览");
  const [lastQuestion, setLastQuestion] = useState("过去一个月为什么上涨？");

  const candles = useMemo(() => seededCandles(stocks.findIndex((s) => s.symbol === selected.symbol) + 2), [selected]);
  const min = Math.min(...candles.map((c) => c.low));
  const max = Math.max(...candles.map((c) => c.high));
  const range = max - min;
  const mapY = (v: number) => 8 + ((max - v) / range) * 80;

  function chooseStock(stock: Stock) {
    setSelected(stock);
    setNotice(`${stock.name} ${stock.symbol} 已载入工作区`);
    window.setTimeout(() => setNotice(""), 1800);
  }

  function runChat(raw: string) {
    const text = raw.trim();
    if (!text) return;
    if (/AMD|超威/i.test(text)) {
      chooseStock(stocks[1]);
      setAnswer("已打开 AMD，并保留当前图表与盘口布局。相对 NVDA，AMD 的变化更受 MI350 放量和毛利率预期驱动。");
    } else if (/NVDA|NVIDIA|英伟达/i.test(text)) {
      chooseStock(stocks[0]);
      setAnswer("已打开 NVIDIA。过去一个月最重要的三条线索是交付节奏、云厂商资本开支和推理需求扩散。");
    } else if (/为什么|原因|一个月|涨/.test(text)) {
      setTimeframe("1月");
      setAnswer(`${selected.name} 最近一个月上涨主要由三件事共同推动：核心产品交付预期上修、客户资本开支超预期、估值对盈利上修的反映。关键位置已标在图中。`);
    } else if (/左侧|基础设施|板块|换成/.test(text)) {
      setPreview(true);
      setAnswer("我已生成“美国 AI 基础设施”自选组变更预览。确认后才会替换左侧列表，原列表可一键撤销。");
    } else if (/离开|发生了什么|变化/.test(text)) {
      setRightTab("AI");
      setAnswer("你离开后有 3 个关键变化：美光上调 HBM 指引、微软披露新一轮 GPU 租赁、台积电先进封装月产能计划上修。");
    } else {
      setAnswer(`我把“${text}”理解为对当前 ${selected.symbol} 工作区的请求。这个 Demo 目前支持选股、周期、涨跌归因、工作区改组和离开期间摘要。`);
    }
    setLastQuestion(text);
    setAnalysisTab(/离开|变化/.test(text) ? "关键变化" : /消息|新闻|资讯/.test(text) ? "最新消息" : /基本面|估值|财务/.test(text) ? "基础分析" : /风险|下跌|反证/.test(text) ? "风险" : "总览");
    setAnalysisOpen(true);
    setChat("");
  }

  function openFeature(key: string) {
    setFeature(featureDocs[key] ?? featureDocs.工作区);
  }

  function openAnalysis(tabName = "总览", question?: string) {
    if (question) setLastQuestion(question);
    setAnalysisTab(tabName);
    setAnalysisOpen(true);
  }

  function submitChat(e: FormEvent) {
    e.preventDefault();
    runChat(chat);
  }

  function submitOrder() {
    setNotice(`模拟委托：${side} ${selected.symbol} ${qty} 股 @ 市价`);
    setBottomTab("委托");
    window.setTimeout(() => setNotice(""), 2600);
  }

  return (
    <main className="trading-app">
      {notice && <div className="toast">{notice}</div>}
      {feature && <FeatureModal feature={feature} onClose={() => setFeature(null)} />}
      {analysisOpen && <AnalysisDrawer stock={selected} activeTab={analysisTab} onTab={setAnalysisTab} question={lastQuestion} answer={answer} onClose={() => setAnalysisOpen(false)} />}

      <section className="market-tape" aria-label="全球市场概览">
        <span className="live-dot" /> <strong>全球市场</strong>
        {tape.map(([name, value, change]) => (
          <div className="tape-item" key={name}>
            <span>{name}</span><b>{value}</b><em className={change.startsWith("+") ? "up" : "down"}>{change}</em>
          </div>
        ))}
        <span className="market-time">纽约 11:37:24 · 实时</span>
      </section>

      <header className="topbar">
        <div className="brand"><span className="brand-mark">A</span><div><b>Argus</b><small>AI NATIVE TRADING</small></div></div>
        <nav aria-label="主导航">
          {["市场", "指数", "自选", "资讯", "交易", "工作区"].map((item) => <button className={item === "工作区" ? "active" : ""} key={item} onClick={() => openFeature(item)}>{item}</button>)}
        </nav>
        <div className="workspace-name"><span>项目</span><b>美国 AI 投资主线</b><i>自动保存</i></div>
        <div className="top-actions"><button aria-label="通知" onClick={() => openFeature("通知")}>●<span className="notif">3</span></button><button aria-label="布局" onClick={() => openFeature("布局")}>▦</button><button className="avatar" aria-label="账户" onClick={() => openFeature("账户")}>CH</button></div>
      </header>

      <section className="workspace">
        <aside className="left-panel panel">
          <div className="panel-heading"><div><small>PROJECT 01</small><h2>{listTitle}</h2></div><button aria-label="更多" onClick={() => openFeature("项目菜单")}>•••</button></div>
          <div className="project-meta"><span>6 个标的</span><span className="sync">AI 持续整理</span></div>
          <div className="watch-head"><span>标的</span><span>最新价 / 涨跌</span></div>
          <div className="watch-list">
            {stocks.map((stock) => (
              <button key={stock.symbol} className={`watch-row ${selected.symbol === stock.symbol ? "selected" : ""}`} onClick={() => chooseStock(stock)}>
                <span className={`logo logo-${stock.symbol.toLowerCase()}`}>{stock.symbol.slice(0, 1)}</span>
                <span className="stock-name"><b>{stock.symbol}</b><small>{stock.name} · {stock.sector}</small></span>
                <span className="stock-price"><b>{stock.price.toFixed(2)}</b><small className={stock.change >= 0 ? "up" : "down"}>{stock.change >= 0 ? "+" : ""}{stock.change.toFixed(2)}%</small></span>
              </button>
            ))}
          </div>
          <div className="left-insight"><span className="spark">✦</span><div><b>AI 观察</b><p>VRT 今日量价共振，进入自选组前 3 名。</p></div><button onClick={() => runChat("VRT 为什么涨")}>解释</button></div>
          {preview && (
            <div className="change-preview">
              <div className="preview-title"><span>变更预览</span><button onClick={() => setPreview(false)}>×</button></div>
              <b>美国 AI 基础设施</b>
              <p>保留 NVDA / AVGO / TSM<br />加入 VRT / CEG / ANET</p>
              <div><button className="ghost" onClick={() => setPreview(false)}>取消</button><button className="primary" onClick={() => { setListTitle("美国 AI 基础设施"); setPreview(false); setNotice("自选组已更新 · 可撤销"); }}>应用变更</button></div>
            </div>
          )}
        </aside>

        <section className="center-stage">
          <div className="security-header panel">
            <div className="security-title"><span className={`logo logo-${selected.symbol.toLowerCase()}`}>{selected.symbol[0]}</span><div><h1>{selected.name} <small>{selected.symbol} · NASDAQ · USD</small></h1><p>{selected.sector} · 模拟行情</p></div></div>
            <div className="quote"><strong>{selected.price.toFixed(2)}</strong><span className={selected.change >= 0 ? "up" : "down"}>{selected.change >= 0 ? "+" : ""}{(selected.price * selected.change / 100).toFixed(2)} &nbsp; {selected.change >= 0 ? "+" : ""}{selected.change.toFixed(2)}%</span><small>盘中 · 11:37:24 EDT</small></div>
            <button className="focus-btn" onClick={() => { setAnswer(`${selected.name} 当前最值得跟踪的是盈利预期上修能否快于估值扩张。`); openAnalysis("总览", `${selected.name} 当前最值得跟踪什么？`); }}>✦ AI 聚焦</button>
          </div>

          <div className="metrics panel">
            {[["今开", (selected.price - 1.82).toFixed(2)], ["最高", (selected.price + 4.31).toFixed(2)], ["最低", (selected.price - 3.76).toFixed(2)], ["昨收", (selected.price / (1 + selected.change / 100)).toFixed(2)], ["成交量", selected.volume], ["市值", selected.marketCap], ["市盈率 TTM", selected.pe], ["52周", "86.62—195.31"]].map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}
          </div>

          <div className="chart-panel panel">
            <div className="chart-toolbar">
              <div>{times.map((t) => <button className={timeframe === t ? "active" : ""} key={t} onClick={() => setTimeframe(t)}>{t}</button>)}</div>
              <div className="chart-tools"><button onClick={() => openFeature("前复权")}>前复权</button><button onClick={() => openFeature("蜡烛图")}>蜡烛图</button><button onClick={() => openFeature("指标")}>指标 2</button><button onClick={() => openFeature("图表设置")}>⚙</button></div>
            </div>
            <div className="chart-legend"><span>价格与成交量</span><span>事件标记 <i>2</i></span><span>区间涨跌 <i className="up">+18.4%</i></span><b>USD</b></div>
            <div className="price-chart" aria-label={`${selected.symbol} ${timeframe} K线图`}>
              <div className="grid-lines"><i /><i /><i /><i /></div>
              <div className="price-axis"><span>{(max + 3).toFixed(0)}</span><span>{(max - range * .3).toFixed(0)}</span><span>{(max - range * .65).toFixed(0)}</span><span>{(min - 2).toFixed(0)}</span></div>
              <div className="candles">
                {candles.map((c, i) => {
                  const yHigh = mapY(c.high), yLow = mapY(c.low), yOpen = mapY(c.open), yClose = mapY(c.close);
                  const rising = c.close >= c.open;
                  return <span className={`candle ${rising ? "rise" : "fall"}`} style={{ left: `${i * (100 / candles.length) + .3}%` }} key={i}><i style={{ top: `${yHigh}%`, height: `${Math.max(1, yLow - yHigh)}%` }} /><b style={{ top: `${Math.min(yOpen, yClose)}%`, height: `${Math.max(2, Math.abs(yClose - yOpen))}%` }} /></span>;
                })}
              </div>
              <button className="event-marker event-one" onClick={() => { setAnswer("Blackwell 机架级交付提速：渠道调查显示，交付瓶颈从计算托盘转向数据中心供电与网络侧。"); openAnalysis("关键变化", "Blackwell 交付提速意味着什么？"); }}>1</button>
              <button className="event-marker event-two" onClick={() => { setAnswer("微软与 Meta 的资本开支指引再次上修，市场把更多 2027 年需求计入当前预期。"); openAnalysis("关键变化", "云厂商资本开支上修意味着什么？"); }}>2</button>
              <div className="current-line"><span>{selected.price.toFixed(2)}</span></div>
            </div>
            <div className="indicator-row volume-row"><span>VOL {selected.volume}</span>{candles.map((c, i) => <i className={c.close >= c.open ? "rise" : "fall"} style={{ height: `${c.volume}%` }} key={i} />)}</div>
            <div className="indicator-row macd-row"><span>MACD 12,26,9</span>{candles.slice(10).map((c, i) => <i className={i % 7 < 5 ? "rise" : "fall"} style={{ height: `${12 + (i * 13) % 28}%` }} key={i} />)}</div>
            <div className="rsi-row"><span>RSI 14 &nbsp; <b>61.8</b></span><span className="rsi-state">偏强 · 未过热</span></div>
          </div>

          <button className="ai-change-strip" onClick={() => openAnalysis("关键变化", "今天有哪些真正改变投资判断的信息？")}><span className="spark">✦</span><b>3 个关键变化</b><span>Blackwell 交付提速</span><span>云厂商资本开支上修</span><span>供应链交期改善</span><em>展开完整分析 →</em></button>
        </section>

        <aside className="right-panel panel">
          <div className="right-tabs">{rightTabs.map((t) => <button key={t} className={rightTab === t ? "active" : ""} onClick={() => setRightTab(t)}>{t}</button>)}</div>
          <div className="right-content">
            {rightTab === "盘口" && <OrderBook price={selected.price} />}
            {rightTab === "逐笔" && <Trades price={selected.price} />}
            {rightTab === "资金" && <FlowPanel />}
            {rightTab === "资讯" && <NewsPanel symbol={selected.symbol} />}
            {rightTab === "AI" && <AIPanel answer={answer} onOpen={() => openAnalysis("总览")} />}
          </div>
          <div className="order-ticket">
            <div className="order-tabs"><button className={side === "买入" ? "buy active" : ""} onClick={() => setSide("买入")}>买入</button><button className={side === "卖出" ? "sell active" : ""} onClick={() => setSide("卖出")}>卖出</button></div>
            <label><span>委托类型</span><button className="selectlike" onClick={() => openFeature("订单类型")}>市价单⌄</button></label>
            <label><span>数量</span><div className="stepper"><button onClick={() => setQty(Math.max(1, qty - 10))}>−</button><input value={qty} onChange={(e) => setQty(Number(e.target.value) || 1)} /><button onClick={() => setQty(qty + 10)}>＋</button></div></label>
            <div className="quick-qty">{[25, 50, 75, 100].map((p) => <button key={p} onClick={() => setQty(p)}>{p}%</button>)}</div>
            <div className="order-summary"><span>预计金额</span><b>${(selected.price * qty).toLocaleString(undefined, { maximumFractionDigits: 0 })}</b><small>可用购买力 $82,640.00</small></div>
            <button className={`order-submit ${side === "买入" ? "buy" : "sell"}`} onClick={submitOrder}>{side} {selected.symbol}（模拟）</button>
          </div>
        </aside>
      </section>

      <section className="activity panel">
        <div className="activity-top"><div>{bottomTabs.map((t) => <button className={bottomTab === t ? "active" : ""} key={t} onClick={() => setBottomTab(t)}>{t}{t === "持仓" && <i>5</i>}</button>)}</div><p><span>总资产</span><b>$248,630.42</b><span>当日盈亏</span><strong>+$2,814.19 (+1.14%)</strong><span>可用资金</span><b>$82,640.00</b></p></div>
        <div className="table-wrap">
          {bottomTab === "持仓" ? <Positions /> : bottomTab === "账户" ? <Account /> : <Orders type={bottomTab} />}
        </div>
      </section>

      <section className="chat-dock">
        <div className="chat-shell">
          <div className="chat-context"><span className="spark">✦</span><div><b>Argus 正在跟踪当前工作区</b><p>{answer}</p></div><button onClick={() => openAnalysis("来源", "这条结论的依据是什么？")}>查看完整分析</button></div>
          <form onSubmit={submitChat}>
            <div className="chat-status"><span className="chat-orb" /><div><b>Ask Argus</b><small>已连接 {selected.symbol} · {timeframe} · 行情 / 新闻 / 基本面 / 持仓</small></div></div>
            <div className="chat-input-row">
              <input aria-label="向 Argus 输入指令" value={chat} onChange={(e) => setChat(e.target.value)} placeholder="直接问：今天发生了什么？为什么涨？基本面是否变化？我的持仓有什么风险？" />
              <button type="button" className={listening ? "mic listening" : "mic"} onClick={() => { setListening(!listening); if (!listening) setChat("我离开以后发生了什么？"); }} aria-label="模拟语音输入">{listening ? "正在听" : "语音"}</button>
              <button className="send" type="submit">发送 ↑</button>
            </div>
          </form>
          <div className="prompt-chips">
            {["我离开后发生了什么？", "最近一个月为什么上涨？", "最新消息如何影响盈利？", "当前最大的反证风险是什么？"].map((prompt) => <button key={prompt} onClick={() => runChat(prompt)}>{prompt}</button>)}
          </div>
        </div>
      </section>
    </main>
  );
}

function FeatureModal({ feature, onClose }: { feature: FeatureInfo; onClose: () => void }) {
  return <div className="modal-backdrop" role="presentation">
    <section className="feature-modal" role="dialog" aria-modal="true" aria-label={feature.title}>
      <div className="feature-modal-head"><div><span>{feature.label}</span><h2>{feature.title}</h2></div><button onClick={onClose} aria-label="关闭">×</button></div>
      <div className="feature-basic"><small>这个功能做什么</small><p>{feature.description}</p></div>
      <div className="feature-native"><small>AI Native 的革新点</small><p>{feature.aiValue}</p></div>
      <div className="feature-principles"><small>设计约束</small><div>{feature.principles.map((item, i) => <span key={item}><i>{i + 1}</i>{item}</span>)}</div></div>
      <footer><p>Demo 阶段：该按钮用于解释产品意图，后续再接入真实数据或交易能力。</p><button onClick={onClose}>明白了</button></footer>
    </section>
  </div>;
}

function AnalysisDrawer({ stock, activeTab, onTab, question, answer, onClose }: { stock: Stock; activeTab: string; onTab: (tab: string) => void; question: string; answer: string; onClose: () => void }) {
  const sourceRows = [
    ["公司公告", "NVIDIA Investor Relations", "一手来源", "今天 09:12"],
    ["电话会纪要", "FY27 Q1 Earnings Call", "一手来源", "昨天 18:40"],
    ["资本开支指引", "Microsoft / Meta filings", "交叉验证", "今天 08:30"],
    ["供应链变化", "先进封装与 HBM 渠道追踪", "渠道数据", "今天 07:55"],
    ["一致预期", "卖方盈利预测聚合", "市场预期", "今天 10:20"],
    ["价格行为", "NASDAQ 实时行情", "市场数据", "11:37"],
  ];

  return <div className="analysis-layer">
    <button className="analysis-scrim" aria-label="关闭分析" onClick={onClose} />
    <section className="analysis-drawer" role="dialog" aria-modal="true" aria-label="Argus 完整分析">
      <header className="analysis-head">
        <div className="analysis-identity"><span className="analysis-orb">✦</span><div><small>ARGUS RESEARCH · {stock.symbol}</small><h2>{question}</h2><p>覆盖行情、新闻、基本面、预期与持仓上下文 · 模拟数据</p></div></div>
        <div className="analysis-meta"><span><i className="fresh-dot" /> 更新至 11:37</span><span>综合置信度 <b>82%</b></span><button onClick={onClose}>收起 ↓</button></div>
      </header>
      <nav className="analysis-tabs" aria-label="分析维度">{analysisTabs.map((tab) => <button key={tab} className={tab === activeTab ? "active" : ""} onClick={() => onTab(tab)}>{tab}{tab === "关键变化" && <i>3</i>}{tab === "最新消息" && <i>4</i>}</button>)}</nav>
      <div className="analysis-body">
        {activeTab === "总览" && <div className="analysis-overview">
          <section className="thesis-card"><div className="section-kicker">一句话判断</div><h3>{answer}</h3><p>当前价格变化有基本面预期支撑，但短期估值已经提前反映部分 2027 年需求。下一步不是继续收集泛新闻，而是验证交付节奏能否转化为更快的盈利上修。</p><div className="confidence"><span>证据一致性</span><b>高</b><i><em style={{ width: "82%" }} /></i></div></section>
          <section className="analysis-grid-cards">
            <article><small>关键变化</small><b>3 项</b><p>交付、资本开支和供应链同时改善</p><button onClick={() => onTab("关键变化")}>查看变化 →</button></article>
            <article><small>消息情绪</small><b className="up">偏正面</b><p>4 条新增信息，2 条真正改变预期</p><button onClick={() => onTab("最新消息")}>查看消息 →</button></article>
            <article><small>基础分析</small><b>盈利上修</b><p>未来 12 个月 EPS 一致预期 +6.4%</p><button onClick={() => onTab("基础分析")}>查看假设 →</button></article>
            <article><small>主要风险</small><b className="risk-text">估值领先</b><p>若交付延迟一个季度，空间明显收窄</p><button onClick={() => onTab("风险")}>查看反证 →</button></article>
          </section>
          <section className="decision-frame"><div><small>AI 建议关注</small><b>盈利预期上修速度 vs. 估值扩张速度</b></div><p>这不是买卖建议。它把当前投资判断压缩成一个可以持续验证的变量，并列出会推翻结论的证据。</p><span>下一次检查：财报 / 大客户 CapEx 指引 / 先进封装月度产能</span></section>
        </div>}

        {activeTab === "关键变化" && <div className="changes-view">
          <div className="change-summary"><span>过去 24 小时</span><b>18 条信息 → 3 个有效变化</b><p>AI 先去重，再判断哪些信息改变了盈利假设、概率或时间。</p></div>
          {[
            ["01", "Blackwell 机架级交付节奏提速", "从‘能否交付’转向‘数据中心电力与网络能否承接’，收入确认的不确定性下降。", "盈利影响 +", "高置信", "09:12"],
            ["02", "云厂商资本开支指引继续上修", "需求不再只依赖单一客户，2027 年订单可见度提高，但也抬升市场预期基线。", "需求影响 +", "中高置信", "08:30"],
            ["03", "先进封装与 HBM 交期边际改善", "供给约束缓解有利于出货，但也可能让竞争对手更快获得产能。", "供给影响 ±", "中等置信", "07:55"],
          ].map(([num, title, desc, impact, conf, time]) => <article className="change-row" key={num}><span className="change-num">{num}</span><div><small>{time} · 相对上次检查的新变化</small><h3>{title}</h3><p>{desc}</p><footer><b>{impact}</b><span>{conf}</span><button onClick={() => onTab("来源")}>证据链 →</button></footer></div></article>)}
        </div>}

        {activeTab === "最新消息" && <div className="news-view">
          <div className="news-lead"><div><small>AI 去重后</small><b>4 条值得阅读</b></div><p>原始信息 18 条，其中 9 条重复、5 条仅复述行情。排序依据是对当前投资假设的影响，不是发布时间。</p></div>
          {[
            ["高影响", "公司", "NVIDIA 合作伙伴更新新一代平台交付节奏", "交付瓶颈进一步从计算模块转向机房基础设施。对短期收入确认偏正面。", "11:24", "已与公司公告交叉验证"],
            ["高影响", "客户", "头部云厂商上调 AI 基础设施资本开支", "增强 2027 年需求可见度，同时意味着市场预期门槛继续上升。", "10:58", "两份文件一致"],
            ["中影响", "供应链", "先进封装与 HBM 交期改善", "支持出货，但需要继续观察良率和系统级交付。", "09:42", "渠道数据，待月度验证"],
            ["低影响", "市场", "半导体板块盘中普涨", "更多是行业 Beta，不足以单独解释个股超额收益。", "09:35", "行情数据"],
          ].map(([impact, type, title, body, time, verify]) => <article className="news-row" key={title}><span className={`impact ${impact === "高影响" ? "high" : impact === "中影响" ? "mid" : "low"}`}>{impact}</span><div><small>{time} · {type}</small><h3>{title}</h3><p>{body}</p><footer><span>✓ {verify}</span><button onClick={() => onTab("来源")}>原始来源 →</button></footer></div></article>)}
        </div>}

        {activeTab === "基础分析" && <div className="fundamental-view">
          <section className="fundamental-hero"><div><small>AI 基础判断</small><h3>盈利预期继续上修，但估值已经从“合理”进入“需要兑现”的区间</h3><p>系统把新闻映射到收入、毛利率、资本开支和估值假设，而不是把情绪当成基本面。</p></div><span><small>未来 12M EPS 预期</small><b className="up">+6.4%</b><em>过去 30 天</em></span></section>
          <div className="fundamental-metrics">{[["数据中心收入", "+52%", "同比预期"], ["毛利率", "74.8%", "一致预期"], ["客户 CapEx", "+31%", "样本加权"], ["远期 P/E", stock.pe + "x", "高于 5 年中枢"], ["预期差", "+4.2%", "相对上季度"], ["现金转化", "89%", "健康"]].map(([k,v,n]) => <article key={k}><small>{k}</small><b>{v}</b><span>{n}</span></article>)}</div>
          <section className="assumption-table"><header><b>关键假设</b><span>当前值</span><span>市场隐含</span><span>AI 判断</span></header>{[["Blackwell 交付增长", "强", "强", "一致"], ["供给约束缓解", "改善", "快速改善", "略乐观"], ["云客户需求持续", "高", "很高", "需验证"], ["竞争份额稳定", "稳定", "稳定", "合理"]].map(row => <div key={row[0]}><b>{row[0]}</b><span>{row[1]}</span><span>{row[2]}</span><em>{row[3]}</em></div>)}</section>
        </div>}

        {activeTab === "风险" && <div className="risk-view">
          <div className="risk-header"><div><small>反证优先</small><h3>系统主动寻找会推翻当前结论的信息</h3></div><span>组合暴露 <b>72.4%</b> 科技</span></div>
          {[
            ["交付延迟", "中", "高", "机架级系统复杂度导致收入确认推迟一个季度", "关注供应链周度交付与应收变化"],
            ["资本开支回报不及预期", "中", "高", "云客户开始强调 AI 投资回报而非扩张速度", "关注客户电话会措辞"],
            ["竞争与自研芯片", "中高", "中", "推理负载向定制 ASIC 分流", "跟踪工作负载结构而非只看芯片出货"],
            ["估值压缩", "高", "中", "盈利上修速度低于估值扩张速度", "以预期差而非绝对增长作为阈值"],
          ].map(([title,prob,impact,trigger,watch]) => <article className="risk-row" key={title}><div><h3>{title}</h3><p>{trigger}</p><small>监控：{watch}</small></div><span><small>概率</small><b>{prob}</b></span><span><small>影响</small><b>{impact}</b></span></article>)}
        </div>}

        {activeTab === "来源" && <div className="sources-view">
          <div className="source-policy"><div><span>✓</span><p><b>来源优先于结论</b><small>AI 生成的每个关键判断都应能回到原始材料；无法验证的渠道信息会单独标注。</small></p></div><button>导出研究记录</button></div>
          <div className="source-table"><header><span>材料</span><span>来源</span><span>证据类型</span><span>更新时间</span><span>状态</span></header>{sourceRows.map(([material, source, type, time]) => <div key={material}><b>{material}</b><span>{source}</span><span>{type}</span><span>{time}</span><em>已读取</em></div>)}</div>
          <p className="demo-disclaimer">本页面使用模拟行情与示例来源，仅用于验证产品信息架构，不构成投资建议。</p>
        </div>}
      </div>
    </section>
  </div>;
}

function OrderBook({ price }: { price: number }) {
  const sells = [5, 4, 3, 2, 1].map((n) => [price + n * .12, 320 + n * 91]);
  const buys = [1, 2, 3, 4, 5].map((n) => [price - n * .11, 280 + n * 84]);
  return <div className="order-book"><div className="book-head"><span>档位</span><span>价格</span><span>数量</span></div>{sells.reverse().map(([p, q], i) => <div className="book-row sell" key={`s${i}`}><span>卖{5-i}</span><b>{p.toFixed(2)}</b><em style={{ width: `${25 + i * 11}%` }} /><span>{q}</span></div>)}<div className="book-mid"><b>{price.toFixed(2)}</b><span>+2.84%</span><small>中间价 {price.toFixed(2)}</small></div>{buys.map(([p, q], i) => <div className="book-row buy" key={`b${i}`}><span>买{i+1}</span><b>{p.toFixed(2)}</b><em style={{ width: `${63 - i * 8}%` }} /><span>{q}</span></div>)}<div className="book-stats"><span>委比 <b>+18.6%</b></span><span>量比 <b>1.42</b></span></div></div>;
}

function Trades({ price }: { price: number }) {
  return <div className="trade-list"><div className="book-head"><span>时间</span><span>价格</span><span>数量</span></div>{Array.from({ length: 13 }, (_, i) => <div key={i}><span>11:37:{String(24-i).padStart(2,"0")}</span><b className={i % 3 ? "up" : "down"}>{(price + Math.sin(i) * .19).toFixed(2)}</b><span>{(i * 73 + 40) % 620}</span></div>)}</div>;
}

function FlowPanel() {
  return <div className="flow-panel"><h3>主力资金</h3><strong>+$84.2M</strong><p>过去 30 分钟净流入扩大</p><div className="flow-bars"><i style={{height:"48%"}}/><i style={{height:"63%"}}/><i style={{height:"39%"}}/><i style={{height:"72%"}}/><i style={{height:"86%"}}/><i style={{height:"78%"}}/><i style={{height:"92%"}}/></div><dl><div><dt>超大单</dt><dd className="up">+$42.7M</dd></div><div><dt>大单</dt><dd className="up">+$41.5M</dd></div><div><dt>散户</dt><dd className="down">-$18.3M</dd></div></dl></div>;
}

function NewsPanel({ symbol }: { symbol: string }) {
  return <div className="news-list"><article><small>11:24 · 公司</small><b>{symbol} 合作伙伴更新新一代平台交付节奏</b><span>影响：正面</span></article><article><small>10:58 · 产业</small><b>头部云厂商上修 AI 基础设施资本开支</b><span>高相关</span></article><article><small>09:42 · 供应链</small><b>先进封装与 HBM 交期出现边际改善</b><span>已验证</span></article></div>;
}

function AIPanel({ answer, onOpen }: { answer: string; onOpen: () => void }) {
  return <div className="ai-panel"><div className="ai-label">ARGUS BRIEF</div><h3>当前工作区摘要</h3><p>{answer}</p><ol><li><b>交付节奏</b><span>预期上修 · 高置信</span></li><li><b>资本开支</b><span>需求扩散 · 中高置信</span></li><li><b>估值位置</b><span>高于 5 年中枢 · 需跟踪</span></li></ol><button onClick={onOpen}>打开完整分析</button></div>;
}

function Positions() {
  const rows = [["NVDA", "NVIDIA", "240", "162.84", "182.42", "+$4,699.20", "+12.03%"], ["TSM", "台积电 ADR", "160", "239.15", "264.18", "+$4,004.80", "+10.47%"], ["AVGO", "Broadcom", "80", "332.20", "351.16", "+$1,516.80", "+5.71%"], ["VRT", "Vertiv", "120", "151.08", "173.55", "+$2,696.40", "+14.87%"], ["AMD", "AMD", "100", "171.42", "168.73", "-$269.00", "-1.57%"]];
  return <table><thead><tr>{["标的", "数量", "成本价", "现价", "持仓盈亏", "收益率", "仓位"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r[0]}><td><b>{r[0]}</b><small>{r[1]}</small></td><td>{r[2]}</td><td>{r[3]}</td><td>{r[4]}</td><td className={i===4?"down":"up"}>{r[5]}</td><td className={i===4?"down":"up"}>{r[6]}</td><td><div className="position-bar"><i style={{width:`${68-i*9}%`}}/></div></td></tr>)}</tbody></table>;
}

function Orders({ type }: { type: string }) {
  return <table><thead><tr>{["时间", "标的", "方向", "数量", "委托价", "状态", "来源"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody><tr><td>11:35:12</td><td><b>NVDA</b></td><td className="up">买入</td><td>100</td><td>市价</td><td><span className="status-pill">{type === "成交" ? "已成交" : "模拟排队"}</span></td><td>手动下单</td></tr><tr><td>10:18:40</td><td><b>VRT</b></td><td className="up">买入</td><td>60</td><td>171.20</td><td><span className="status-pill done">已成交</span></td><td>AI 提醒后确认</td></tr></tbody></table>;
}

function Account() {
  return <div className="account-cards"><div><span>净资产</span><b>$248,630.42</b><small>较昨日 +$2,814.19</small></div><div><span>现金</span><b>$82,640.00</b><small>33.2% 现金仓位</small></div><div><span>风险敞口</span><b>中等</b><small>科技板块 72.4%</small></div><div><span>模拟账户</span><b>DEMO-0286</b><small>非真实交易</small></div></div>;
}
