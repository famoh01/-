import type { MouseEvent } from "react";
import Icon, { type IconName } from "./Icon";
import { delay } from "../hooks/useMotion";

const features: { icon: IconName; title: string; desc: string; tag: string }[] = [
  {
    icon: "trend",
    title: "คาดการณ์เป็นเปอร์เซ็นต์",
    desc: "ไม่ใช่แค่ขึ้นหรือลง แต่บอกชัดว่าราคาน่าจะเปลี่ยนแปลงกี่เปอร์เซ็นต์ ในกรอบเวลา 5, 15 หรือ 60 นาที",
    tag: "Core",
  },
  {
    icon: "shield",
    title: "คะแนนความมั่นใจ",
    desc: "ทุกสัญญาณมาพร้อมคะแนน 0–100% ช่วยกรองสัญญาณคุณภาพต่ำออก ก่อนคุณตัดสินใจเข้าออเดอร์",
    tag: "AI",
  },
  {
    icon: "bell",
    title: "แจ้งเตือนทันที",
    desc: "รับสัญญาณผ่าน LINE, Telegram หรืออีเมล พร้อมสรุปทิศทาง เปอร์เซ็นต์ และระดับความเสี่ยง",
    tag: "Realtime",
  },
  {
    icon: "layers",
    title: "Backtest ย้อนหลัง",
    desc: "ตรวจสอบผลการทำงานย้อนหลังสูงสุด 2 ปี ดูอัตราชนะ ค่าเฉลี่ยกำไร และกราฟ Drawdown ได้เองทั้งหมด",
    tag: "Transparent",
  },
  {
    icon: "bolt",
    title: "ประมวลผลรวดเร็ว",
    desc: "ดึงข้อมูลตลาดและประมวลผลโมเดลภายในไม่ถึง 1 วินาที เพื่อให้คุณไม่พลาดจังหวะที่สำคัญ",
    tag: "Speed",
  },
  {
    icon: "sliders",
    title: "ปรับแต่งได้ตามสไตล์",
    desc: "ตั้งกรอบเวลา เกณฑ์ความมั่นใจ และระดับความเสี่ยงของคุณเอง ระบบปรับตามกลยุทธ์ที่คุณเลือก",
    tag: "Custom",
  },
];

function handleMove(e: MouseEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

export default function Features() {
  return (
    <section id="features" className="relative py-24 sm:py-32 scroll-mt-24">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-px w-[80%] -translate-x-1/2 bg-gradient-to-r from-transparent via-gold-400/40 to-transparent" />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="reveal text-sm font-medium uppercase tracking-[0.2em] text-gold-400" style={delay(0)}>
            ฟีเจอร์
          </p>
          <h2 className="reveal mt-4 text-3xl font-bold tracking-tight sm:text-5xl" style={delay(100)}>
            ทุกสัญญาณที่คุณต้องการ <span className="text-gold-gradient">ในที่เดียว</span>
          </h2>
          <p className="reveal mt-5 text-base leading-relaxed text-white/60 sm:text-lg" style={delay(200)}>
            ออกแบบมาให้คุณเห็นภาพรวมของตลาดได้ชัดเจนในไม่กี่วินาที โดยไม่ต้องจมอยู่กับกราฟนานหลายชั่วโมง
          </p>
        </div>

        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <article
              key={f.title}
              onMouseMove={handleMove}
              className="reveal spot group glass rounded-3xl p-7 transition-[transform,border-color] duration-500 hover:-translate-y-1 hover:border-gold-400/25"
              style={delay((i % 3) * 120)}
            >
              <div className="flex items-start justify-between">
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300/20 to-gold-600/5 text-gold-300 ring-1 ring-inset ring-gold-400/20 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-[-6deg]">
                  <Icon name={f.icon} className="h-5 w-5" />
                </span>
                <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-white/50">
                  {f.tag}
                </span>
              </div>
              <h3 className="mt-6 text-lg font-semibold tracking-tight text-white">{f.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-white/60">{f.desc}</p>
              <div className="mt-6 flex items-center gap-2 text-sm font-medium text-gold-300 opacity-0 transition-all duration-500 group-hover:opacity-100">
                ดูรายละเอียด
                <Icon name="arrow" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
