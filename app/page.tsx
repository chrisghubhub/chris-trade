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
    setChat("");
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
          {["市场", "指数", "自选", "资讯", "交易", "工作区"].map((item) => <button className={item === "工作区" ? "active" : ""} key={item}>{item}</button>)}
        </nav>
        <div className="workspace-name"><span>项目</span><b>美国 AI 投资主线</b><i>自动保存</i></div>
        <div className="top-actions"><button aria-label="通知">●<span className="notif">3</span></button><button aria-label="布局">▦</button><button className="avatar" aria-label="账户">CH</button></div>
      </header>

      <section className="workspace">
        <aside className="left-panel panel">
          <div className="panel-heading"><div><small>PROJECT 01</small><h2>{listTitle}</h2></div><button aria-label="更多">•••</button></div>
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
            <button className="focus-btn" onClick={() => setAnswer(`${selected.name} 当前最值得跟踪的是盈利预期上修能否快于估值扩张。`)}>✦ AI 聚焦</button>
          </div>

          <div className="metrics panel">
            {[["今开", (selected.price - 1.82).toFixed(2)], ["最高", (selected.price + 4.31).toFixed(2)], ["最低", (selected.price - 3.76).toFixed(2)], ["昨收", (selected.price / (1 + selected.change / 100)).toFixed(2)], ["成交量", selected.volume], ["市值", selected.marketCap], ["市盈率 TTM", selected.pe], ["52周", "86.62—195.31"]].map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}
          </div>

          <div className="chart-panel panel">
            <div className="chart-toolbar">
              <div>{times.map((t) => <button className={timeframe === t ? "active" : ""} key={t} onClick={() => setTimeframe(t)}>{t}</button>)}</div>
              <div className="chart-tools"><button>前复权</button><button>蜡烛图</button><button>指标 3</button><button>⚙</button></div>
            </div>
            <div className="chart-legend"><span>MA5 <i className="ma5">178.92</i></span><span>MA20 <i className="ma20">169.41</i></span><span>MA60 <i className="ma60">151.88</i></span><b>USD</b></div>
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
              <div className="ma-line ma-line-1" /><div className="ma-line ma-line-2" />
              <button className="event-marker event-one" onClick={() => setAnswer("Blackwell 机架级交付提速：渠道调查显示，交付瓶颈从计算托盘转向数据中心供电与网络侧。")}>1</button>
              <button className="event-marker event-two" onClick={() => setAnswer("微软与 Meta 的资本开支指引再次上修，市场把更多 2027 年需求计入当前预期。")}>2</button>
              <div className="current-line"><span>{selected.price.toFixed(2)}</span></div>
            </div>
            <div className="indicator-row volume-row"><span>VOL {selected.volume}</span>{candles.map((c, i) => <i className={c.close >= c.open ? "rise" : "fall"} style={{ height: `${c.volume}%` }} key={i} />)}</div>
            <div className="indicator-row macd-row"><span>MACD 12,26,9</span>{candles.slice(10).map((c, i) => <i className={i % 7 < 5 ? "rise" : "fall"} style={{ height: `${12 + (i * 13) % 28}%` }} key={i} />)}</div>
            <div className="rsi-row"><span>RSI 14 &nbsp; <b>61.8</b></span><i /></div>
          </div>

          <button className="ai-change-strip" onClick={() => setRightTab("AI")}><span className="spark">✦</span><b>3 个关键变化</b><span>Blackwell 交付提速</span><span>云厂商资本开支上修</span><span>供应链交期改善</span><em>查看来源 →</em></button>
        </section>

        <aside className="right-panel panel">
          <div className="right-tabs">{rightTabs.map((t) => <button key={t} className={rightTab === t ? "active" : ""} onClick={() => setRightTab(t)}>{t}</button>)}</div>
          <div className="right-content">
            {rightTab === "盘口" && <OrderBook price={selected.price} />}
            {rightTab === "逐笔" && <Trades price={selected.price} />}
            {rightTab === "资金" && <FlowPanel />}
            {rightTab === "资讯" && <NewsPanel symbol={selected.symbol} />}
            {rightTab === "AI" && <AIPanel answer={answer} />}
          </div>
          <div className="order-ticket">
            <div className="order-tabs"><button className={side === "买入" ? "buy active" : ""} onClick={() => setSide("买入")}>买入</button><button className={side === "卖出" ? "sell active" : ""} onClick={() => setSide("卖出")}>卖出</button></div>
            <label><span>委托类型</span><button className="selectlike">市价单⌄</button></label>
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
        <div className="chat-context"><span className="spark">✦</span><p>{answer}</p><button onClick={() => setAnswer("已展开来源卡片：公司公告、电话会纪要、供应链渠道数据与行情异动被分别标注。")}>展开依据</button></div>
        <form onSubmit={submitChat}>
          <div className="chat-status"><span className="chat-orb" /> <b>Ask Argus</b><small>已连接当前工作区 · {selected.symbol} · {timeframe}</small></div>
          <input aria-label="向 Argus 输入指令" value={chat} onChange={(e) => setChat(e.target.value)} placeholder="直接说你要做什么，例如：NVIDIA 最近一个月为什么涨？" />
          <button type="button" className={listening ? "mic listening" : "mic"} onClick={() => { setListening(!listening); if (!listening) setChat("我离开以后发生了什么？"); }} aria-label="模拟语音输入">{listening ? "正在听" : "语音"}</button>
          <button className="send" type="submit">发送 ↑</button>
        </form>
      </section>
    </main>
  );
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

function AIPanel({ answer }: { answer: string }) {
  return <div className="ai-panel"><div className="ai-label">ARGUS BRIEF</div><h3>当前工作区摘要</h3><p>{answer}</p><ol><li><b>交付节奏</b><span>预期上修 · 高置信</span></li><li><b>资本开支</b><span>需求扩散 · 中高置信</span></li><li><b>估值位置</b><span>高于 5 年中枢 · 需跟踪</span></li></ol><button>查看 8 条来源</button></div>;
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
