import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Calculator,
  CheckCircle2,
  Clock,
  History,
  LineChart as LineChartIcon,
  Minus,
  Plus,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  BacktestSummary,
  PriceAlert,
  PriceBasisContext,
  TimeframeAnalysis,
  TimeframeKey,
  TriggeredAlert,
} from "../types/market";
import { TIMEFRAME_ORDER } from "../lib/marketApi";
import {
  convertDelta,
  convertPrice,
  formatRefPrice,
  formatThaiTime,
  getRefLabel,
} from "../lib/goldEngine";
import { LUXURY_EASE, Reveal, SectionHeader } from "./MotionPrimitives";

type WorkbenchTab = "chart" | "backtest" | "calculator" | "alerts";

interface LiveWorkbenchProps {
  selectedTf: TimeframeKey;
  onSelectTf: (tf: TimeframeKey) => void;
  analysis: TimeframeAnalysis | null;
  backtest: BacktestSummary | null;
  basisCtx: PriceBasisContext;
  liveRawPrice: number | null;
  threshold: number;
  onChangeThreshold: (val: number) => void;
  priceAlerts: PriceAlert[];
  onAddPriceAlert: (alert: Omit<PriceAlert, "id" | "active" | "createdAt">) => void;
  onRemovePriceAlert: (id: string) => void;
  alertHistory: TriggeredAlert[];
  onClearHistory: () => void;
  onOpenAlerts: (tab?: "monitor" | "telegram" | "webhook" | "sources") => void;
  onSendTestAlert: () => Promise<void>;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: {
      fullLabel: string;
      dispOpen: number;
      dispHigh: number;
      dispLow: number;
      dispClose: number;
      probUp: number;
      rsi: number | null;
      volume: number;
    };
  }>;
  isThb: boolean;
}

const RealChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload, isThb }) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  const fmt = (v: number) =>
    isThb
      ? `฿${Math.round(v).toLocaleString("en-US")}`
      : `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="rounded-xl border border-[#D8B25C]/30 bg-[#0D0F15]/96 px-3.5 py-2.5 text-xs shadow-2xl backdrop-blur-md">
      <div className="mb-1.5 font-mono text-[10.5px] text-[#9E998E]">{row.fullLabel} น.</div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono text-[11px] tabular-nums">
        <span className="text-[#9E998E]">เปิด (O)</span>
        <span className="text-right text-[#D6D1C6]">{fmt(row.dispOpen)}</span>
        <span className="text-[#9E998E]">สูง (H)</span>
        <span className="text-right text-[#34D89D]">{fmt(row.dispHigh)}</span>
        <span className="text-[#9E998E]">ต่ำ (L)</span>
        <span className="text-right text-[#F06F7A]">{fmt(row.dispLow)}</span>
        <span className="text-[#E7C97A]">ปิด (C)</span>
        <span className="text-right font-bold text-[#F5F3ED]">{fmt(row.dispClose)}</span>
      </div>
      <div className="mt-2 space-y-0.5 border-t border-white/[0.08] pt-1.5 font-mono text-[11px] tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-[#34D89D]">โอกาสขึ้น</span>
          <span className="font-semibold text-[#34D89D]">{row.probUp.toFixed(1)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#F06F7A]">โอกาสลง</span>
          <span className="font-semibold text-[#F06F7A]">{(100 - row.probUp).toFixed(1)}%</span>
        </div>
        {row.rsi !== null && (
          <div className="flex justify-between gap-4">
            <span className="text-[#9E998E]">RSI (14)</span>
            <span className="text-[#F5F3ED]">{row.rsi.toFixed(1)}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const LiveWorkbench: React.FC<LiveWorkbenchProps> = ({
  selectedTf,
  onSelectTf,
  analysis,
  backtest,
  basisCtx,
  liveRawPrice,
  threshold,
  onChangeThreshold,
  priceAlerts,
  onAddPriceAlert,
  onRemovePriceAlert,
  alertHistory,
  onClearHistory,
  onOpenAlerts,
  onSendTestAlert,
}) => {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>("chart");
  const [barCount, setBarCount] = useState<40 | 80 | 120>(80);
  const [showEma, setShowEma] = useState(true);
  const [showLevels, setShowLevels] = useState(true);

  // Position size calculator state
  const [balanceUsd, setBalanceUsd] = useState<string>("1000");
  const [riskPct, setRiskPct] = useState<string>("1");
  const [calcDirection, setCalcDirection] = useState<"auto" | "up" | "down">("auto");
  const [customSlDistUsd, setCustomSlDistUsd] = useState<string>("");

  // Custom price alert form state
  const [alertCond, setAlertCond] = useState<"above" | "below">("above");
  const [alertTarget, setAlertTarget] = useState<string>("");
  const [alertNote, setAlertNote] = useState<string>("");
  const [alertErr, setAlertErr] = useState<string>("");

  const isThb = basisCtx.refMode === "thb";
  const currentDispPrice = liveRawPrice ? convertPrice(liveRawPrice, basisCtx) : null;

  // Convert real series into selected reference mode
  const chartData = useMemo(() => {
    if (!analysis) return [];
    return analysis.series.slice(-barCount).map((p) => ({
      ...p,
      dispOpen: convertPrice(p.open, basisCtx),
      dispHigh: convertPrice(p.high, basisCtx),
      dispLow: convertPrice(p.low, basisCtx),
      dispClose: convertPrice(p.close, basisCtx),
      dispEma21: p.ema21 !== null ? convertPrice(p.ema21, basisCtx) : null,
      dispEma50: p.ema50 !== null ? convertPrice(p.ema50, basisCtx) : null,
    }));
  }, [analysis, barCount, basisCtx]);

  const priceDomain = useMemo(() => {
    if (chartData.length === 0) return [0, 100];
    let min = Infinity;
    let max = -Infinity;
    for (const d of chartData) {
      if (d.dispClose < min) min = d.dispClose;
      if (d.dispClose > max) max = d.dispClose;
      if (showEma && d.dispEma50 !== null) {
        if (d.dispEma50 < min) min = d.dispEma50;
        if (d.dispEma50 > max) max = d.dispEma50;
      }
    }
    if (showLevels && analysis && analysis.direction !== "neutral") {
      const sl = convertPrice(analysis.sl, basisCtx);
      const tp1 = convertPrice(analysis.tp1, basisCtx);
      min = Math.min(min, sl, tp1);
      max = Math.max(max, sl, tp1);
    }
    const pad = Math.max((max - min) * 0.1, isThb ? 60 : 1.5);
    return [min - pad, max + pad];
  }, [chartData, showEma, showLevels, analysis, basisCtx, isThb]);

  // Position size math (1 standard XAU/USD lot = 100 troy oz; 0.01 lot = $1 per $1 move)
  const calcResult = useMemo(() => {
    const bal = Math.max(0, Number(balanceUsd) || 0);
    const rPct = Math.max(0.1, Math.min(25, Number(riskPct) || 0));
    const fx = basisCtx.usdThb ?? 34;
    const riskAmountUsd = bal * (rPct / 100);
    const defaultSlDist = analysis ? Math.abs(analysis.entry - analysis.sl) : 10;
    const slDistUsd =
      customSlDistUsd.trim() !== "" && Number(customSlDistUsd) > 0
        ? Number(customSlDistUsd)
        : defaultSlDist;
    const safeSl = Math.max(0.25, slDistUsd);
    const ozSize = riskAmountUsd / safeSl;
    const lots = ozSize / 100;
    const thaiBahtWeight = ozSize / 0.47295; // ~1 oz = 2.114 baht gold
    const tp1Dist = analysis ? Math.abs(analysis.tp1 - analysis.entry) : safeSl * 1.28;
    const tp2Dist = analysis ? Math.abs(analysis.tp2 - analysis.entry) : safeSl * 2.12;
    const dir: "up" | "down" =
      calcDirection === "auto"
        ? analysis?.direction === "down"
          ? "down"
          : "up"
        : calcDirection;
    const entryRaw = analysis?.entry ?? liveRawPrice ?? 0;
    const slRaw = dir === "up" ? entryRaw - safeSl : entryRaw + safeSl;
    const tp1Raw = dir === "up" ? entryRaw + tp1Dist : entryRaw - tp1Dist;
    const tp2Raw = dir === "up" ? entryRaw + tp2Dist : entryRaw - tp2Dist;

    return {
      fx,
      dir,
      riskAmountUsd,
      riskAmountThb: riskAmountUsd * fx,
      slDistUsd: safeSl,
      slDistThb: convertDelta(safeSl, { ...basisCtx, refMode: "thb" }),
      lots,
      ozSize,
      thaiBahtWeight,
      profit1Usd: ozSize * tp1Dist,
      profit2Usd: ozSize * tp2Dist,
      rr1: tp1Dist / safeSl,
      rr2: tp2Dist / safeSl,
      entryRaw,
      slRaw,
      tp1Raw,
      tp2Raw,
    };
  }, [balanceUsd, riskPct, customSlDistUsd, calcDirection, analysis, basisCtx, liveRawPrice]);

  const handleCreatePriceAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(alertTarget.replace(/,/g, ""));
    if (!Number.isFinite(num) || num <= 0) {
      setAlertErr("กรุณากรอกราคาเป้าหมายเป็นตัวเลขที่ถูกต้อง");
      return;
    }
    setAlertErr("");
    onAddPriceAlert({
      refMode: basisCtx.refMode,
      condition: alertCond,
      targetPrice: num,
      note: alertNote.trim(),
    });
    setAlertTarget("");
    setAlertNote("");
  };

  const tabs: { id: WorkbenchTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "chart", label: "กราฟ & แผนเทรดจริง", icon: <LineChartIcon className="h-4 w-4" /> },
    { id: "backtest", label: "Backtest จากแท่งจริง", icon: <History className="h-4 w-4" /> },
    { id: "calculator", label: "คำนวณ Lot & ความเสี่ยง", icon: <Calculator className="h-4 w-4" /> },
    {
      id: "alerts",
      label: "ตั้งเตือนราคา & ประวัติ",
      icon: <Bell className="h-4 w-4" />,
      badge: priceAlerts.filter((a) => a.active).length || undefined,
    },
  ];

  const accentStroke =
    analysis?.direction === "up"
      ? "#22C58B"
      : analysis?.direction === "down"
      ? "#E85D68"
      : "#D8B25C";

  const passesThreshold =
    analysis && analysis.direction !== "neutral" && analysis.dominantPct >= threshold;

  return (
    <section id="workbench" className="relative py-18 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
        <SectionHeader
          eyebrow="พื้นที่ทำงานเทรดทองคำจริง"
          title={
            <>
              กราฟจริง <span className="text-gold-gradient">Backtest จริง</span> และเครื่องมือคำนวณ Lot
            </>
          }
          description="ทุกแท่งเทียน ผลทดสอบย้อนหลัง ระยะ SL/TP และระบบตั้งเตือนราคาทำงานบนข้อมูลตลาดจริงทันทีโดยไม่ต้องสมัครสมาชิก"
        />

        {/* Tab Bar */}
        <Reveal delay={0.06} className="mt-10 flex justify-center">
          <div
            role="tablist"
            aria-label="เครื่องมือวิเคราะห์"
            className="inline-flex max-w-full flex-wrap justify-center gap-1 rounded-2xl border border-white/[0.09] bg-[#0D0F14]/95 p-1.5"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors sm:px-4.5 sm:text-sm ${
                    active ? "text-[#0A0B0E]" : "text-[#B8B3A7] hover:text-[#F5F3ED]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="wb-tab-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-b from-[#F0D791] to-[#D8B25C]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          active ? "bg-[#0A0B0E]/20 text-[#0A0B0E]" : "bg-[#D8B25C]/20 text-[#F3DFA6]"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Main Workbench Frame */}
        <Reveal delay={0.12} className="mt-7">
          <div className="glass-vault overflow-hidden rounded-[28px] border border-white/[0.1]">
            {/* Chrome Bar with Timeframe switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0B0D12]/85 px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#22C58B] animate-live-dot" />
                <span className="font-mono text-xs font-semibold text-[#E7C97A]">
                  {getRefLabel(basisCtx.refMode)}
                </span>
                <span className="text-white/15">|</span>
                <span className="font-mono text-xs text-[#A8A397]">
                  {analysis ? `${analysis.candleCount} แท่งจริง` : "กำลังโหลด..."}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-[#080A0E] p-1">
                {TIMEFRAME_ORDER.map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => onSelectTf(tf)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                      selectedTf === tf
                        ? "bg-[#D8B25C] text-[#0A0B0E]"
                        : "text-[#A8A397] hover:text-[#F5F3ED]"
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-6 lg:p-8">
              <AnimatePresence mode="wait">
                {/* TAB 1: REAL CHART & TRADE PLAN */}
                {activeTab === "chart" && (
                  <motion.div
                    key="wb-chart"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.26, ease: LUXURY_EASE }}
                    className="grid gap-6 lg:grid-cols-12"
                  >
                    <div className="min-w-0 lg:col-span-8">
                      {/* Chart Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {([40, 80, 120] as const).map((cnt) => (
                            <button
                              key={cnt}
                              type="button"
                              onClick={() => setBarCount(cnt)}
                              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                                barCount === cnt
                                  ? "border-[#D8B25C]/50 bg-[#D8B25C]/14 text-[#F3DFA6]"
                                  : "border-white/[0.08] bg-white/[0.02] text-[#A8A397] hover:text-[#F5F3ED]"
                              }`}
                            >
                              {cnt} แท่ง
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setShowEma((v) => !v)}
                            className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                              showEma
                                ? "border-sky-400/40 bg-sky-400/12 text-sky-200"
                                : "border-white/[0.08] text-[#8E897E]"
                            }`}
                          >
                            EMA 21/50
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowLevels((v) => !v)}
                            className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                              showLevels
                                ? "border-[#22C58B]/40 bg-[#22C58B]/12 text-[#9EE8C8]"
                                : "border-white/[0.08] text-[#8E897E]"
                            }`}
                          >
                            เส้น TP / SL
                          </button>
                        </div>

                        {analysis && (
                          <span className="font-mono text-[11px] text-[#9E998E]">
                            แท่งล่าสุด: {formatThaiTime(analysis.lastCandleTime, "full")} น.
                          </span>
                        )}
                      </div>

                      {/* Real Recharts Synchronized Price + Probability */}
                      <div className="mt-4 rounded-2xl border border-white/[0.07] bg-[#080A0E] p-3 sm:p-4">
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#9E998E]">
                          <div className="flex flex-wrap items-center gap-3.5">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: accentStroke }}
                              />
                              ราคาปิดจริง
                            </span>
                            {showEma && (
                              <>
                                <span className="inline-flex items-center gap-1.5">
                                  <span className="h-0.5 w-3 bg-sky-400" />
                                  EMA 21
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                  <span className="h-0.5 w-3 bg-violet-400" />
                                  EMA 50
                                </span>
                              </>
                            )}
                            <span className="inline-flex items-center gap-1.5">
                              <span className="h-0.5 w-3 bg-[#E7C97A]" />
                              โอกาสขึ้น (%)
                            </span>
                          </div>
                        </div>

                        <div className="h-[290px] w-full min-w-0 sm:h-[340px]">
                          {chartData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <ComposedChart
                                data={chartData}
                                margin={{ top: 10, right: 2, left: 0, bottom: 0 }}
                              >
                                <defs>
                                  <linearGradient id="realPriceGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={accentStroke} stopOpacity={0.26} />
                                    <stop offset="95%" stopColor={accentStroke} stopOpacity={0.01} />
                                  </linearGradient>
                                </defs>
                                <CartesianGrid
                                  stroke="rgba(255,255,255,0.045)"
                                  strokeDasharray="3 3"
                                  vertical={false}
                                />
                                <XAxis
                                  dataKey="label"
                                  minTickGap={28}
                                  tick={{ fontSize: 10.5, fill: "#8E897E" }}
                                  axisLine={false}
                                  tickLine={false}
                                />
                                <YAxis
                                  yAxisId="price"
                                  width={isThb ? 58 : 54}
                                  domain={priceDomain}
                                  tick={{ fontSize: 10.5, fill: "#8E897E" }}
                                  axisLine={false}
                                  tickLine={false}
                                  tickFormatter={(v: number) =>
                                    isThb ? `${Math.round(v).toLocaleString("en-US")}` : `$${v.toFixed(0)}`
                                  }
                                />
                                <YAxis
                                  yAxisId="prob"
                                  orientation="right"
                                  width={38}
                                  domain={[0, 100]}
                                  tick={{ fontSize: 10.5, fill: "#B5A57E" }}
                                  axisLine={false}
                                  tickLine={false}
                                  tickFormatter={(v: number) => `${v}%`}
                                />
                                <Tooltip content={<RealChartTooltip isThb={isThb} />} />

                                <ReferenceLine
                                  yAxisId="prob"
                                  y={threshold}
                                  stroke="#D8B25C"
                                  strokeDasharray="4 4"
                                  strokeOpacity={0.5}
                                />
                                <ReferenceLine
                                  yAxisId="prob"
                                  y={100 - threshold}
                                  stroke="#E85D68"
                                  strokeDasharray="4 4"
                                  strokeOpacity={0.35}
                                />

                                {showLevels && analysis && analysis.direction !== "neutral" && (
                                  <>
                                    <ReferenceLine
                                      yAxisId="price"
                                      y={convertPrice(analysis.tp1, basisCtx)}
                                      stroke="#22C58B"
                                      strokeDasharray="3 3"
                                      strokeOpacity={0.75}
                                      label={{
                                        value: "TP1",
                                        position: "insideTopLeft",
                                        fill: "#34D89D",
                                        fontSize: 10,
                                      }}
                                    />
                                    <ReferenceLine
                                      yAxisId="price"
                                      y={convertPrice(analysis.sl, basisCtx)}
                                      stroke="#E85D68"
                                      strokeDasharray="3 3"
                                      strokeOpacity={0.75}
                                      label={{
                                        value: "SL",
                                        position: "insideBottomLeft",
                                        fill: "#F06F7A",
                                        fontSize: 10,
                                      }}
                                    />
                                  </>
                                )}

                                <Area
                                  yAxisId="price"
                                  type="monotone"
                                  dataKey="dispClose"
                                  stroke={accentStroke}
                                  strokeWidth={2}
                                  fill="url(#realPriceGrad)"
                                  isAnimationActive={false}
                                />
                                {showEma && (
                                  <>
                                    <Line
                                      yAxisId="price"
                                      type="monotone"
                                      dataKey="dispEma21"
                                      stroke="#38BDF8"
                                      strokeWidth={1.3}
                                      dot={false}
                                      connectNulls
                                      isAnimationActive={false}
                                    />
                                    <Line
                                      yAxisId="price"
                                      type="monotone"
                                      dataKey="dispEma50"
                                      stroke="#A78BFA"
                                      strokeWidth={1.3}
                                      dot={false}
                                      connectNulls
                                      isAnimationActive={false}
                                    />
                                  </>
                                )}
                                <Line
                                  yAxisId="prob"
                                  type="monotone"
                                  dataKey="probUp"
                                  stroke="#E7C97A"
                                  strokeWidth={1.6}
                                  strokeOpacity={0.85}
                                  dot={false}
                                  isAnimationActive={false}
                                />
                              </ComposedChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-[#8E897E]">
                              กำลังโหลดแท่งเทียนจริง...
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Real ATR Trade Plan & Live Threshold */}
                    <div className="flex flex-col justify-between gap-4 lg:col-span-4">
                      <div className="rounded-2xl border border-white/[0.08] bg-[#0B0D12]/85 p-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#E7C97A]">
                            แผนเทรดอ้างอิง ATR ({selectedTf})
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                              passesThreshold
                                ? analysis.direction === "up"
                                  ? "bg-[#22C58B]/14 text-[#34D89D]"
                                  : "bg-[#E85D68]/14 text-[#F06F7A]"
                                : "bg-white/[0.07] text-[#C2BDB2]"
                            }`}
                          >
                            {passesThreshold ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                ผ่านเกณฑ์แจ้งเตือน
                              </>
                            ) : (
                              <>
                                <Minus className="h-3 w-3" />
                                ยังไม่ถึงเกณฑ์
                              </>
                            )}
                          </span>
                        </div>

                        {analysis ? (
                          <>
                            <div className="mt-4 grid grid-cols-2 gap-2.5">
                              <div className="rounded-xl border border-[#22C58B]/20 bg-[#22C58B]/[0.07] p-3">
                                <div className="text-[11px] text-[#34D89D]">โอกาสขึ้น</div>
                                <div className="mt-0.5 font-mono text-2xl font-bold text-[#F5F3ED] tabular-nums">
                                  {analysis.upPct.toFixed(1)}%
                                </div>
                              </div>
                              <div className="rounded-xl border border-[#E85D68]/20 bg-[#E85D68]/[0.07] p-3">
                                <div className="text-[11px] text-[#F06F7A]">โอกาสลง</div>
                                <div className="mt-0.5 font-mono text-2xl font-bold text-[#F5F3ED] tabular-nums">
                                  {analysis.downPct.toFixed(1)}%
                                </div>
                              </div>
                            </div>

                            <div className="mt-4 space-y-2.5 border-t border-white/[0.07] pt-4 text-xs">
                              <div className="flex justify-between">
                                <span className="text-[#9E998E]">ฝั่งที่โน้มเอียง</span>
                                <span
                                  className={`font-semibold ${
                                    analysis.direction === "up"
                                      ? "text-[#34D89D]"
                                      : analysis.direction === "down"
                                      ? "text-[#F06F7A]"
                                      : "text-[#F0D791]"
                                  }`}
                                >
                                  {analysis.direction === "up"
                                    ? "ฝั่งซื้อ (Buy / Long)"
                                    : analysis.direction === "down"
                                    ? "ฝั่งขาย (Sell / Short)"
                                    : "เป็นกลาง — รอดูท่าที"}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#9E998E]">ราคาปัจจุบัน (Entry)</span>
                                <span className="font-mono font-semibold text-[#F5F3ED] tabular-nums">
                                  {formatRefPrice(analysis.entry, basisCtx)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#9E998E]">จุด SL (1.25×ATR)</span>
                                <span className="font-mono font-semibold text-[#F06F7A] tabular-nums">
                                  {formatRefPrice(analysis.sl, basisCtx)} (-{analysis.slPct.toFixed(2)}%)
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#9E998E]">เป้า TP1 (1.6×ATR)</span>
                                <span className="font-mono font-semibold text-[#34D89D] tabular-nums">
                                  {formatRefPrice(analysis.tp1, basisCtx)} (R:R 1:{analysis.rr1})
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#9E998E]">เป้า TP2 (2.65×ATR)</span>
                                <span className="font-mono font-semibold text-[#34D89D] tabular-nums">
                                  {formatRefPrice(analysis.tp2, basisCtx)} (R:R 1:{analysis.rr2})
                                </span>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="mt-6 h-40 animate-pulse rounded-xl bg-white/[0.04]" />
                        )}
                      </div>

                      {/* Real Live Threshold Slider (syncs with Auto-Monitor & Backtest!) */}
                      <div className="rounded-2xl border border-[#D8B25C]/24 bg-[#D8B25C]/[0.05] p-5">
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="live-threshold-slider"
                            className="text-xs font-semibold text-[#F0D791]"
                          >
                            เกณฑ์เปอร์เซ็นต์แจ้งเตือนจริง
                          </label>
                          <span className="rounded-lg bg-[#D8B25C]/18 px-2.5 py-0.5 font-mono text-sm font-bold text-[#F5F3ED] tabular-nums">
                            ≥ {threshold}%
                          </span>
                        </div>
                        <input
                          id="live-threshold-slider"
                          type="range"
                          min={55}
                          max={80}
                          step={1}
                          value={threshold}
                          onChange={(e) => onChangeThreshold(Number(e.target.value))}
                          className="gold-slider mt-3.5"
                          style={{
                            background: `linear-gradient(to right, #D8B25C 0%, #E7C97A ${
                              ((threshold - 55) / 25) * 100
                            }%, rgba(255,255,255,0.12) ${
                              ((threshold - 55) / 25) * 100
                            }%, rgba(255,255,255,0.12) 100%)`,
                          }}
                        />
                        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#9E998E]">
                          <span>55% (ไว)</span>
                          <span>68% (สมดุล)</span>
                          <span>80% (คัดเข้ม)</span>
                        </div>

                        {backtest && (
                          <div className="mt-3.5 grid grid-cols-2 gap-2.5 border-t border-white/[0.08] pt-3 text-xs">
                            <div>
                              <div className="text-[10px] text-[#A8A397]">สัญญาณจริงใน {backtest.barsTested} แท่ง</div>
                              <div className="mt-0.5 font-mono font-bold text-[#F5F3ED] tabular-nums">
                                {backtest.totalSignals} ครั้ง
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-[#A8A397]">Win Rate จริง (ไม่รวมค้าง)</div>
                              <div className="mt-0.5 font-mono font-bold text-[#E7C97A] tabular-nums">
                                {backtest.wins + backtest.losses > 0
                                  ? `${backtest.winRatePct.toFixed(1)}%`
                                  : "ไม่มีรอบปิด"}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* TAB 2: REAL ZERO-LOOKAHEAD WALK-FORWARD BACKTEST */}
                {activeTab === "backtest" && (
                  <motion.div
                    key="wb-backtest"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.26, ease: LUXURY_EASE }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-bold text-[#F5F3ED]">
                          ผลทดสอบย้อนหลังจริงแบบ Walk-Forward ({selectedTf} • เกณฑ์ ≥ {threshold}%)
                        </h3>
                        <p className="mt-1 text-xs leading-[1.6] text-[#A8A397] sm:text-sm">
                          คำนวณสดจากแท่งเทียนปิดจริง{" "}
                          {backtest
                            ? `${formatThaiTime(backtest.fromTime, "full")} ถึง ${formatThaiTime(
                                backtest.toTime,
                                "full"
                              )} น. (${backtest.barsTested} แท่ง)`
                            : ""}{" "}
                          โดยไม่มองอนาคต (Zero Look-Ahead) — หากแท่งเดียวกันแตะทั้ง SL และ TP1 จะนับแพ้ SL ก่อน
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#A8A397]">ปรับเกณฑ์:</span>
                        {[58, 64, 68, 72, 76].map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => onChangeThreshold(v)}
                            className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${
                              threshold === v
                                ? "border-[#D8B25C]/60 bg-[#D8B25C]/18 text-[#F3DFA6]"
                                : "border-white/10 bg-white/[0.03] text-[#A8A397] hover:text-[#F5F3ED]"
                            }`}
                          >
                            {v}%
                          </button>
                        ))}
                      </div>
                    </div>

                    {backtest && (
                      <>
                        {/* Summary KPI Strip */}
                        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0D12]/80 p-4">
                            <div className="text-[11px] text-[#9E998E]">สัญญาณทั้งหมด</div>
                            <div className="mt-1 font-mono text-2xl font-bold text-[#F5F3ED] tabular-nums">
                              {backtest.totalSignals}
                            </div>
                          </div>
                          <div className="rounded-2xl border border-[#22C58B]/20 bg-[#22C58B]/[0.05] p-4">
                            <div className="text-[11px] text-[#9EE8C8]">ชนะ / แพ้ / หมดเวลา</div>
                            <div className="mt-1 font-mono text-xl font-bold text-[#F5F3ED] tabular-nums">
                              <span className="text-[#34D89D]">{backtest.wins}</span> /{" "}
                              <span className="text-[#F06F7A]">{backtest.losses}</span> /{" "}
                              <span className="text-[#C6C1B6]">{backtest.timeouts}</span>
                            </div>
                          </div>
                          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0D12]/80 p-4">
                            <div className="text-[11px] text-[#9E998E]">Win Rate (TP vs SL)</div>
                            <div className="mt-1 font-mono text-2xl font-bold text-[#E7C97A] tabular-nums">
                              {backtest.wins + backtest.losses > 0
                                ? `${backtest.winRatePct.toFixed(1)}%`
                                : "—"}
                            </div>
                          </div>
                          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0D12]/80 p-4">
                            <div className="text-[11px] text-[#9E998E]">ผลรวมสุทธิ (R)</div>
                            <div
                              className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                                backtest.netR >= 0 ? "text-[#34D89D]" : "text-[#F06F7A]"
                              }`}
                            >
                              {backtest.netR >= 0 ? "+" : ""}
                              {backtest.netR.toFixed(2)}R
                            </div>
                          </div>
                          <div className="col-span-2 rounded-2xl border border-white/[0.08] bg-[#0B0D12]/80 p-4 sm:col-span-1">
                            <div className="text-[11px] text-[#9E998E]">Profit Factor</div>
                            <div className="mt-1 font-mono text-2xl font-bold text-[#F5F3ED] tabular-nums">
                              {backtest.profitFactor === null
                                ? "—"
                                : backtest.profitFactor >= 99
                                ? "∞"
                                : backtest.profitFactor.toFixed(2)}
                            </div>
                          </div>
                        </div>

                        {/* Trades Table */}
                        {backtest.trades.length === 0 ? (
                          <div className="mt-5 rounded-2xl border border-white/[0.07] bg-[#0A0C10]/75 p-8 text-center text-sm text-[#A8A397]">
                            ในช่วง {backtest.barsTested} แท่งล่าสุดของ {selectedTf} ไม่มีสัญญาณที่เปอร์เซ็นต์สูงถึง ≥{" "}
                            <span className="font-mono text-[#F0D791]">{threshold}%</span> — ลองลดเกณฑ์ลงเล็กน้อยหรือสลับไทม์เฟรม
                          </div>
                        ) : (
                          <div className="mt-5 max-h-[380px] overflow-auto rounded-2xl border border-white/[0.08] bg-[#0A0C10]/85">
                            <table className="w-full min-w-[720px] text-left text-xs">
                              <thead className="sticky top-0 border-b border-white/[0.08] bg-[#0E1118] text-[10.5px] uppercase tracking-[0.05em] text-[#9E998E]">
                                <tr>
                                  <th className="px-4 py-3 font-medium">เวลาเกิดสัญญาณ (ICT)</th>
                                  <th className="px-4 py-3 font-medium">ประเมิน</th>
                                  <th className="px-4 py-3 font-medium">ราคาเข้า</th>
                                  <th className="px-4 py-3 font-medium">SL / TP1</th>
                                  <th className="px-4 py-3 font-medium">ราคาออก</th>
                                  <th className="px-4 py-3 font-medium">ถือ</th>
                                  <th className="px-4 py-3 font-medium">ผล (R)</th>
                                  <th className="px-4 py-3 text-right font-medium">สถานะ</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/[0.06] font-mono tabular-nums">
                                {backtest.trades.map((tr) => {
                                  const up = tr.direction === "up";
                                  return (
                                    <tr key={tr.id} className="hover:bg-white/[0.025]">
                                      <td className="px-4 py-3 text-[#C6C1B6]">
                                        {formatThaiTime(tr.entryTime, "full")}
                                      </td>
                                      <td className="px-4 py-3">
                                        <span
                                          className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 font-semibold ${
                                            up
                                              ? "bg-[#22C58B]/12 text-[#34D89D]"
                                              : "bg-[#E85D68]/12 text-[#F06F7A]"
                                          }`}
                                        >
                                          {up ? (
                                            <ArrowUpRight className="h-3.5 w-3.5" />
                                          ) : (
                                            <ArrowDownRight className="h-3.5 w-3.5" />
                                          )}
                                          {up ? "ขึ้น" : "ลง"} {tr.predictedPct.toFixed(1)}%
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 text-[#F5F3ED]">
                                        {formatRefPrice(tr.entryPrice, basisCtx)}
                                      </td>
                                      <td className="px-4 py-3 text-[11px]">
                                        <span className="text-[#F06F7A]">
                                          {formatRefPrice(tr.slPrice, basisCtx, true)}
                                        </span>{" "}
                                        /{" "}
                                        <span className="text-[#34D89D]">
                                          {formatRefPrice(tr.tp1Price, basisCtx, true)}
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 text-[#D6D1C6]">
                                        {formatRefPrice(tr.exitPrice, basisCtx)}
                                      </td>
                                      <td className="px-4 py-3 text-[#9E998E]">{tr.barsHeld} แท่ง</td>
                                      <td
                                        className={`px-4 py-3 font-semibold ${
                                          tr.rMultiple >= 0 ? "text-[#34D89D]" : "text-[#F06F7A]"
                                        }`}
                                      >
                                        {tr.rMultiple >= 0 ? "+" : ""}
                                        {tr.rMultiple.toFixed(2)}R
                                      </td>
                                      <td className="px-4 py-3 text-right font-sans">
                                        {tr.outcome === "win" && (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-[#22C58B]/14 px-2.5 py-0.5 text-[11px] font-semibold text-[#34D89D]">
                                            <CheckCircle2 className="h-3 w-3" />
                                            ถึง TP1
                                          </span>
                                        )}
                                        {tr.outcome === "loss" && (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E85D68]/14 px-2.5 py-0.5 text-[11px] font-semibold text-[#F06F7A]">
                                            <XCircle className="h-3 w-3" />
                                            แตะ SL
                                          </span>
                                        )}
                                        {tr.outcome === "timeout" && (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[11px] font-medium text-[#C6C1B6]">
                                            <Clock className="h-3 w-3" />
                                            ครบ {backtest.lookaheadBars} แท่ง
                                          </span>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </>
                    )}
                  </motion.div>
                )}

                {/* TAB 3: REAL GOLD POSITION SIZE & RISK CALCULATOR */}
                {activeTab === "calculator" && (
                  <motion.div
                    key="wb-calc"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.26, ease: LUXURY_EASE }}
                    className="grid gap-6 lg:grid-cols-12"
                  >
                    <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0B0D12]/80 p-5 sm:p-6 lg:col-span-5">
                      <div>
                        <h3 className="text-lg font-bold text-[#F5F3ED]">
                          คำนวณขนาดไม้ (Lot Size) ทองคำจริง
                        </h3>
                        <p className="mt-1 text-xs text-[#A8A397]">
                          ซิงก์ระยะ SL/TP อัตโนมัติจาก ATR จริงของ {selectedTf} (1.00 Lot XAU/USD = 100 ออนซ์)
                        </p>
                      </div>

                      <div>
                        <label htmlFor="calc-bal" className="mb-1.5 block text-xs font-medium text-[#D6D1C6]">
                          เงินทุนในพอร์ต (USD $)
                        </label>
                        <input
                          id="calc-bal"
                          type="number"
                          min={1}
                          value={balanceUsd}
                          onChange={(e) => setBalanceUsd(e.target.value)}
                          className="w-full rounded-xl border border-white/12 bg-[#080A0E] px-3.5 py-2.5 font-mono text-sm text-[#F5F3ED] focus:border-[#D8B25C]/60"
                        />
                        <div className="mt-1 font-mono text-[10.5px] text-[#8E897E]">
                          ≈ ฿{Math.round((Number(balanceUsd) || 0) * calcResult.fx).toLocaleString("en-US")}{" "}
                          (เรทจริง {calcResult.fx.toFixed(2)})
                        </div>
                      </div>

                      <div>
                        <label htmlFor="calc-risk" className="mb-1.5 block text-xs font-medium text-[#D6D1C6]">
                          ความเสี่ยงสูงสุดต่อไม้ (%)
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="calc-risk"
                            type="number"
                            step="0.25"
                            min={0.1}
                            max={25}
                            value={riskPct}
                            onChange={(e) => setRiskPct(e.target.value)}
                            className="w-full rounded-xl border border-white/12 bg-[#080A0E] px-3.5 py-2.5 font-mono text-sm text-[#F5F3ED] focus:border-[#D8B25C]/60"
                          />
                          {["0.5", "1", "2"].map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setRiskPct(p)}
                              className={`cursor-pointer rounded-xl border px-3 font-mono text-xs font-semibold ${
                                riskPct === p
                                  ? "border-[#D8B25C]/60 bg-[#D8B25C]/15 text-[#F3DFA6]"
                                  : "border-white/10 bg-white/[0.03] text-[#B8B3A7]"
                              }`}
                            >
                              {p}%
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="calc-sl" className="mb-1.5 block text-xs font-medium text-[#D6D1C6]">
                          ระยะ SL (ดอลลาร์ / ออนซ์) — เว้นว่างเพื่อใช้ 1.25×ATR จริง
                        </label>
                        <input
                          id="calc-sl"
                          type="number"
                          step="0.5"
                          min={0.5}
                          placeholder={
                            analysis
                              ? `อัตโนมัติ: $${Math.abs(analysis.entry - analysis.sl).toFixed(2)}`
                              : "10.00"
                          }
                          value={customSlDistUsd}
                          onChange={(e) => setCustomSlDistUsd(e.target.value)}
                          className="w-full rounded-xl border border-white/12 bg-[#080A0E] px-3.5 py-2.5 font-mono text-sm text-[#F5F3ED] placeholder:text-[#7E796F] focus:border-[#D8B25C]/60"
                        />
                      </div>

                      <div>
                        <span className="mb-1.5 block text-xs font-medium text-[#D6D1C6]">ทิศทางไม้</span>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: "auto" as const, label: "ตามบอท" },
                            { id: "up" as const, label: "Buy / ขึ้น" },
                            { id: "down" as const, label: "Sell / ลง" },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setCalcDirection(opt.id)}
                              className={`cursor-pointer rounded-xl border py-2 text-xs font-semibold ${
                                calcDirection === opt.id
                                  ? "border-[#D8B25C]/60 bg-[#D8B25C]/15 text-[#F3DFA6]"
                                  : "border-white/10 bg-white/[0.03] text-[#B8B3A7]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4 lg:col-span-7">
                      <div className="glass-vault-gold rounded-2xl p-6">
                        <div className="text-xs font-semibold text-[#F0D791]">
                          ขนาดไม้ที่แนะนำเพื่อคุมความเสี่ยงไม่เกิน {riskPct}%
                        </div>
                        <div className="mt-4 grid gap-4 sm:grid-cols-3">
                          <div>
                            <div className="text-[11px] text-[#C8C3B8]">XAU/USD (MT4/MT5)</div>
                            <div className="mt-1 font-mono text-3xl font-bold text-[#F5F3ED] tabular-nums">
                              {calcResult.lots.toFixed(2)}
                              <span className="ml-1 text-sm font-medium text-[#D8B25C]">Lot</span>
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[#C8C3B8]">PAXG / Spot ทอง</div>
                            <div className="mt-1 font-mono text-2xl font-bold text-[#F5F3ED] tabular-nums">
                              {calcResult.ozSize.toFixed(3)}
                              <span className="ml-1 text-xs font-medium text-[#A8A397]">oz</span>
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[#C8C3B8]">เทียบทองแท่ง 96.5%</div>
                            <div className="mt-1 font-mono text-2xl font-bold text-[#F5F3ED] tabular-nums">
                              {calcResult.thaiBahtWeight.toFixed(2)}
                              <span className="ml-1 text-xs font-medium text-[#A8A397]">บาท</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="rounded-2xl border border-[#E85D68]/25 bg-[#E85D68]/[0.06] p-4">
                          <div className="text-[11px] text-[#F06F7A]">ขาดทุนสูงสุด (SL)</div>
                          <div className="mt-1 font-mono text-xl font-bold text-[#F5F3ED] tabular-nums">
                            -${calcResult.riskAmountUsd.toFixed(2)}
                          </div>
                          <div className="font-mono text-[11px] text-[#C6C1B6] tabular-nums">
                            ≈ -฿{Math.round(calcResult.riskAmountThb).toLocaleString("en-US")}
                          </div>
                          <div className="mt-2 border-t border-white/[0.07] pt-2 font-mono text-[11px] text-[#F06F7A]">
                            SL: {formatRefPrice(calcResult.slRaw, basisCtx)}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-[#22C58B]/20 bg-[#22C58B]/[0.05] p-4">
                          <div className="text-[11px] text-[#34D89D]">
                            กำไรคาดที่ TP1 (1:{calcResult.rr1.toFixed(1)})
                          </div>
                          <div className="mt-1 font-mono text-xl font-bold text-[#F5F3ED] tabular-nums">
                            +${calcResult.profit1Usd.toFixed(2)}
                          </div>
                          <div className="font-mono text-[11px] text-[#C6C1B6] tabular-nums">
                            ≈ +฿{Math.round(calcResult.profit1Usd * calcResult.fx).toLocaleString("en-US")}
                          </div>
                          <div className="mt-2 border-t border-white/[0.07] pt-2 font-mono text-[11px] text-[#34D89D]">
                            TP1: {formatRefPrice(calcResult.tp1Raw, basisCtx)}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-[#22C58B]/25 bg-[#22C58B]/[0.08] p-4">
                          <div className="text-[11px] text-[#34D89D]">
                            กำไรคาดที่ TP2 (1:{calcResult.rr2.toFixed(1)})
                          </div>
                          <div className="mt-1 font-mono text-xl font-bold text-[#F5F3ED] tabular-nums">
                            +${calcResult.profit2Usd.toFixed(2)}
                          </div>
                          <div className="font-mono text-[11px] text-[#C6C1B6] tabular-nums">
                            ≈ +฿{Math.round(calcResult.profit2Usd * calcResult.fx).toLocaleString("en-US")}
                          </div>
                          <div className="mt-2 border-t border-white/[0.07] pt-2 font-mono text-[11px] text-[#34D89D]">
                            TP2: {formatRefPrice(calcResult.tp2Raw, basisCtx)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* TAB 4: REAL CUSTOM PRICE ALERTS & TRIGGER HISTORY */}
                {activeTab === "alerts" && (
                  <motion.div
                    key="wb-alerts"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.26, ease: LUXURY_EASE }}
                    className="grid gap-6 lg:grid-cols-12"
                  >
                    {/* Create & list price alerts */}
                    <div className="space-y-4 lg:col-span-5">
                      <form
                        onSubmit={handleCreatePriceAlert}
                        className="rounded-2xl border border-white/[0.08] bg-[#0B0D12]/80 p-5"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-bold text-[#F5F3ED]">
                            ตั้งเตือนราคาเป้าหมายจริง
                          </h3>
                          <span className="font-mono text-[10.5px] text-[#E7C97A]">
                            {getRefLabel(basisCtx.refMode)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#A8A397]">
                          ระบบเช็กกับราคาสดทุก Tick และส่งเสียง + แจ้งเตือนเว็บ + Telegram/Webhook ทันทีที่แตะ
                        </p>

                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setAlertCond("above")}
                            className={`cursor-pointer rounded-xl border py-2 text-xs font-semibold ${
                              alertCond === "above"
                                ? "border-[#22C58B]/50 bg-[#22C58B]/14 text-[#34D89D]"
                                : "border-white/10 bg-white/[0.03] text-[#B8B3A7]"
                            }`}
                          >
                            ราคาขึ้นถึง (≥)
                          </button>
                          <button
                            type="button"
                            onClick={() => setAlertCond("below")}
                            className={`cursor-pointer rounded-xl border py-2 text-xs font-semibold ${
                              alertCond === "below"
                                ? "border-[#E85D68]/50 bg-[#E85D68]/14 text-[#F06F7A]"
                                : "border-white/10 bg-white/[0.03] text-[#B8B3A7]"
                            }`}
                          >
                            ราคาลงถึง (≤)
                          </button>
                        </div>

                        <div className="mt-3">
                          <input
                            type="number"
                            step={isThb ? "50" : "0.5"}
                            value={alertTarget}
                            onChange={(e) => {
                              setAlertTarget(e.target.value);
                              if (alertErr) setAlertErr("");
                            }}
                            placeholder={
                              currentDispPrice
                                ? `ปัจจุบัน ${
                                    isThb
                                      ? Math.round(currentDispPrice)
                                      : currentDispPrice.toFixed(2)
                                  }`
                                : "กรอกราคาเป้าหมาย"
                            }
                            className="w-full rounded-xl border border-white/12 bg-[#080A0E] px-3.5 py-2.5 font-mono text-sm text-[#F5F3ED] placeholder:text-[#7E796F] focus:border-[#D8B25C]/60"
                          />
                        </div>

                        <div className="mt-2.5">
                          <input
                            type="text"
                            maxLength={60}
                            value={alertNote}
                            onChange={(e) => setAlertNote(e.target.value)}
                            placeholder="โน้ตสั้นๆ (ไม่บังคับ) เช่น แนวต้านสำคัญ"
                            className="w-full rounded-xl border border-white/12 bg-[#080A0E] px-3.5 py-2 text-xs text-[#F5F3ED] placeholder:text-[#7E796F] focus:border-[#D8B25C]/60"
                          />
                        </div>

                        {alertErr && <p className="mt-2 text-xs text-[#F06F7A]">{alertErr}</p>}

                        <button
                          type="submit"
                          className="btn-gold mt-3.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold sm:text-sm"
                        >
                          <Plus className="h-4 w-4" />
                          <span>เพิ่มการแจ้งเตือนราคา</span>
                        </button>
                      </form>

                      <div className="space-y-2">
                        {priceAlerts.length === 0 ? (
                          <div className="rounded-2xl border border-white/[0.06] bg-[#0A0C10]/60 p-4 text-center text-xs text-[#8E897E]">
                            ยังไม่มีการตั้งเตือนราคาเป้าหมาย
                          </div>
                        ) : (
                          priceAlerts.map((pa) => (
                            <div
                              key={pa.id}
                              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                                pa.active
                                  ? "border-white/[0.09] bg-[#0B0D12]/80"
                                  : "border-white/[0.04] bg-white/[0.015] opacity-60"
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 font-mono font-semibold">
                                  <span
                                    className={
                                      pa.condition === "above" ? "text-[#34D89D]" : "text-[#F06F7A]"
                                    }
                                  >
                                    {pa.condition === "above" ? "≥" : "≤"}{" "}
                                    {pa.refMode === "thb" ? "฿" : "$"}
                                    {pa.targetPrice.toLocaleString("en-US")}
                                  </span>
                                  <span className="text-[10px] text-[#9E998E]">
                                    {getRefLabel(pa.refMode)}
                                  </span>
                                  {!pa.active && (
                                    <span className="rounded bg-[#22C58B]/15 px-1.5 py-0.5 font-sans text-[10px] text-[#34D89D]">
                                      ทำงานแล้ว
                                    </span>
                                  )}
                                </div>
                                {pa.note && (
                                  <div className="mt-0.5 truncate text-[11px] text-[#A8A397]">
                                    {pa.note}
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemovePriceAlert(pa.id)}
                                aria-label="ลบการแจ้งเตือน"
                                className="cursor-pointer rounded-lg p-1.5 text-[#8E897E] hover:bg-white/[0.06] hover:text-[#F06F7A]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Real Triggered Alert History */}
                    <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0B0D12]/80 p-5 lg:col-span-7">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-base font-bold text-[#F5F3ED]">
                            ประวัติแจ้งเตือนจริง (บันทึกในเครื่องคุณ)
                          </h3>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenAlerts("telegram")}
                              className="cursor-pointer rounded-lg border border-[#D8B25C]/35 bg-[#D8B25C]/12 px-3 py-1.5 text-xs font-semibold text-[#F0D791] hover:bg-[#D8B25C]/20"
                            >
                              เชื่อม Telegram / Webhook
                            </button>
                            {alertHistory.length > 0 && (
                              <button
                                type="button"
                                onClick={onClearHistory}
                                className="cursor-pointer rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-[#A8A397] hover:text-[#F06F7A]"
                              >
                                ล้างประวัติ
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
                          {alertHistory.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-white/10 py-12 text-center text-xs text-[#9E998E]">
                              ยังไม่มีการแจ้งเตือนที่ถูกส่งออก
                              <br />
                              <button
                                type="button"
                                onClick={() => void onSendTestAlert()}
                                className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8B25C]/40 bg-[#D8B25C]/12 px-3.5 py-2 text-xs font-semibold text-[#F3DFA6] hover:bg-[#D8B25C]/22"
                              >
                                <Send className="h-3.5 w-3.5" />
                                ทดสอบส่งสัญญาณปัจจุบันตอนนี้
                              </button>
                            </div>
                          ) : (
                            alertHistory.map((item) => (
                              <div
                                key={item.id}
                                className="rounded-xl border border-white/[0.07] bg-[#080A0E] p-3.5 text-xs"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-semibold text-[#F5F3ED]">{item.title}</span>
                                  <span className="font-mono text-[10.5px] text-[#8E897E]">
                                    {formatThaiTime(item.timestamp, "clock")} น.
                                  </span>
                                </div>
                                <p className="mt-1 text-[#B8B3A7]">{item.detail}</p>
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                  {item.channelsSent.map((ch) => (
                                    <span
                                      key={ch}
                                      className="rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-[#E7C97A]"
                                    >
                                      ✓ {ch}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
