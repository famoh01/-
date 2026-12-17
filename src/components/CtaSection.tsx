import React from "react";
import { ArrowDownRight, ArrowUpRight, BellRing, Minus, Send } from "lucide-react";
import ctaHorizonImg from "../assets/cta-horizon.jpg";
import { ConsensusSummary, PriceBasisContext } from "../types/market";
import { formatRefPrice, getRefLabel } from "../lib/goldEngine";
import { Reveal } from "./MotionPrimitives";
import { AlertModalTab } from "./AlertCenterModal";

interface CtaSectionProps {
  liveRawPrice: number | null;
  basisCtx: PriceBasisContext;
  consensus: ConsensusSummary | null;
  autoMonitor: boolean;
  onOpenAlerts: (tab?: AlertModalTab) => void;
}

export const CtaSection: React.FC<CtaSectionProps> = ({
  liveRawPrice,
  basisCtx,
  consensus,
  autoMonitor,
  onOpenAlerts,
}) => {
  const isUp = consensus?.direction === "up";
  const isNeutral = !consensus || consensus.direction === "neutral";

  return (
    <section className="relative py-16 sm:py-22">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
        <Reveal>
          <div className="relative overflow-hidden rounded-[32px] border border-[#D8B25C]/30 bg-[#0B0C10] px-6 py-14 text-center shadow-[0_32px_90px_-30px_rgba(0,0,0,0.9)] sm:px-12 sm:py-18 lg:px-20 lg:py-22">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <img
                src={ctaHorizonImg}
                alt=""
                className="h-full w-full object-cover object-bottom opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0A0B0E]/82 via-[#0A0B0E]/45 to-[#0A0B0E]/58" />
            </div>

            <div className="relative z-10 mx-auto max-w-3xl">
              {/* Live REAL status badge */}
              <div className="mb-6 inline-flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-[#D8B25C]/30 bg-[#0A0B0E]/80 px-4 py-1.5 text-xs backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-[#22C58B] animate-live-dot" />
                <span className="font-mono text-[#E7C97A] tabular-nums">
                  {getRefLabel(basisCtx.refMode)}{" "}
                  {liveRawPrice ? formatRefPrice(liveRawPrice, basisCtx) : "—"}
                </span>
                {consensus && (
                  <>
                    <span className="h-3 w-px bg-white/15" />
                    <span
                      className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${
                        isNeutral
                          ? "text-[#F0D791]"
                          : isUp
                          ? "text-[#34D89D]"
                          : "text-[#F06F7A]"
                      }`}
                    >
                      {isNeutral ? (
                        <Minus className="h-3.5 w-3.5" />
                      ) : isUp ? (
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowDownRight className="h-3.5 w-3.5" />
                      )}
                      {consensus.label}:{" "}
                      {isUp
                        ? `${consensus.upPct.toFixed(1)}%`
                        : `${consensus.downPct.toFixed(1)}%`}
                    </span>
                  </>
                )}
              </div>

              <h2 className="text-2xl font-bold leading-[1.24] tracking-[-0.02em] text-[#F5F3ED] sm:text-4xl lg:text-[2.85rem]">
                เปิดให้ Fam เฝ้าตลาดทองคำจริง
                <br />
                <span className="text-gold-gradient">แล้วแจ้งเตือนคุณเมื่อถึงจังหวะได้เปรียบ</span>
              </h2>

              <p className="mx-auto mt-4 max-w-xl text-sm leading-[1.75] text-[#C8C3B8] sm:text-base">
                ใช้งานได้ฟรีทันที ไม่ต้องสมัครสมาชิก ไม่ต้องใส่บัตรเครดิต รองรับแจ้งเตือนบนเบราว์เซอร์,
                เสียงเตือน, Telegram Bot และ Discord / Webhook JSON
              </p>

              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => onOpenAlerts("monitor")}
                  className="btn-gold inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold sm:text-base"
                >
                  <BellRing className="h-4.5 w-4.5" />
                  <span>{autoMonitor ? "จัดการแจ้งเตือนที่เปิดอยู่" : "เปิดแจ้งเตือนอัตโนมัติ"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAlerts("telegram")}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/16 bg-[#0D0F15]/85 px-6 py-3.5 text-sm font-semibold text-[#F5F3ED] backdrop-blur-md transition-colors hover:border-[#D8B25C]/45 hover:bg-white/[0.08] sm:text-base"
                >
                  <Send className="h-4 w-4 text-[#E7C97A]" />
                  <span>เชื่อมต่อ Telegram Bot จริง</span>
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
