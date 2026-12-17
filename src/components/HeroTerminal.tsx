import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Clock,
  LineChart,
  Minus,
  RefreshCw,
  Send,
  Wifi,
  WifiOff,
} from "lucide-react";
import heroGoldImg from "../assets/hero-gold.jpg";
import {
  FeedHealth,
  MacroSnapshot,
  PriceBasisContext,
  PriceRefMode,
  SpotGoldSnapshot,
  ThaiGoldSnapshot,
  Ticker24h,
  TimeframeAnalysis,
  TimeframeKey,
} from "../types/market";
import { getExchangeDisplayName, TIMEFRAME_ORDER } from "../lib/marketApi";
import {
  formatRefDelta,
  formatRefPrice,
  formatThaiTime,
  getMarketSession,
  getRefLabel,
} from "../lib/goldEngine";
import { LUXURY_EASE } from "./MotionPrimitives";

interface HeroTerminalProps {
  spot: SpotGoldSnapshot | null;
  ticker: Ticker24h | null;
  thaiGold: ThaiGoldSnapshot | null;
  macro: MacroSnapshot | null;
  liveRawPrice: number | null;
  basisCtx: PriceBasisContext;
  health: FeedHealth;
  loading: boolean;
  refreshing: boolean;
  tickFlash: "up" | "down" | null;
  clockNow: number;
  selectedTf: TimeframeKey;
  onSelectTf: (tf: TimeframeKey) => void;
  refMode: PriceRefMode;
  onSelectRefMode: (mode: PriceRefMode) => void;
  analysis: TimeframeAnalysis | null;
  threshold: number;
  autoMonitor: boolean;
  onRefresh: () => void;
  onOpenAlerts: (tab?: "monitor" | "telegram" | "webhook" | "sources") => void;
  onSendTestAlert: () => Promise<void>;
}

const REF_OPTIONS: { id: PriceRefMode; label: string; sub: string }[] = [
  { id: "xau", label: "XAU/USD Spot", sub: "ตลาดโลก ($)" },
  { id: "paxg", label: "PAXG/USDT", sub: "1 oz จริง 24/7" },
  { id: "thb", label: "ทองแท่ง 96.5%", sub: "บาทไทย (฿)" },
];

