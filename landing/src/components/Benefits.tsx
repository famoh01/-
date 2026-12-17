import Icon, { type IconName } from "./Icon";
import { delay, useCountUp } from "../hooks/useMotion";

const benefits: { icon: IconName; title: string; desc: string }[] = [
  {
    icon: "clock",
    title: "ประหยัดเวลาการวิเคราะห์",
    desc: "ไม่ต้องนั่งดูกราฟทั้งวัน บอทสรุปทิศทางและเปอร์เซ็นต์ให้คุณในทุกช่วงเวลาที่สำคัญ",
  },
  {
    icon: "shield",
    title: "ลดการตัดสินใจด้วยอารมณ์",
    desc: "ทุกคำแนะนำมาจากข้อมูลและคะแนนความมั่นใจ ช่วยลดการเข้าออเดอร์ตามความรู้สึก",
  },
  {
    icon: "lock",
    title: "ควบคุมความเสี่ยงได้",
    desc: "ตั้งเกณฑ์ความมั่นใจขั้นต่ำและกรอบเวลาของคุณเอง เพื่อให้สัญญาณเหมาะกับพอร์ตที่สุด",
  },
];

const steps = [
  { no: "01", title: "สมัครและเลือกแผน", desc: "เริ่มทดลองใช้ฟรี 7 วัน ไม่ต้องผูกบัตรเครดิต" },
  { no: "02", title: "ตั้งค่าการแจ้งเตือน", desc: "เลือกกรอบเวลา เกณฑ์ความมั่นใจ และช่องทาง LINE หรือ Telegram" },
  { no: "03", title: "รับสัญญาณและตัดสินใจ", desc: "ทุกสัญญาณมาพร้อมทิศทาง เปอร์เซ็นต์ และคะแนนความมั่นใจ" },
];

function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const { ref, value } = useCountUp(to);
  return (
    <span ref={ref} className="tabular-nums">
      {value.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

export default function Benefits() {
  return (
    <section id="benefits" className="relative scroll-mt-24 overflow-hidden py-24 sm:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-emerald-500/10 blur-[130px] animate-drift" />
      <div className="mx-auto grid max-w-7xl items-start gap-16 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20">
        <div>
          <p className="reveal text-sm font-medium uppercase tracking-[0.2em] text-gold-400" style={delay(0)}>
            ประโยชน์
          </p>
          <h2 className="reveal mt-4 text-3xl font-bold tracking-tight sm:text-5xl" style={delay(100)}>
            เทรดอย่างมีระบบ <span className="text-gold-gradient">ไม่ใช่เดาสุ่ม</span>
          </h2>
          <p className="reveal mt-5 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg" style={delay(200)}>
            Fam ช่วยให้คุณมองเห็นความเป็นไปได้ของตลาดในรูปแบบตัวเลข เพื่อให้การตัดสินใจทุกครั้งมีเหตุผลรองรับ
          </p>

          <ul className="mt-10 space-y-4">
            {benefits.map((b, i) => (
              <li
                key={b.title}
                className="reveal glass group flex gap-5 rounded-3xl p-6 transition-[transform,border-color] duration-500 hover:-translate-y-0.5 hover:border-gold-400/25"
                style={delay(300 + i * 120)}
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold-400/10 text-gold-300 ring-1 ring-inset ring-gold-400/20 transition-transform duration-500 group-hover:scale-110">
                  <Icon name={b.icon} className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-semibold tracking-tight text-white">{b.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/60">{b.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:pt-10">
          <div className="reveal grid grid-cols-3 gap-3 sm:gap-4" style={delay(200)}>
            {[
              { to: 100, suffix: "%", label: "ผลจริงที่ถูกบันทึกและตรวจสอบได้*" },
              { to: 30, suffix: " วินาที", label: "ความถี่อัปเดตราคาจริง" },
              { to: 15, suffix: " นาที", label: "กรอบเวลาการคาดการณ์" },
            ].map((s) => (
              <div key={s.label} className="glass rounded-3xl p-4 text-center sm:p-6">
                <p className="text-2xl font-semibold tracking-tight text-gold-gradient sm:text-4xl">
                  <Counter to={s.to} suffix={s.suffix} />
                </p>
                <p className="mt-2 text-[11px] leading-snug text-white/50 sm:text-xs">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="reveal glass hairline relative mt-6 rounded-[2rem] p-7 sm:p-9" style={delay(300)}>
            <h3 className="text-lg font-semibold tracking-tight">เริ่มต้นใช้งานใน 3 ขั้นตอน</h3>
            <ol className="relative mt-8 space-y-7">
              <div aria-hidden="true" className="absolute left-[19px] top-2 bottom-2 w-px bg-gradient-to-b from-gold-400/60 via-gold-400/20 to-transparent" />
              {steps.map((s) => (
                <li key={s.no} className="relative flex gap-5 pl-0">
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink-900 text-sm font-semibold text-gold-300 ring-1 ring-gold-400/40">
                    {s.no}
                  </span>
                  <div className="pt-1">
                    <p className="font-medium text-white">{s.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-white/55">{s.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <p className="reveal mt-4 text-[11px] text-white/35" style={delay(400)}>
            * ทุกสัญญาณถูกบันทึกและตรวจผลอัตโนมัติ ผลลัพธ์ในอนาคตอาจแตกต่าง
          </p>
        </div>
      </div>
    </section>
  );
}
