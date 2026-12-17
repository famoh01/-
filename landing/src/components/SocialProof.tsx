import { delay } from "../hooks/useMotion";

const badges = [
  "ราคาทองคำสปอตจริง XAU/USD",
  "อัปเดตทุก 1 นาที",
  "รองรับ XAU/USD",
  "แจ้งเตือน LINE & Telegram",
  "เข้ารหัสข้อมูล AES-256",
  "ระบบทำงาน 24/7",
  "คะแนนความมั่นใจทุกสัญญาณ",
];

const stats = [
  { value: "30 วินาที", label: "ความถี่อัปเดตราคาจริง" },
  { value: "15 นาที", label: "กรอบเวลาของแต่ละสัญญาณ" },
  { value: "100%", label: "สัญญาณถูกบันทึกอัตโนมัติ" },
  { value: "0 บาท", label: "ค่าใช้จ่ายในการดูราคาสด" },
];

export default function SocialProof() {
  return (
    <section aria-label="ความน่าเชื่อถือ" className="relative border-y border-white/5 bg-ink-900/60 py-14">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <p className="reveal text-center text-sm text-white/50" style={delay(0)}>
          ข้อมูลราคาทองคำจากตลาดจริง ตรวจสอบผลได้ด้วยตัวเอง
        </p>

        <div className="relative mt-8 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
          <div className="flex w-max animate-marquee gap-4 hover:[animation-play-state:paused]">
            {[...badges, ...badges].map((b, i) => (
              <span
                key={`${b}-${i}`}
                className="glass flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full px-5 py-2.5 text-sm text-white/75 transition-colors duration-300 hover:text-gold-200"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-gold-400" aria-hidden="true" />
                {b}
              </span>
            ))}
          </div>
        </div>

        <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 lg:grid-cols-4">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className="reveal bg-ink-950/80 px-6 py-8 text-center sm:py-10"
              style={delay(i * 100)}
            >
              <dt className="order-2 mt-2 text-xs text-white/50 sm:text-sm">{s.label}</dt>
              <dd className="text-2xl font-semibold tracking-tight text-gold-gradient sm:text-3xl">{s.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-center text-[11px] text-white/35">
          ข้อมูลราคาจาก Gold-API.com · ผลลัพธ์ในอนาคตอาจแตกต่างจากที่ผ่านมา
        </p>
      </div>
    </section>
  );
}
