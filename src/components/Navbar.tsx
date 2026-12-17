import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { BellRing, Menu, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { LUXURY_EASE } from "./MotionPrimitives";
import { PriceBasisContext } from "../types/market";
import { formatRefPrice, getRefLabel } from "../lib/goldEngine";

interface NavbarProps {
  liveRawPrice: number | null;
  changePct24h: number | null;
  basisCtx: PriceBasisContext;
  autoMonitor: boolean;
  wsConnected: boolean;
  onOpenAlerts: (tab?: "monitor" | "telegram" | "webhook" | "sources") => void;
}

const NAV_LINKS = [
  { label: "เทอร์มินัลสด", href: "#top" },
  { label: "ภาพรวม 6 TF", href: "#matrix" },
  { label: "กราฟ & Backtest", href: "#workbench" },
  { label: "วิธีคำนวณ", href: "#methodology" },
  { label: "คำถาม", href: "#faq" },
];

export const Navbar: React.FC<NavbarProps> = ({
  liveRawPrice,
  changePct24h,
  basisCtx,
  autoMonitor,
  wsConnected,
  onOpenAlerts,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const priceText = liveRawPrice ? formatRefPrice(liveRawPrice, basisCtx) : "—";
  const isPos = (changePct24h ?? 0) >= 0;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || mobileOpen
          ? "border-b border-white/[0.08] bg-[#0A0B0E]/86 backdrop-blur-xl shadow-[0_12px_40px_-20px_rgba(0,0,0,0.85)]"
          : "border-b border-transparent bg-[#0A0B0E]/40 backdrop-blur-sm"
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-[#D8B25C] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0A0B0E]"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>

      {/* Scroll progress hairline */}
      <motion.div
        style={{ scaleX }}
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] origin-left bg-gradient-to-r from-[#D8B25C]/20 via-[#E7C97A] to-[#D8B25C]/30"
        aria-hidden="true"
      />

      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-3 px-4 sm:px-8 lg:px-10">
        <div className="flex items-center gap-4">
          <a
            href="#top"
            aria-label="Fam หน้าแรก"
            className="rounded-lg transition-opacity hover:opacity-90"
          >
            <BrandLogo />
          </a>

          {/* Compact live price pill on desktop */}
          {liveRawPrice !== null && (
            <button
              type="button"
              onClick={() => onOpenAlerts("sources")}
              title="ดูสถานะการเชื่อมต่อข้อมูลสด"
              className="hidden cursor-pointer items-center gap-2 rounded-full border border-white/[0.09] bg-[#12151C]/90 px-3 py-1.5 text-xs transition-colors hover:border-[#D8B25C]/40 xl:inline-flex"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  wsConnected ? "bg-[#22C58B] animate-live-dot" : "bg-[#D8B25C]"
                }`}
              />
              <span className="font-mono text-[10.5px] text-[#A8A397]">
                {getRefLabel(basisCtx.refMode)}
              </span>
              <span className="font-mono font-bold text-[#F5F3ED] tabular-nums">{priceText}</span>
              {changePct24h !== null && (
                <span
                  className={`font-mono text-[10.5px] font-semibold tabular-nums ${
                    isPos ? "text-[#34D89D]" : "text-[#F06F7A]"
                  }`}
                >
                  {isPos ? "+" : ""}
                  {changePct24h.toFixed(2)}%
                </span>
              )}
            </button>
          )}
        </div>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="เมนูหลัก">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#C2BDB2] transition-colors duration-200 hover:bg-white/[0.04] hover:text-[#F5F3ED]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <button
            type="button"
            onClick={() => onOpenAlerts("sources")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-[#D6D1C6] transition-colors hover:border-white/20 hover:text-[#F5F3ED]"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                wsConnected ? "bg-[#22C58B] animate-live-dot" : "bg-[#D8B25C]"
              }`}
            />
            <span>{wsConnected ? "WS สด" : "REST สด"}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenAlerts("monitor")}
            className="btn-gold group inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
          >
            <BellRing className="h-4 w-4" />
            <span>{autoMonitor ? "แจ้งเตือนเปิดอยู่" : "ตั้งค่าแจ้งเตือนจริง"}</span>
            {autoMonitor && (
              <span className="h-2 w-2 rounded-full bg-[#0A0B0E] ring-2 ring-[#22C58B]" />
            )}
          </button>
        </div>

        {/* Mobile menu trigger */}
        <div className="flex items-center gap-2 md:hidden">
          {liveRawPrice !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-mono text-xs font-bold text-[#F5F3ED] tabular-nums">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  wsConnected ? "bg-[#22C58B] animate-live-dot" : "bg-[#D8B25C]"
                }`}
              />
              {priceText}
            </span>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "ปิดเมนู" : "เปิดเมนู"}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#F5F3ED] transition-colors hover:bg-white/[0.08]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            className="overflow-hidden border-t border-white/[0.07] bg-[#0B0C10]/96 backdrop-blur-2xl md:hidden"
          >
            <nav className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-5" aria-label="เมนูมือถือ">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-4 py-3 text-base font-medium text-[#D6D1C6] transition-colors hover:bg-white/[0.05] hover:text-[#F5F3ED]"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-4 flex flex-col gap-2.5 border-t border-white/[0.08] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAlerts("telegram");
                  }}
                  className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-white/12 bg-white/[0.03] px-4 py-3 text-sm font-semibold text-[#F5F3ED]"
                >
                  เชื่อมต่อ Telegram / Webhook
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAlerts("monitor");
                  }}
                  className="btn-gold inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
                >
                  <BellRing className="h-4 w-4" />
                  <span>{autoMonitor ? "แจ้งเตือนเปิดอยู่ — ตั้งค่า" : "เปิดแจ้งเตือนอัตโนมัติ"}</span>
                </button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
