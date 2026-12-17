import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, BellRing, Minus, X } from "lucide-react";
import { TriggeredAlert } from "../types/market";
import { formatThaiTime } from "../lib/goldEngine";
import { LUXURY_EASE } from "./MotionPrimitives";

interface AlertToastProps {
  alert: TriggeredAlert | null;
  onDismiss: () => void;
}

export const AlertToast: React.FC<AlertToastProps> = ({ alert, onDismiss }) => {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 left-4 z-[65] flex justify-end sm:bottom-6 sm:right-6 sm:left-auto"
    >
      <AnimatePresence>
        {alert && (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.3, ease: LUXURY_EASE }}
            className="glass-vault-gold pointer-events-auto w-full max-w-sm overflow-hidden rounded-2xl p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#D8B25C]/18 text-[#F0D791]">
                  <BellRing className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#F5F3ED]">{alert.title}</div>
                  <div className="font-mono text-[10px] text-[#A8A397]">
                    {formatThaiTime(alert.timestamp, "clock")} น. • ส่งผ่าน{" "}
                    {alert.channelsSent.join(", ")}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismiss}
                aria-label="ปิดการแจ้งเตือน"
                className="cursor-pointer rounded-lg p-1 text-[#9E998E] transition-colors hover:bg-white/[0.06] hover:text-[#F5F3ED]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 rounded-xl border border-white/[0.08] bg-[#0A0B0E]/82 px-3.5 py-2.5 text-xs">
              {alert.upPct !== undefined && alert.downPct !== undefined ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 font-mono font-bold tabular-nums ${
                      alert.direction === "neutral"
                        ? "text-[#F0D791]"
                        : alert.direction === "up"
                        ? "text-[#34D89D]"
                        : "text-[#F06F7A]"
                    }`}
                  >
                    {alert.direction === "neutral" ? (
                      <Minus className="h-3.5 w-3.5" />
                    ) : alert.direction === "up" ? (
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5" />
                    )}
                    ขึ้น {alert.upPct.toFixed(1)}% / ลง {alert.downPct.toFixed(1)}%
                  </span>
                  <span className="font-mono text-[#E7C97A] tabular-nums">{alert.priceText}</span>
                </div>
              ) : (
                <div className="font-mono font-bold text-[#E7C97A] tabular-nums">
                  {alert.priceText}
                </div>
              )}
              <p className="mt-1 text-[11px] leading-[1.5] text-[#C6C1B6]">{alert.detail}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
