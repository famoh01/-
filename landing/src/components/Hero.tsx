import type { CSSProperties } from "react";
import Icon from "./Icon";
import LiveChart from "./LiveChart";
import { delay } from "../hooks/useMotion";

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pb-24 pt-32 sm:pt-40 lg:pb-36">
      <div aria-hidden="true" className="grid-bg pointer-events-none absolute inset-0 opacity-60" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[560px] w-[560px] -translate-x-1/2 rounded-full bg-gold-500/20 blur-[120px] animate-drift"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-48 -left-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-[110px] animate-drift"
        style={{ animationDelay: "-6s" } as CSSProperties}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 -right-24 h-80 w-80 rounded-full bg-amber-300/10 blur-[110px] animate-drift"
        style={{ animationDelay: "-12s" } as CSSProperties}
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <span
            className="reveal inline-flex items-center gap-2 rounded-full border border-gold-400/25 bg-gold-400/[0.06] px-4 py-1.5 text-xs font-medium text-gold-200"
            style={delay(0)}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
            ราคาทองคำสดจากตลาดจริง · ใช้งานได้ทันที
          </span>

          <h1
            className="reveal mt-6 text-4xl font-bold leading-[1.18] tracking-tight sm:text-5xl lg:text-[3.6rem]"
            style={delay(120)}
          >
            ทองคำจะขึ้นหรือลง?
            <br />
            บอทบอก
            <span className="text-gold-gradient"> ให้เป็นเปอร์เซ็นต์</span>
          </h1>

          <p className="reveal mt-6 max-w-xl text-base leading-relaxed text-white/65 sm:text-lg" style={delay(240)}>
            Fam ดึงราคาทองคำ XAU/USD จริงทุก 30 วินาที วิเคราะห์การเคลื่อนไหวด้วยข้อมูลที่เก็บสะสม แล้วบอกคุณว่าราคาน่าจะ
            <span className="text-white"> ขึ้นหรือลงกี่เปอร์เซ็นต์ใน 15 นาที</span> พร้อมบันทึกผลจริงทุกสัญญาณให้ตรวจสอบได้
          </p>

          <div className="reveal mt-9 flex flex-col gap-3 sm:flex-row sm:items-center" style={delay(360)}>
            <a
              href="#live"
              className="btn-gold group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full px-7 py-3.5 text-base font-semibold"
            >
              ดูสัญญาณสดตอนนี้
              <Icon name="arrow" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </a>
            <a
              href="#showcase"
              className="glass group inline-flex items-center justify-center gap-3 rounded-full px-6 py-3.5 text-base font-medium text-white transition-colors duration-300 hover:bg-white/10"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 transition-transform duration-300 group-hover:scale-110">
                <Icon name="layers" className="h-3.5 w-3.5" />
              </span>
              ตรวจสอบผลย้อนหลัง
            </a>
          </div>

          <ul className="reveal mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/60" style={delay(480)}>
            {["ไม่ต้องสมัครสมาชิกเพื่อดูราคา", "ข้อมูลราคาอัปเดตทุก 30 วินาที", "บันทึกผลจริงของทุกสัญญาณ"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold-400/15 text-gold-300">
                  <Icon name="check" className="h-3 w-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div id="live" className="reveal-scale relative mx-auto w-full max-w-xl scroll-mt-28 lg:max-w-none" style={delay(300)}>
          <div aria-hidden="true" className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-gold-400/20 via-transparent to-emerald-400/10 blur-2xl" />
          <LiveChart />
        </div>
      </div>
    </section>
  );
}
