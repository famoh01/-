import { useState } from "react";
import Icon from "./Icon";
import { delay } from "../hooks/useMotion";

const plans = [
  {
    name: "Starter",
    monthly: 490,
    desc: "เริ่มต้นกับสัญญาณพื้นฐานสำหรับผู้ที่เพิ่งเริ่มต้น",
    features: [
      "สัญญาณกรอบเวลา 5 และ 15 นาที",
      "คะแนนความมั่นใจพื้นฐาน",
      "แจ้งเตือนผ่าน Telegram",
      "Backtest ย้อนหลัง 3 เดือน",
    ],
    cta: "เริ่มทดลองใช้ฟรี",
    highlight: false,
  },
  {
    name: "Pro",
    monthly: 1290,
    desc: "ที่สุดสำหรับเทรดเดอร์ที่เทรดสม่ำเสมอ",
    features: [
      "สัญญาณทุกกรอบเวลา (5–60 นาที)",
      "ตัวกรองความมั่นใจขั้นสูง",
      "แจ้งเตือน LINE, Telegram และอีเมล",
      "Backtest ย้อนหลัง 2 ปี",
      "ใช้งานได้ 3 อุปกรณ์พร้อมกัน",
    ],
    cta: "เลือกแผน Pro",
    highlight: true,
  },
  {
    name: "Elite",
    monthly: 2990,
    desc: "สำหรับทีมและนักลงทุนที่ต้องการการปรับแต่งเฉพาะ",
    features: [
      "ทุกฟีเจอร์ในแผน Pro",
      "Webhook / API เชื่อมระบบเทรดของคุณ",
      "ปรับโมเดลตามกลยุทธ์เฉพาะ",
      "ผู้จัดการบัญชีและซัพพอร์ตลำดับแรก",
    ],
    cta: "คุยกับทีมขาย",
    highlight: false,
  },
];

const formatTHB = (n: number) => n.toLocaleString("th-TH");

export default function Pricing() {
  const [yearly, setYearly] = useState(false);

  return (
    <section id="pricing" className="relative scroll-mt-24 py-24 sm:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-500/10 blur-[140px]" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="reveal text-sm font-medium uppercase tracking-[0.2em] text-gold-400" style={delay(0)}>
            ราคา
          </p>
          <h2 className="reveal mt-4 text-3xl font-bold tracking-tight sm:text-5xl" style={delay(100)}>
            เลือกแผนที่เหมาะกับ <span className="text-gold-gradient">การเทรดของคุณ</span>
          </h2>
          <p className="reveal mt-5 text-base leading-relaxed text-white/60 sm:text-lg" style={delay(200)}>
            เริ่มทดลองใช้ฟรี 7 วันทุกแผน ยกเลิกได้ทุกเมื่อ ไม่มีค่าธรรมเนียมแอบแฝง
          </p>

          <div className="reveal mt-9 inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1.5" style={delay(300)} role="group" aria-label="เลือกรอบการชำระเงิน">
            <button
              type="button"
              aria-pressed={!yearly}
              onClick={() => setYearly(false)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition-all duration-500 ${
                !yearly ? "bg-white text-ink-950 shadow-lg" : "text-white/60 hover:text-white"
              }`}
            >
              รายเดือน
            </button>
            <button
              type="button"
              aria-pressed={yearly}
              onClick={() => setYearly(true)}
              className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-all duration-500 ${
                yearly ? "bg-white text-ink-950 shadow-lg" : "text-white/60 hover:text-white"
              }`}
            >
              รายปี
              <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                ประหยัด 20%
              </span>
            </button>
          </div>
        </div>

        <div className="mt-16 grid items-stretch gap-6 lg:grid-cols-3">
          {plans.map((p, i) => {
            const price = yearly ? Math.round(p.monthly * 0.8) : p.monthly;
            return (
              <article
                key={p.name}
                className={`reveal relative flex flex-col rounded-[2rem] p-8 transition-transform duration-500 hover:-translate-y-1 ${
                  p.highlight
                    ? "hairline bg-gradient-to-b from-gold-400/15 via-ink-900 to-ink-900 shadow-[0_40px_120px_-30px_rgba(240,193,90,0.45)] lg:-my-4 lg:py-12"
                    : "glass"
                }`}
                style={delay(i * 120)}
              >
                {p.highlight && (
                  <span className="btn-gold absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full px-4 py-1 text-xs font-semibold whitespace-nowrap">
                    ยอดนิยมที่สุด
                  </span>
                )}
                <div>
                  <h3 className="text-lg font-semibold text-white">{p.name}</h3>
                  <p className="mt-1.5 min-h-[2.75rem] text-sm text-white/55">{p.desc}</p>
                </div>
                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="text-lg text-white/60">฿</span>
                  <span className="text-5xl font-bold tracking-tight tabular-nums text-white transition-all duration-500">
                    {formatTHB(price)}
                  </span>
                  <span className="text-sm text-white/50">/เดือน</span>
                </div>
                <p className="mt-2 h-4 text-xs text-white/40">
                  {yearly ? `เรียกเก็บ ฿${formatTHB(price * 12)} ต่อปี` : "ยกเลิกได้ทุกเมื่อ"}
                </p>

                <a
                  href="#faq"
                  className={`mt-7 flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition-all duration-300 ${
                    p.highlight
                      ? "btn-gold"
                      : "border border-white/15 bg-white/[0.03] text-white hover:border-gold-400/40 hover:bg-white/10"
                  }`}
                >
                  {p.cta}
                  <Icon name="arrow" className="h-4 w-4" />
                </a>

                <ul className="mt-8 space-y-3.5 border-t border-white/10 pt-8">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-white/75">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-400/15 text-gold-300">
                        <Icon name="check" className="h-3 w-3" />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        <p className="reveal mt-10 flex items-center justify-center gap-2 text-center text-xs text-white/40" style={delay(200)}>
          <Icon name="lock" className="h-3.5 w-3.5" />
          ชำระเงินปลอดภัยผ่านระบบเข้ารหัสมาตรฐาน · ราคารวมภาษีมูลค่าเพิ่มแล้ว
        </p>
      </div>
    </section>
  );
}
