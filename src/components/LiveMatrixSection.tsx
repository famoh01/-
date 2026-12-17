import React from "react";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, Layers, Minus, BookOpen, Gauge } from "lucide-react";
import {
  ConsensusSummary,
  OrderBookSnapshot,
  PriceBasisContext,
  TimeframeAnalysis,
  TimeframeKey,
} from "../types/market";
import { TIMEFRAME_ORDER } from "../lib/marketApi";
import { formatRefPrice } from "../lib/goldEngine";
import { LUXURY_EASE, Reveal, SectionHeader } from "./MotionPrimitives";

interface LiveMatrixSectionProps {
  analyses: Partial<Record<TimeframeKey, TimeframeAnalysis>>;
  consensus: ConsensusSummary | null;
  selectedTf: TimeframeKey;
  onSelectTf: (tf: TimeframeKey) => void;
  orderBook: OrderBookSnapshot | null;
  basisCtx: PriceBasisContext;
}

export const LiveMatrixSection: React.FC<LiveMatrixSectionProps> = ({
  analyses,
  consensus,
  selectedTf,
  onSelectTf,
  orderBook,
  basisCtx,
}) => {
  const active = analyses[selectedTf] ?? null;

  const bidShare = orderBook
    ? (orderBook.bidTotalQty / Math.max(orderBook.bidTotalQty + orderBook.askTotalQty, 1e-8)) * 100
    : 50;
  const askShare = 100 - bidShare;

  const maxDepthQty = orderBook
    ? Math.max(
        ...orderBook.bids.slice(0, 5).map((b) => b.qty),
        ...orderBook.asks.slice(0, 5).map((a) => a.qty),
        0.001
      )
    : 1;

  return (
    <section id="matrix" className="relative border-y border-white/[0.06] bg-[#0D0F14]/75 py-16 sm:py-22 lg:py-26">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
        <SectionHeader
          eyebrow="ภาพรวมตลาดจริงทุกไทม์เฟรม"
          title={
            <>
              ฉันทามติ 6 ไทม์เฟรมและ
              <span className="text-gold-gradient sm:ml-2">แรงซื้อขายจริงใน Order Book</span>
            </>
          }
          description="ทุกแถวคำนวณจากแท่งเทียนจริง 200 แท่งของไทม์เฟรมนั้นๆ กดเลือกแถวใดก็ได้เพื่อสลับดูกราฟ แผนเทรด และ Backtest ของไทม์เฟรมนั้นทันที"
        />

        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          {/* Left: 6-Timeframe Consensus Table (7 cols) */}
          <Reveal className="min-w-0 lg:col-span-7">
            <div className="glass-vault flex h-full flex-col justify-between rounded-[26px] p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E7C97A]">
                    <Layers className="h-4 w-4" />
                    <span>Multi-Timeframe Consensus (M5–D1)</span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-bold text-[#F5F3ED] sm:text-xl">
                    คะแนนรวมถ่วงน้ำหนักทุกไทม์เฟรม
                  </h3>
                </div>

                {consensus && (
                  <div
                    className={`rounded-2xl border px-4 py-2 text-right ${
                      consensus.direction === "neutral"
                        ? "border-[#D8B25C]/30 bg-[#D8B25C]/[0.08]"
                        : consensus.direction === "up"
                        ? "border-[#22C58B]/30 bg-[#22C58B]/[0.08]"
                        : "border-[#E85D68]/30 bg-[#E85D68]/[0.08]"
                    }`}
                  >
                    <div className="text-[10.5px] font-medium text-[#C8C3B8]">
                      {consensus.label}
                    </div>
                    <div
                      className={`mt-0.5 font-mono text-lg font-bold tabular-nums ${
                        consensus.direction === "neutral"
                          ? "text-[#F0D791]"
                          : consensus.direction === "up"
                          ? "text-[#34D89D]"
                          : "text-[#F06F7A]"
                      }`}
                    >
                      {consensus.direction === "down"
                        ? `ลง ${consensus.downPct.toFixed(1)}%`
                        : `ขึ้น ${consensus.upPct.toFixed(1)}%`}
                    </div>
                  </div>
                )}
              </div>

              {/* Rows */}
              <div className="mt-6 space-y-2">
                {TIMEFRAME_ORDER.map((tf) => {
                  const row = analyses[tf];
                  const isSelected = selectedTf === tf;
                  if (!row) {
                    return (
                      <div
                        key={tf}
                        className="h-13 w-full animate-pulse rounded-2xl border border-white/[0.05] bg-white/[0.03]"
                      />
                    );
                  }
                  const isUp = row.direction === "up";
                  const isNeutral = row.direction === "neutral";
                  return (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => onSelectTf(tf)}
                      className={`grid w-full cursor-pointer grid-cols-12 items-center gap-2 rounded-2xl border px-3.5 py-3 text-left transition-all sm:gap-3 sm:px-4 ${
                        isSelected
                          ? "border-[#D8B25C]/50 bg-[#D8B25C]/[0.09]"
                          : "border-white/[0.05] bg-[#0B0D12]/65 hover:border-white/15 hover:bg-white/[0.035]"
                      }`}
                    >
                      <div className="col-span-3 flex items-center gap-1.5 sm:col-span-2">
                        <span className="font-mono text-xs font-bold text-[#F5F3ED] sm:text-sm">
                          {tf}
                        </span>
                        <span className="hidden rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#9E998E] sm:inline">
                          {Math.round(row.weight * 100)}%
                        </span>
                      </div>

                      <div className="col-span-4 sm:col-span-4">
                        <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-white/[0.06]">
                          <motion.div
                            animate={{ width: `${row.upPct}%` }}
                            transition={{ duration: 0.55, ease: LUXURY_EASE }}
                            className="h-full rounded-full bg-[#22C58B]"
                          />
                          <motion.div
                            animate={{ width: `${row.downPct}%` }}
                            transition={{ duration: 0.55, ease: LUXURY_EASE }}
                            className="h-full rounded-full bg-[#E85D68]"
                          />
                        </div>
                      </div>

                      <div className="col-span-3 text-right sm:col-span-2">
                        <span
                          className={`inline-flex items-center gap-0.5 font-mono text-xs font-bold tabular-nums ${
                            isNeutral
                              ? "text-[#F0D791]"
                              : isUp
                              ? "text-[#34D89D]"
                              : "text-[#F06F7A]"
                          }`}
                        >
                          {isNeutral ? (
                            <Minus className="h-3 w-3" />
                          ) : isUp ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          )}
                          {isUp ? row.upPct.toFixed(1) : row.downPct.toFixed(1)}%
                        </span>
                      </div>

                      <div className="col-span-2 text-right font-mono text-[10.5px] text-[#A8A397] tabular-nums">
                        RSI {row.indicators.rsi14.toFixed(0)}
                      </div>

                      <div className="hidden truncate text-right text-[11px] text-[#B8B3A7] sm:col-span-2 sm:block">
                        {row.regime === "ranging"
                          ? "ไซด์เวย์"
                          : isNeutral
                          ? "ก้ำกึ่ง"
                          : isUp
                          ? "ฝั่งขึ้น"
                          : "ฝั่งลง"}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 6 Real Indicator Tiles for Active TF */}
              {active && (
                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-5 sm:grid-cols-6">
                  {[
                    {
                      label: "RSI (14)",
                      val: active.indicators.rsi14.toFixed(1),
                      tone:
                        active.indicators.rsi14 > 70
                          ? "text-[#F06F7A]"
                          : active.indicators.rsi14 < 30
                          ? "text-[#34D89D]"
                          : "text-[#F5F3ED]",
                    },
                    {
                      label: "MACD H.",
                      val: `${active.indicators.macdHist >= 0 ? "+" : ""}${active.indicators.macdHist.toFixed(2)}`,
                      tone: active.indicators.macdHist >= 0 ? "text-[#34D89D]" : "text-[#F06F7A]",
                    },
                    {
                      label: "ADX (14)",
                      val: active.indicators.adx14.toFixed(1),
                      tone: active.indicators.adx14 >= 20 ? "text-[#F0D791]" : "text-[#A8A397]",
                    },
                    {
                      label: "ATR %",
                      val: `${active.indicators.atrPct.toFixed(2)}%`,
                      tone: "text-[#F5F3ED]",
                    },
                    {
                      label: "BB %B",
                      val: active.indicators.bbPercentB.toFixed(2),
                      tone: "text-[#F5F3ED]",
                    },
                    {
                      label: "Buy Flow",
                      val: `${active.indicators.buyFlowPct.toFixed(0)}%`,
                      tone: active.indicators.buyFlowPct >= 50 ? "text-[#34D89D]" : "text-[#F06F7A]",
                    },
                  ].map((tile) => (
                    <div
                      key={tile.label}
                      className="rounded-xl border border-white/[0.06] bg-[#0A0C10]/80 px-2.5 py-2 text-center"
                    >
                      <div className="font-mono text-[9.5px] text-[#8E897E]">{tile.label}</div>
                      <div className={`mt-0.5 font-mono text-xs font-bold tabular-nums ${tile.tone}`}>
                        {tile.val}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Reveal>

          {/* Right: Live Order Book Depth + Pivot Support/Resistance (5 cols) */}
          <div className="grid gap-5 lg:col-span-5">
            {/* Live Order Book Imbalance */}
            <Reveal delay={0.08}>
              <div className="glass-vault rounded-[26px] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E7C97A]">
                      <BookOpen className="h-4 w-4" />
                      <span>Order Book สด (PAXG/USDT)</span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-[#F5F3ED]">
                      แรงตั้งรับ (Bid) vs แรงตั้งขาย (Ask)
                    </h3>
                  </div>
                  {orderBook && (
                    <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-[#C2BDB2]">
                      Spread ${orderBook.spreadUsd.toFixed(2)}
                    </span>
                  )}
                </div>

                {orderBook ? (
                  <>
                    <div className="mt-4">
                      <div className="mb-1.5 flex justify-between font-mono text-xs font-semibold tabular-nums">
                        <span className="text-[#34D89D]">
                          Bid {bidShare.toFixed(1)}% ({orderBook.bidTotalQty.toFixed(2)} oz)
                        </span>
                        <span className="text-[#F06F7A]">
                          ({orderBook.askTotalQty.toFixed(2)} oz) Ask {askShare.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex h-2.5 gap-1 overflow-hidden rounded-full bg-white/[0.06]">
                        <motion.div
                          animate={{ width: `${bidShare}%` }}
                          transition={{ duration: 0.45, ease: LUXURY_EASE }}
                          className="h-full rounded-full bg-[#22C58B]"
                        />
                        <motion.div
                          animate={{ width: `${askShare}%` }}
                          transition={{ duration: 0.45, ease: LUXURY_EASE }}
                          className="h-full rounded-full bg-[#E85D68]"
                        />
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 font-mono text-[11px] tabular-nums">
                      {/* Top 5 Bids */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[9.5px] text-[#8E897E]">
                          <span>ราคา Bid</span>
                          <span>จำนวน (oz)</span>
                        </div>
                        {orderBook.bids.slice(0, 5).map((b, idx) => (
                          <div
                            key={`b-${idx}`}
                            className="relative flex justify-between overflow-hidden rounded-md px-2 py-1"
                          >
                            <div
                              className="absolute inset-y-0 right-0 bg-[#22C58B]/14"
                              style={{ width: `${(b.qty / maxDepthQty) * 100}%` }}
                            />
                            <span className="relative text-[#34D89D]">${b.price.toFixed(2)}</span>
                            <span className="relative text-[#D6D1C6]">{b.qty.toFixed(3)}</span>
                          </div>
                        ))}
                      </div>

                      {/* Top 5 Asks */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[9.5px] text-[#8E897E]">
                          <span>ราคา Ask</span>
                          <span>จำนวน (oz)</span>
                        </div>
                        {orderBook.asks.slice(0, 5).map((a, idx) => (
                          <div
                            key={`a-${idx}`}
                            className="relative flex justify-between overflow-hidden rounded-md px-2 py-1"
                          >
                            <div
                              className="absolute inset-y-0 left-0 bg-[#E85D68]/14"
                              style={{ width: `${(a.qty / maxDepthQty) * 100}%` }}
                            />
                            <span className="relative text-[#F06F7A]">${a.price.toFixed(2)}</span>
                            <span className="relative text-[#D6D1C6]">{a.qty.toFixed(3)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="mt-4 text-xs text-[#9E998E]">
                    กำลังเชื่อมต่อสตรีม Order Book 10 ชั้น... (หากใช้โหมดสำรอง OKX/Kraken จะคำนวณจาก Bollinger %B และวอลุ่มแทน)
                  </p>
                )}
              </div>
            </Reveal>

            {/* Real Classic Pivot Support & Resistance */}
            <Reveal delay={0.14}>
              <div className="glass-vault rounded-[26px] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E7C97A]">
                    <Gauge className="h-4 w-4" />
                    <span>แนวรับ-แนวต้านจริง (Pivot • {selectedTf})</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#9E998E]">คำนวณจาก High/Low/Close</span>
                </div>

                {active ? (
                  <div className="mt-4 grid grid-cols-5 gap-1.5 text-center">
                    {[
                      { k: "S2", v: active.pivots.s2, cls: "border-[#22C58B]/20 text-[#34D89D]" },
                      { k: "S1", v: active.pivots.s1, cls: "border-[#22C58B]/15 text-[#7AE8BE]" },
                      { k: "Pivot", v: active.pivots.pivot, cls: "border-[#D8B25C]/35 text-[#F3DFA6] bg-[#D8B25C]/[0.08]" },
                      { k: "R1", v: active.pivots.r1, cls: "border-[#E85D68]/15 text-[#F69BA2]" },
                      { k: "R2", v: active.pivots.r2, cls: "border-[#E85D68]/20 text-[#F06F7A]" },
                    ].map((lvl) => (
                      <div
                        key={lvl.k}
                        className={`rounded-xl border bg-[#0A0C10]/80 px-1 py-2.5 ${lvl.cls}`}
                      >
                        <div className="font-mono text-[9.5px] opacity-80">{lvl.k}</div>
                        <div className="mt-1 font-mono text-[10.5px] font-bold tabular-nums sm:text-[11px]">
                          {formatRefPrice(lvl.v, basisCtx, true)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 h-14 animate-pulse rounded-xl bg-white/[0.04]" />
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
};