export const HeroTerminal: React.FC<HeroTerminalProps> = ({
  spot,
  ticker,
  thaiGold,
  macro,
  liveRawPrice,
  basisCtx,
  health,
  loading,
  refreshing,
  tickFlash,
  clockNow,
  selectedTf,
  onSelectTf,
  refMode,
  onSelectRefMode,
  analysis,
  threshold,
  autoMonitor,
  onRefresh,
  onOpenAlerts,
  onSendTestAlert,
}) => {
  const [sendingTest, setSendingTest] = useState(false);
  const session = useMemo(() => getMarketSession(clockNow), [clockNow]);

  const upPct = analysis?.upPct ?? 50;
  const downPct = analysis?.downPct ?? 50;
  const direction = analysis?.direction ?? "neutral";
  const isUp = direction === "up";
  const isNeutral = direction === "neutral";
  const dominantPct = analysis?.dominantPct ?? 50;
  const passesThreshold = !isNeutral && dominantPct >= threshold;

  const radius = 88;
  const semiCircumference = Math.PI * radius;
  const upArcLength = (upPct / 100) * semiCircumference;
  const downArcLength = (downPct / 100) * semiCircumference;

  const sparkPath = useMemo(() => {
    const vals = analysis?.sparkline ?? [];
    if (vals.length < 2) return "";
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || 1;
    const width = 136;
    const height = 40;
    const pad = 4;
    return vals
      .map((v, i) => {
        const x = (i / (vals.length - 1)) * width;
        const y = height - pad - ((v - min) / span) * (height - pad * 2);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [analysis?.sparkline]);

  const displayMainPrice = liveRawPrice ? formatRefPrice(liveRawPrice, basisCtx) : "—";
  const delta24h = ticker?.priceChangePercent ?? null;
  const deltaPos = (delta24h ?? 0) >= 0;

  const handleTestClick = async () => {
    setSendingTest(true);
    try {
      await onSendTestAlert();
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <section
      id="top"
      className="relative overflow-x-clip pt-24 pb-14 sm:pt-28 sm:pb-18 lg:pt-30 lg:pb-20"
    >
      {/* Bespoke architectural studio backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src={heroGoldImg}
          alt=""
          className="h-full w-full object-cover object-right opacity-65 sm:opacity-80 lg:scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0B0E] via-[#0A0B0E]/86 to-[#0A0B0E]/48" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0E] via-transparent to-[#0A0B0E]/80" />
        <div
          className="bg-vault-grid absolute inset-0 opacity-70"
          style={{
            maskImage: "radial-gradient(ellipse 75% 65% at 50% 35%, black 15%, transparent 80%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 75% 65% at 50% 35%, black 15%, transparent 80%)",
          }}
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
        {/* Top 4-Card REAL Live Market Ticker Strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, ease: LUXURY_EASE }}
          className="mb-8 grid grid-cols-2 gap-3 lg:mb-10 lg:grid-cols-4"
        >
          {/* 1. XAU/USD Spot */}
          <button
            type="button"
            onClick={() => onSelectRefMode("xau")}
            className={`group cursor-pointer rounded-2xl border p-3.5 text-left backdrop-blur-xl transition-all sm:px-4 ${
              refMode === "xau"
                ? "border-[#D8B25C]/50 bg-[#181610]/88 shadow-[inset_0_1px_0_rgba(243,223,166,0.2)]"
                : "border-white/[0.08] bg-[#101218]/78 hover:border-white/18"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[#E7C97A]">
                XAU/USD SPOT
              </span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  health.spot.ok ? "bg-[#22C58B] animate-live-dot" : "bg-[#8E897E]"
                }`}
              />
            </div>
            <div className="mt-1.5 font-mono text-lg font-bold text-[#F5F3ED] tabular-nums sm:text-xl">
              {spot ? (
                `$${spot.price.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              ) : (
                <span className="inline-block h-6 w-24 animate-pulse rounded bg-white/10" />
              )}
            </div>
            <div className="mt-0.5 truncate text-[10.5px] text-[#9E998E]">
              {spot
                ? `Gold-API • ${formatThaiTime(spot.updatedAtMs, "clock")} น.`
                : health.spot.error
                ? "ใช้ฐาน PAXG ชั่วคราว"
                : "กำลังดึงราคา Spot..."}
            </div>
          </button>

          {/* 2. PAXG/USDT Real-Time WebSocket */}
          <button
            type="button"
            onClick={() => onSelectRefMode("paxg")}
            className={`group cursor-pointer rounded-2xl border p-3.5 text-left backdrop-blur-xl transition-all sm:px-4 ${
              refMode === "paxg"
                ? "border-[#D8B25C]/50 bg-[#181610]/88 shadow-[inset_0_1px_0_rgba(243,223,166,0.2)]"
                : "border-white/[0.08] bg-[#101218]/78 hover:border-white/18"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[#D6D1C6]">
                {ticker?.source === "okx" ? "XAUT/USDT" : "PAXG/USDT"}
              </span>
              {delta24h !== null && (
                <span
                  className={`font-mono text-[10.5px] font-bold tabular-nums ${
                    deltaPos ? "text-[#34D89D]" : "text-[#F06F7A]"
                  }`}
                >
                  {deltaPos ? "+" : ""}
                  {delta24h.toFixed(2)}%
                </span>
              )}
            </div>
            <div className="mt-1.5 font-mono text-lg font-bold text-[#F5F3ED] tabular-nums sm:text-xl">
              {ticker ? (
                `$${ticker.lastPrice.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              ) : (
                <span className="inline-block h-6 w-24 animate-pulse rounded bg-white/10" />
              )}
            </div>
            <div className="mt-0.5 truncate text-[10.5px] text-[#9E998E]">
              {ticker && ticker.highPrice > 0
                ? `H $${ticker.highPrice.toFixed(0)} • L $${ticker.lowPrice.toFixed(0)}`
                : "ทองแท่ง 1 oz • 24/7"}
            </div>
          </button>

          {/* 3. Thai Gold 96.5% */}
          <button
            type="button"
            onClick={() => onSelectRefMode("thb")}
            className={`group cursor-pointer rounded-2xl border p-3.5 text-left backdrop-blur-xl transition-all sm:px-4 ${
              refMode === "thb"
                ? "border-[#D8B25C]/50 bg-[#181610]/88 shadow-[inset_0_1px_0_rgba(243,223,166,0.2)]"
                : "border-white/[0.08] bg-[#101218]/78 hover:border-white/18"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-semibold tracking-[0.02em] text-[#E7C97A]">
                ทองแท่งไทย 96.5%
              </span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  health.thaiGold.ok ? "bg-[#22C58B]" : "bg-[#8E897E]"
                }`}
              />
            </div>
            <div className="mt-1.5 font-mono text-lg font-bold text-[#F5F3ED] tabular-nums sm:text-xl">
              {thaiGold ? (
                `฿${thaiGold.barSell.toLocaleString("en-US")}`
              ) : (
                <span className="inline-block h-6 w-24 animate-pulse rounded bg-white/10" />
              )}
            </div>
            <div className="mt-0.5 truncate text-[10.5px] text-[#9E998E]">
              {thaiGold
                ? `รับซื้อ ฿${thaiGold.barBuy.toLocaleString("en-US")} • สมาคมฯ`
                : "กำลังดึงราคาสมาคมฯ..."}
            </div>
          </button>

          {/* 4. USD/THB & DXY */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#101218]/78 p-3.5 backdrop-blur-xl sm:px-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[#D6D1C6]">
                USD/THB & DXY
              </span>
              {macro && (
                <span
                  className={`font-mono text-[10.5px] font-bold tabular-nums ${
                    macro.dxyChangePct <= 0 ? "text-[#34D89D]" : "text-[#F06F7A]"
                  }`}
                  title="DXY อ่อนค่ามักหนุนราคาทองคำ"
                >
                  DXY {macro.dxyChangePct >= 0 ? "+" : ""}
                  {macro.dxyChangePct.toFixed(2)}%
                </span>
              )}
            </div>
            <div className="mt-1.5 font-mono text-lg font-bold text-[#F5F3ED] tabular-nums sm:text-xl">
              {macro ? (
                `฿${macro.usdThb.toFixed(2)}`
              ) : (
                <span className="inline-block h-6 w-20 animate-pulse rounded bg-white/10" />
              )}
            </div>
            <div className="mt-0.5 truncate text-[10.5px] text-[#9E998E]">
              {macro
                ? `ICE DXY ${macro.dxy.toFixed(2)} • ECB (${macro.rateDate})`
                : "กำลังคำนวณ DXY จริง..."}
            </div>
          </div>
        </motion.div>

        {/* Main 2-column Hero */}
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-10 xl:gap-12">
          {/* Left column */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: LUXURY_EASE }}
              className="mb-5 inline-flex flex-wrap items-center gap-2 rounded-full border border-[#22C58B]/30 bg-[#0F1715]/85 px-3.5 py-1.5 text-xs backdrop-blur-md"
            >
              <span className="h-2 w-2 rounded-full bg-[#22C58B] animate-live-dot" />
              <span className="font-semibold text-[#34D89D]">เชื่อมต่อข้อมูลทองคำจริง 100%</span>
              <span className="h-3 w-px bg-white/15" />
              <span className="text-[#C8C3B8]">{session.name}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.06, ease: LUXURY_EASE }}
              className="text-[2rem] font-bold leading-[1.22] tracking-[-0.022em] text-[#F5F3ED] min-[400px]:text-[2.25rem] sm:text-5xl lg:text-[2.95rem] xl:text-[3.35rem]"
            >
              วิเคราะห์ราคาทองคำจริง
              <br />
              <span className="text-gold-gradient">ขึ้นหรือลงกี่เปอร์เซ็นต์</span>
              <br />
              คำนวณสดจากแท่งเทียน
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14, ease: LUXURY_EASE }}
              className="mt-5 max-w-xl text-sm leading-[1.76] text-[#C0BBB0] sm:text-base"
            >
              ไม่ใช่ข้อมูลจำลอง — <strong className="font-semibold text-[#F5F3ED]">Fam</strong>{" "}
              ดึงราคา <strong className="text-[#E7C97A]">XAU/USD Spot</strong>,{" "}
              <strong className="text-[#E7C97A]">PAXG/USDT</strong> (WebSocket + 200 แท่งทุกไทม์เฟรม + Order Book 10 ชั้น),{" "}
              <strong className="text-[#E7C97A]">ทองแท่ง 96.5% สมาคมฯ</strong> และ{" "}
              <strong className="text-[#E7C97A]">DXY</strong> มาคำนวณความน่าจะเป็นจริงด้วย EMA, RSI, MACD,
              Order Flow และ ATR พร้อมส่งแจ้งเตือนเข้า Telegram, เว็บ และ Webhook ได้ทันที
            </motion.p>

            {/* Price Reference Mode Switcher */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.58, delay: 0.2, ease: LUXURY_EASE }}
              className="mt-6"
            >
              <div className="mb-2 text-xs font-medium text-[#A8A397]">
                เลือกหน่วยราคาอ้างอิงสำหรับการแสดง Entry / TP / SL:
              </div>
              <div className="inline-grid w-full max-w-md grid-cols-3 gap-1.5 rounded-2xl border border-white/[0.1] bg-[#0D0F14]/90 p-1.5">
                {REF_OPTIONS.map((opt) => {
                  const active = refMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectRefMode(opt.id)}
                      className={`cursor-pointer rounded-xl px-2 py-2 text-center transition-all ${
                        active
                          ? "bg-gradient-to-b from-[#F0D791] to-[#D8B25C] text-[#0A0B0E] shadow-sm"
                          : "text-[#B8B3A7] hover:bg-white/[0.04] hover:text-[#F5F3ED]"
                      }`}
                    >
                      <div className="text-[11.5px] font-bold sm:text-xs">{opt.label}</div>
                      <div
                        className={`text-[9.5px] ${
                          active ? "text-[#0A0B0E]/75" : "text-[#8E897E]"
                        }`}
                      >
                        {opt.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
              {refMode === "xau" && spot && liveRawPrice && Math.abs(basisCtx.basisUsd) >= 0.5 && (
                <p className="mt-1.5 font-mono text-[10.5px] text-[#9E998E]">
                  *ปรับฐานอัตโนมัติ (Basis):{" "}
                  <span className="text-[#E7C97A]">
                    {basisCtx.basisUsd >= 0 ? "+" : ""}${basisCtx.basisUsd.toFixed(2)}
                  </span>{" "}
                  เทียบ Spot XAU/USD จริง
                </p>
              )}
              {refMode === "thb" && thaiGold && (
                <p className="mt-1.5 text-[10.5px] text-[#9E998E]">
                  *อ้างอิงราคาสมาคมฯ ล่าสุด {thaiGold.updateTime} ({thaiGold.updateDate})
                </p>
              )}
            </motion.div>

            {/* Action CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.26, ease: LUXURY_EASE }}
              className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <button
                type="button"
                onClick={() => onOpenAlerts("monitor")}
                className="btn-gold group inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold sm:text-[0.95rem]"
              >
                <BellRing className="h-4.5 w-4.5" />
                <span>{autoMonitor ? "จัดการแจ้งเตือนอัตโนมัติ" : "เปิดแจ้งเตือนจริง (Telegram / เว็บ)"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              <a
                href="#workbench"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/14 bg-white/[0.04] px-5 py-3.5 text-sm font-medium text-[#F5F3ED] backdrop-blur-md transition-all hover:border-[#D8B25C]/40 hover:bg-white/[0.08] sm:text-[0.95rem]"
              >
                <LineChart className="h-4 w-4 text-[#E7C97A]" />
                <span>ดูกราฟ & Backtest จริง</span>
              </a>
            </motion.div>

            {/* Live telemetry metadata */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.34 }}
              className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.08] pt-5 text-[11.5px] text-[#A8A397]"
            >
              <button
                type="button"
                onClick={() => onOpenAlerts("sources")}
                className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#F5F3ED]"
              >
                {health.ws.connected ? (
                  <Wifi className="h-3.5 w-3.5 text-[#34D89D]" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5 text-[#D8B25C]" />
                )}
                <span>{getExchangeDisplayName(health.candles.source)}</span>
              </button>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#D8B25C]" />
                อัปเดต{" "}
                {health.candles.updatedAt
                  ? `${formatThaiTime(health.candles.updatedAt, "clock")} น.`
                  : "กำลังโหลด..."}
              </span>
              {health.candles.latencyMs !== null && (
                <span className="font-mono text-[#9E998E] tabular-nums">
                  {health.candles.latencyMs} ms
                </span>
              )}
            </motion.div>
          </div>

          {/* Right column: REAL Interactive Probability Terminal */}
          <motion.div
            initial={{ opacity: 0, y: 22, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.72, delay: 0.14, ease: LUXURY_EASE }}
            className="lg:col-span-6"
          >
            <div className="relative mx-auto max-w-[560px]">
              <div
                className="pointer-events-none absolute -inset-[1px] rounded-[28px] bg-gradient-to-b from-[#E7C97A]/40 via-white/[0.08] to-[#D8B25C]/12 opacity-90"
                aria-hidden="true"
              />

              <div className="glass-vault relative overflow-hidden rounded-[27px] p-5 sm:p-6">
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px overflow-hidden"
                  aria-hidden="true"
                >
                  <div className="animate-gold-sweep h-full w-1/2 bg-gradient-to-r from-transparent via-[#F3DFA6]/80 to-transparent" />
                </div>

                {/* Terminal Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold tracking-[0.08em] text-[#E7C97A]">
                        {getRefLabel(refMode).toUpperCase()}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#22C58B]/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#34D89D]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#22C58B] animate-live-dot" />
                        LIVE จริง
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-2.5">
                      <span
                        className={`font-mono text-2xl font-bold tracking-tight tabular-nums transition-colors duration-300 sm:text-[1.78rem] ${
                          tickFlash === "up"
                            ? "text-[#34D89D]"
                            : tickFlash === "down"
                            ? "text-[#F06F7A]"
                            : "text-[#F5F3ED]"
                        }`}
                      >
                        {displayMainPrice}
                      </span>
                      {delta24h !== null && (
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                            deltaPos
                              ? "bg-[#22C58B]/12 text-[#34D89D]"
                              : "bg-[#E85D68]/12 text-[#F06F7A]"
                          }`}
                        >
                          {deltaPos ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          )}
                          {deltaPos ? "+" : ""}
                          {delta24h.toFixed(2)}% (24ชม.)
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onRefresh}
                    disabled={refreshing}
                    aria-label="รีเฟรชข้อมูลทองคำล่าสุด"
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#D6D1C6] transition-colors hover:border-[#D8B25C]/45 hover:text-[#F0D791] disabled:opacity-50"
                  >
                    <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                  </button>
                </div>

                {/* 6 Real Timeframe Tabs */}
                <div
                  role="tablist"
                  aria-label="เลือกไทม์เฟรม"
                  className="mt-4 grid grid-cols-6 gap-1 rounded-xl border border-white/[0.08] bg-[#0B0D12]/90 p-1"
                >
                  {TIMEFRAME_ORDER.map((tf) => {
                    const active = selectedTf === tf;
                    return (
                      <button
                        key={tf}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onSelectTf(tf)}
                        className={`relative cursor-pointer rounded-lg py-1.5 font-mono text-xs font-semibold transition-colors ${
                          active ? "text-[#0A0B0E]" : "text-[#A8A397] hover:text-[#F5F3ED]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="hero-tf-pill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-gradient-to-b from-[#F0D791] to-[#D8B25C]"
                          />
                        )}
                        <span className="relative z-10">{tf}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Error fallback when all candle feeds unreachable */}
                {!loading && !analysis ? (
                  <div className="mt-6 rounded-2xl border border-[#E85D68]/30 bg-[#E85D68]/[0.07] p-6 text-center">
                    <AlertTriangle className="mx-auto h-7 w-7 text-[#F06F7A]" />
                    <h3 className="mt-2.5 text-sm font-bold text-[#F5F3ED]">
                      ไม่สามารถดึงข้อมูลแท่งเทียนทองคำได้ชั่วคราว
                    </h3>
                    <p className="mt-1 text-xs text-[#C0BBB0]">
                      กรุณาตรวจสอบอินเทอร์เน็ตหรือลองกดรีเฟรชอีกครั้ง (ระบบลองเชื่อม Binance Vision, OKX และ Kraken แล้ว)
                    </p>
                    <button
                      type="button"
                      onClick={onRefresh}
                      className="btn-gold mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      ลองเชื่อมต่อใหม่
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Semi-Circular Gauge */}
                    <div className="relative flex flex-col items-center pt-5 pb-2">
                      <div className="relative h-[142px] w-[252px] sm:h-[154px] sm:w-[276px]">
                        <svg
                          viewBox="0 0 220 124"
                          className="h-full w-full overflow-visible"
                          aria-label={`โอกาสขึ้น ${upPct}% โอกาสลง ${downPct}%`}
                        >
                          <defs>
                            <linearGradient id="gaugeUpGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#17986A" />
                              <stop offset="100%" stopColor="#34D89D" />
                            </linearGradient>
                            <linearGradient id="gaugeDownGrad" x1="100%" y1="100%" x2="0%" y2="0%">
                              <stop offset="0%" stopColor="#B83B46" />
                              <stop offset="100%" stopColor="#F06F7A" />
                            </linearGradient>
                          </defs>

                          <path
                            d="M 22 108 A 88 88 0 0 1 198 108"
                            fill="none"
                            stroke="rgba(255,255,255,0.08)"
                            strokeWidth="12"
                            strokeLinecap="round"
                          />

                          {[0, 25, 50, 75, 100].map((pct) => {
                            const angle = Math.PI - (pct / 100) * Math.PI;
                            const innerR = 73;
                            const outerR = 77;
                            return (
                              <line
                                key={pct}
                                x1={110 + innerR * Math.cos(angle)}
                                y1={108 - innerR * Math.sin(angle)}
                                x2={110 + outerR * Math.cos(angle)}
                                y2={108 - outerR * Math.sin(angle)}
                                stroke="rgba(255,255,255,0.22)"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                              />
                            );
                          })}

                          <motion.path
                            d="M 22 108 A 88 88 0 0 1 198 108"
                            fill="none"
                            stroke="url(#gaugeUpGrad)"
                            strokeWidth="12"
                            strokeLinecap="round"
                            strokeDasharray={`${semiCircumference} ${semiCircumference + 12}`}
                            initial={{ strokeDashoffset: semiCircumference }}
                            animate={{
                              strokeDashoffset: semiCircumference - Math.max(upArcLength - 11, 8),
                            }}
                            transition={{ duration: 0.72, ease: LUXURY_EASE }}
                          />

                          <motion.path
                            d="M 198 108 A 88 88 0 0 0 22 108"
                            fill="none"
                            stroke="url(#gaugeDownGrad)"
                            strokeWidth="12"
                            strokeLinecap="round"
                            strokeDasharray={`${semiCircumference} ${semiCircumference + 12}`}
                            initial={{ strokeDashoffset: semiCircumference }}
                            animate={{
                              strokeDashoffset: semiCircumference - Math.max(downArcLength - 11, 8),
                            }}
                            transition={{ duration: 0.72, ease: LUXURY_EASE }}
                          />
                        </svg>

                        <div className="pointer-events-none absolute inset-x-0 bottom-1 flex flex-col items-center text-center">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              isNeutral
                                ? "bg-[#D8B25C]/15 text-[#F0D791]"
                                : isUp
                                ? "bg-[#22C58B]/14 text-[#34D89D]"
                                : "bg-[#E85D68]/14 text-[#F06F7A]"
                            }`}
                          >
                            {isNeutral ? (
                              <Minus className="h-3.5 w-3.5" />
                            ) : isUp ? (
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            ) : (
                              <ArrowDownRight className="h-3.5 w-3.5" />
                            )}
                            {loading
                              ? "กำลังคำนวณ..."
                              : isNeutral
                              ? "ตลาดก้ำกึ่ง"
                              : isUp
                              ? "โอกาสราคาขึ้น"
                              : "โอกาสราคาลง"}
                          </span>

                          <AnimatePresence mode="wait">
                            <motion.span
                              key={`${selectedTf}-${dominantPct}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.22, ease: LUXURY_EASE }}
                              className="mt-1 font-mono text-4xl font-bold leading-none tracking-[-0.03em] text-[#F5F3ED] tabular-nums sm:text-[2.7rem]"
                            >
                              {loading ? "—" : dominantPct.toFixed(1)}
                              {!loading && (
                                <span className="text-xl font-semibold text-[#D8B25C]">%</span>
                              )}
                            </motion.span>
                          </AnimatePresence>

                          <span className="mt-1 text-[11px] text-[#9E998E]">
                            {analysis
                              ? `${analysis.confidenceLabel} • ${analysis.horizon}`
                              : "วิเคราะห์ 200 แท่งจริง"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Split Up / Down Bar */}
                    <div className="mt-2.5 rounded-2xl border border-white/[0.06] bg-[#0B0D12]/75 p-3.5">
                      <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                        <span className="inline-flex items-center gap-1.5 text-[#34D89D] tabular-nums">
                          <span className="h-2 w-2 rounded-full bg-[#22C58B]" />
                          ขึ้น {upPct.toFixed(1)}%
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] ${
                            passesThreshold
                              ? "bg-[#D8B25C]/18 text-[#F3DFA6]"
                              : "bg-white/[0.05] text-[#9E998E]"
                          }`}
                        >
                          {passesThreshold ? `ผ่านเกณฑ์ ≥${threshold}%` : `เกณฑ์เตือน ≥${threshold}%`}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[#F06F7A] tabular-nums">
                          ลง {downPct.toFixed(1)}%
                          <span className="h-2 w-2 rounded-full bg-[#E85D68]" />
                        </span>
                      </div>
                      <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full bg-white/[0.06]">
                        <motion.div
                          animate={{ width: `${upPct}%` }}
                          transition={{ duration: 0.6, ease: LUXURY_EASE }}
                          className="h-full rounded-full bg-gradient-to-r from-[#17986A] to-[#34D89D]"
                        />
                        <motion.div
                          animate={{ width: `${downPct}%` }}
                          transition={{ duration: 0.6, ease: LUXURY_EASE }}
                          className="h-full rounded-full bg-gradient-to-r from-[#F06F7A] to-[#B83B46]"
                        />
                      </div>
                    </div>

                    {/* Real ATR Expected Move + 28-bar Sparkline */}
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="flex flex-col justify-between rounded-2xl border border-[#D8B25C]/18 bg-[#D8B25C]/[0.05] p-3.5 sm:col-span-7">
                        <span className="text-[11px] font-medium text-[#C5B89A]">
                          กรอบการวิ่งคาดการณ์ (จาก ATR 14 จริง)
                        </span>
                        {analysis ? (
                          <>
                            <div className="mt-1 font-mono text-sm font-bold text-[#F5F3ED] tabular-nums">
                              {direction === "neutral"
                                ? `±${analysis.expectedMovePctLow.toFixed(2)}% ถึง ±${analysis.expectedMovePctHigh.toFixed(2)}%`
                                : `${isUp ? "+" : "-"}${analysis.expectedMovePctLow.toFixed(2)}% ถึง ${isUp ? "+" : "-"}${analysis.expectedMovePctHigh.toFixed(2)}%`}
                            </div>
                            <span className="mt-0.5 font-mono text-xs text-[#E7C97A] tabular-nums">
                              {formatRefDelta(
                                (direction === "down" ? -1 : 1) * analysis.expectedMoveUsdLow,
                                basisCtx,
                                direction !== "neutral"
                              )}{" "}
                              ถึง{" "}
                              {formatRefDelta(
                                (direction === "down" ? -1 : 1) * analysis.expectedMoveUsdHigh,
                                basisCtx,
                                direction !== "neutral"
                              )}{" "}
                              {refMode === "thb" ? "/ บาททอง" : "/ oz"}
                            </span>
                          </>
                        ) : (
                          <span className="mt-1.5 inline-block h-5 w-32 animate-pulse rounded bg-white/10" />
                        )}
                      </div>

                      <div className="flex flex-col justify-between rounded-2xl border border-white/[0.06] bg-[#0B0D12]/70 p-3.5 sm:col-span-5">
                        <div className="flex items-center justify-between text-[11px] text-[#9E998E]">
                          <span>28 แท่งล่าสุด</span>
                          <span className="font-mono text-[10px]">{analysis?.label ?? selectedTf}</span>
                        </div>
                        <svg
                          viewBox="0 0 136 40"
                          className="mt-1.5 h-9 w-full overflow-visible"
                          aria-hidden="true"
                        >
                          {sparkPath && (
                            <motion.path
                              key={`${selectedTf}-${analysis?.lastCandleTime}`}
                              d={sparkPath}
                              fill="none"
                              stroke={isNeutral ? "#D8B25C" : isUp ? "#34D89D" : "#F06F7A"}
                              strokeWidth="2.1"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              initial={{ pathLength: 0.2, opacity: 0.5 }}
                              animate={{ pathLength: 1, opacity: 1 }}
                              transition={{ duration: 0.65, ease: LUXURY_EASE }}
                            />
                          )}
                        </svg>
                      </div>
                    </div>

                    {/* 6 Real Weighted Model Factors */}
                    <div className="mt-3.5 space-y-2">
                      {(analysis?.factors ?? []).map((factor) => {
                        const fUp = factor.bias === "up";
                        const fNeutral = factor.bias === "neutral";
                        return (
                          <div key={factor.id} className="grid grid-cols-12 items-center gap-2 text-xs">
                            <span className="col-span-5 truncate text-[#C6C1B6]" title={factor.name}>
                              {factor.shortName}{" "}
                              <span className="font-mono text-[10px] text-[#8E897E]">
                                ({Math.round(factor.weight * 100)}%)
                              </span>
                            </span>
                            <div className="col-span-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                              <motion.div
                                animate={{ width: `${factor.strengthPct}%` }}
                                transition={{ duration: 0.55, ease: LUXURY_EASE }}
                                className={`h-full rounded-full ${
                                  fNeutral
                                    ? "bg-[#D8B25C]/70"
                                    : fUp
                                    ? "bg-[#22C58B]/85"
                                    : "bg-[#E85D68]/85"
                                }`}
                              />
                            </div>
                            <span
                              className={`col-span-4 truncate text-right font-mono text-[10.5px] font-medium tabular-nums ${
                                fNeutral
                                  ? "text-[#D8B25C]"
                                  : fUp
                                  ? "text-[#34D89D]"
                                  : "text-[#F06F7A]"
                              }`}
                              title={factor.detail}
                            >
                              {factor.detail}
                            </span>
                          </div>
                        );
                      })}
                      {loading &&
                        Array.from({ length: 4 }).map((_, i) => (
                          <div key={i} className="h-4 w-full animate-pulse rounded bg-white/[0.06]" />
                        ))}
                    </div>

                    {/* Footer summary + send real alert */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
                      <p className="max-w-[300px] text-[11.5px] leading-[1.48] text-[#A8A397]">
                        {analysis?.summary ?? "กำลังประมวลผลแท่งเทียนจริง..."}
                      </p>
                      <button
                        type="button"
                        disabled={!analysis || sendingTest}
                        onClick={handleTestClick}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8B25C]/30 bg-[#D8B25C]/10 px-3 py-2 text-xs font-semibold text-[#F0D791] transition-all hover:border-[#D8B25C]/55 hover:bg-[#D8B25C]/18 active:scale-[0.98] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{sendingTest ? "กำลังส่ง..." : "ส่งสัญญาณนี้"}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
