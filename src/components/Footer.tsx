import React from "react";
import { BrandLogo } from "./BrandLogo";
import { FeedHealth } from "../types/market";
import { getExchangeDisplayName } from "../lib/marketApi";
import { AlertModalTab } from "./AlertCenterModal";

interface FooterProps {
  health: FeedHealth;
  onOpenAlerts: (tab?: AlertModalTab) => void;
}

export const Footer: React.FC<FooterProps> = ({ health, onOpenAlerts }) => {
  const feedBadges = [
    { label: "XAU Spot", ok: health.spot.ok },
    { label: getExchangeDisplayName(health.candles.source).split(" ")[0], ok: health.candles.ok },
    { label: health.ws.connected ? "WS Tick" : "REST Poll", ok: health.ws.connected || health.candles.ok },
    { label: "สมาคมฯ 96.5%", ok: health.thaiGold.ok },
    { label: "ECB DXY", ok: health.macro.ok },
  ];

  return (
    <footer className="border-t border-white/[0.08] bg-[#08090C] pt-14 pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-start">
          <div className="max-w-md">
            <a href="#top" aria-label="Fam กลับไปด้านบน" className="inline-block rounded-lg">
              <BrandLogo showSub />
            </a>
            <p className="mt-3.5 text-sm leading-[1.7] text-[#A8A397]">
              เครื่องมือวิเคราะห์เปอร์เซ็นต์ความน่าจะเป็นราคาทองคำ (XAU/USD, PAXG/USDT และทองแท่ง 96.5%)
              แบบเรียลไทม์ คำนวณจากข้อมูลตลาดจริง 100% ฝั่งเบราว์เซอร์ของคุณ
            </p>
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-4 text-sm text-[#A8A397]">
            <a href="#top" className="transition-colors hover:text-[#F5F3ED]">
              เทอร์มินัลสด
            </a>
            <a href="#matrix" className="transition-colors hover:text-[#F5F3ED]">
              ภาพรวม 6 TF
            </a>
            <a href="#workbench" className="transition-colors hover:text-[#F5F3ED]">
              กราฟ & Backtest
            </a>
            <a href="#methodology" className="transition-colors hover:text-[#F5F3ED]">
              วิธีคำนวณ
            </a>
            <a href="#faq" className="transition-colors hover:text-[#F5F3ED]">
              คำถามที่พบบ่อย
            </a>
            <a href="./landing/" className="transition-colors hover:text-[#F5F3ED]">
              หน้าแนะนำเว็บไซต์
            </a>
            <button
              type="button"
              onClick={() => onOpenAlerts("sources")}
              className="cursor-pointer text-[#E7C97A] transition-colors hover:text-[#F3DFA6]"
            >
              สถานะ API
            </button>
          </div>
        </div>

        {/* Live Feed Status Strip */}
        <div className="mt-10 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium text-[#8E897E]">สถานะการเชื่อมต่อจริง:</span>
          {feedBadges.map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={() => onOpenAlerts("sources")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1 font-mono text-[11px] text-[#C6C1B6] transition-colors hover:border-[#D8B25C]/35"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  b.ok ? "bg-[#22C58B]" : "bg-[#D8B25C]"
                }`}
              />
              {b.label}
            </button>
          ))}
        </div>

        {/* Honest Risk Disclosure */}
        <div
          id="risk-disclosure"
          className="mt-8 rounded-2xl border border-white/[0.06] bg-white/[0.015] px-5 py-4 text-[11.5px] leading-[1.7] text-[#8E897E]"
        >
          <strong className="font-semibold text-[#B8B3A7]">คำเตือนความเสี่ยง (Risk Disclosure):</strong>{" "}
          การซื้อขายทองคำ (XAU/USD, PAXG/USDT, Gold Online Futures และทองคำแท่ง) มีความเสี่ยงสูงและอาจก่อให้เกิดการขาดทุนได้
          ตัวเลขเปอร์เซ็นต์ขึ้น-ลง แนว SL/TP และผล Backtest บน Fam คำนวณจากตัวชี้วัดทางเทคนิคและข้อมูลสาธารณะเพื่อประกอบการตัดสินใจเท่านั้น
          ไม่ใช่คำแนะนำการลงทุนหรือการรับประกันผลตอบแทนในอนาคต Fam ไม่มีระบบรับฝากเงินและไม่ส่งคำสั่งซื้อขายแทนคุณ
          โปรดตรวจสอบราคาจากโบรกเกอร์หรือร้านทองของคุณก่อนทำรายการทุกครั้ง
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] pt-5 text-xs text-[#8E897E] sm:flex-row">
          <p>© {new Date().getFullYear()} Fam Gold Bot. ใช้งานได้จริงด้วยข้อมูลตลาดสาธารณะ</p>
          <p className="font-mono text-[10.5px]">
            ข้อมูลจาก Gold-API • Binance Vision • OKX • Kraken • chnwt.dev • Frankfurter ECB
          </p>
        </div>
      </div>
    </footer>
  );
};
