import React, { useState } from "react";
import { Check, Code2, Copy, Database, ShieldCheck } from "lucide-react";
import vaultPrismImg from "../assets/vault-prism.jpg";
import { MODEL_WEIGHTS } from "../data/faqData";
import { FeedHealth } from "../types/market";
import { getExchangeDisplayName } from "../lib/marketApi";
import { Reveal, SectionHeader } from "./MotionPrimitives";

interface MethodologySectionProps {
  liveWebhookJson: string | null;
  health: FeedHealth;
}

export const MethodologySection: React.FC<MethodologySectionProps> = ({
  liveWebhookJson,
  health,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!liveWebhookJson) return;
    navigator.clipboard?.writeText(liveWebhookJson).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      id="methodology"
      className="relative border-y border-white/[0.06] bg-[#0D0F14]/70 py-18 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
        <SectionHeader
          eyebrow="โปร่งใส ตรวจสอบสูตรได้จริง"
          title={
            <>
              เปอร์เซ็นต์ขึ้น-ลงมาจากไหน?
              <br />
              <span className="text-gold-gradient">เปิดเผยทั้งน้ำหนักสูตรและแหล่งข้อมูล</span>
            </>
          }
          description="ไม่มีกล่องดำ ไม่มีตัวเลขสุ่ม ทุกเปอร์เซ็นต์คำนวณจาก 6 ปัจจัยเชิงปริมาณรวม 100% บนแท่งเทียนจริงในเบราว์เซอร์ของคุณ"
        />

        <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-12">
          {/* Left: Bespoke Visual + Data Sources */}
          <Reveal className="lg:col-span-5">
            <div className="relative flex h-full min-h-[380px] flex-col justify-end overflow-hidden rounded-[28px] border border-[#D8B25C]/24 bg-[#0B0C10]">
              <img
                src={vaultPrismImg}
                alt="แท่งทองคำขัดเงาและกระจกรมควันสื่อถึงความโปร่งใสและความแม่นยำในการวิเคราะห์"
                className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0E] via-[#0A0B0E]/72 to-[#0A0B0E]/20" />
              <div className="relative z-10 p-6 sm:p-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#D8B25C]/35 bg-[#0A0B0E]/80 px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#F0D791] backdrop-blur-md">
                  <Database className="h-3.5 w-3.5" />
                  Live Data Pipeline
                </div>
                <h3 className="mt-3 text-xl font-bold leading-[1.3] text-[#F5F3ED]">
                  4 แหล่งข้อมูลจริงพร้อมระบบสลับสำรองอัตโนมัติ
                </h3>
                <ul className="mt-4 space-y-2.5 text-xs text-[#D6D1C6]">
                  <li className="flex items-start justify-between gap-3 border-b border-white/10 pb-2">
                    <span>1. XAU/USD Spot โลก</span>
                    <span className={`font-mono ${health.spot.ok ? "text-[#34D89D]" : "text-[#A8A397]"}`}>
                      Gold-API {health.spot.ok ? "●" : "○"}
                    </span>
                  </li>
                  <li className="flex items-start justify-between gap-3 border-b border-white/10 pb-2">
                    <span>2. แท่งเทียน 6 TF & WS สด</span>
                    <span className={`font-mono ${health.candles.ok ? "text-[#34D89D]" : "text-[#F06F7A]"}`}>
                      {getExchangeDisplayName(health.candles.source).split(" ")[0]}{" "}
                      {health.candles.ok ? "●" : "○"}
                    </span>
                  </li>
                  <li className="flex items-start justify-between gap-3 border-b border-white/10 pb-2">
                    <span>3. ทองแท่ง & รูปพรรณ 96.5%</span>
                    <span className={`font-mono ${health.thaiGold.ok ? "text-[#34D89D]" : "text-[#A8A397]"}`}>
                      สมาคมค้าทองคำ {health.thaiGold.ok ? "●" : "○"}
                    </span>
                  </li>
                  <li className="flex items-start justify-between gap-3">
                    <span>4. USD/THB & ICE DXY</span>
                    <span className={`font-mono ${health.macro.ok ? "text-[#34D89D]" : "text-[#A8A397]"}`}>
                      Frankfurter ECB {health.macro.ok ? "●" : "○"}
                    </span>
                  </li>
                </ul>
                <p className="mt-3.5 flex items-center gap-1.5 text-[11px] text-[#A8A397]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#D8B25C]" />
                  <span>หาก Binance Vision ขัดข้อง ระบบสลับไป OKX (XAUT/USDT) และ Kraken (PAXG/USD) อัตโนมัติ</span>
                </p>
              </div>
            </div>
          </Reveal>

          {/* Right: 6-Factor Weights */}
          <Reveal delay={0.08} className="lg:col-span-7">
            <div className="glass-vault flex h-full flex-col justify-between rounded-[28px] p-6 sm:p-7">
              <div>
                <h3 className="text-lg font-bold text-[#F5F3ED] sm:text-xl">
                  สัดส่วนน้ำหนักโมเดลความน่าจะเป็น (รวม 100%)
                </h3>
                <p className="mt-1 text-xs leading-[1.6] text-[#A8A397] sm:text-sm">
                  คะแนนรวมถูกแปลงผ่านฟังก์ชัน Sigmoid ให้อยู่ในช่วง{" "}
                  <span className="font-mono text-[#E7C97A]">12%–88%</span> และลดทอนกลับใกล้ 50/50
                  เมื่อ <span className="font-mono text-[#E7C97A]">ADX &lt; 17</span> (ตลาดไซด์เวย์)
                </p>

                <div className="mt-5 space-y-3.5">
                  {MODEL_WEIGHTS.map((item) => (
                    <div key={item.name} className="rounded-xl border border-white/[0.06] bg-[#0A0C10]/75 p-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                        <span className="font-semibold text-[#F5F3ED]">{item.name}</span>
                        <span className="font-mono font-bold text-[#E7C97A]">{item.weight}%</span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#C1963C] to-[#F3DFA6]"
                          style={{ width: `${item.weight * 3.2}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11.5px] leading-[1.55] text-[#A8A397]">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>

          {/* Bottom: Real LIVE JSON Webhook Payload */}
          <Reveal delay={0.12} className="min-w-0 lg:col-span-12">
            <div className="glass-vault grid items-center gap-6 rounded-[26px] p-6 lg:grid-cols-12 lg:p-7">
              <div className="min-w-0 lg:col-span-5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#E7C97A]">
                  <Code2 className="h-4 w-4" />
                  <span>Live JSON Payload (ของจริงขณะนี้)</span>
                </div>
                <h3 className="mt-2 text-lg font-bold text-[#F5F3ED] sm:text-xl">
                  ส่งต่อเข้า MT5 EA, n8n หรือ Discord Webhook ได้ทันที
                </h3>
                <p className="mt-2 text-xs leading-[1.7] text-[#B8B3A7] sm:text-sm">
                  ด้านขวาคือ JSON สดจากราคาทองคำปัจจุบัน ไม่ใช่ตัวอย่างคงที่ เมื่อคุณเปิดแจ้งเตือนและใส่
                  Webhook URL ระบบจะส่งก้อนข้อมูลนี้แบบ <span className="font-mono text-[#F5F3ED]">POST</span>{" "}
                  ทันทีที่สัญญาณผ่านเกณฑ์ (รองรับ Discord Webhook โดยแปลงเป็นข้อความอัตโนมัติ)
                </p>
              </div>
              <div className="min-w-0 lg:col-span-7">
                <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#08090C] p-4">
                  <div className="mb-2 flex items-center justify-between border-b border-white/[0.07] pb-2">
                    <span className="font-mono text-[11px] text-[#34D89D]">
                      ● Live Output — XAUUSD
                    </span>
                    <button
                      type="button"
                      disabled={!liveWebhookJson}
                      onClick={handleCopy}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#E2DDD2] transition-colors hover:border-[#D8B25C]/40 hover:text-[#F0D791] disabled:opacity-50"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#34D89D]" />
                          <span>คัดลอกแล้ว</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>คัดลอก JSON สด</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="max-h-[220px] overflow-auto font-mono text-[11px] leading-[1.6] text-[#D7D2C6]">
                    <code>{liveWebhookJson ?? "// กำลังรอข้อมูลสดจากตลาดทองคำ..."}</code>
                  </pre>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
