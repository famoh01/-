import Icon from "./Icon";
import { delay } from "../hooks/useMotion";

const reviews = [
  {
    name: "สมชาย วงศ์ไทย",
    initials: "สช",
    role: "นักลงทุนอิสระ · เทรดทองมา 6 ปี",
    quote:
      "เมื่อก่อนผมเทรดทองด้วยความรู้สึกล้วน ๆ พอใช้ Fam แล้วเห็นชัดว่าสัญญาณบอกทั้งทิศทางและขนาดการเคลื่อนไหว ทำให้วางแผนจุดเข้าออกได้ดีขึ้นมาก",
  },
  {
    name: "พิมพ์ชนก ลีลาวัฒน์",
    initials: "พช",
    role: "เทรดเดอร์ประจำ · Day Trade",
    quote:
      "ฟีเจอร์คะแนนความมั่นใจช่วยให้ไม่เข้าออเดอร์มั่ว ๆ ตอนตลาดผันผวน การแจ้งเตือนเข้า LINE ไวมาก แทบไม่เคยพลาดจังหวะ",
  },
  {
    name: "ธนพล กิตติพัฒน์",
    initials: "ธพ",
    role: "อดีตนักวิเคราะห์การเงิน",
    quote:
      "สิ่งที่ทำให้ผมเชื่อถือคือ Backtest ที่เปิดให้ตรวจสอบได้เอง ทุกการคาดการณ์มีบันทึกชัดเจน นี่คือเหตุผลที่ผมตัดสินใจสมัครแผน Pro",
  },
];

export default function Testimonials() {
  return (
    <section id="testimonials" className="relative scroll-mt-24 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="reveal text-sm font-medium uppercase tracking-[0.2em] text-gold-400" style={delay(0)}>
            รีวิวจากผู้ใช้จริง
          </p>
          <h2 className="reveal mt-4 text-3xl font-bold tracking-tight sm:text-5xl" style={delay(100)}>
            นักเทรดพูดถึง <span className="text-gold-gradient">Fam</span>
          </h2>
          <div className="reveal mt-5 flex items-center justify-center gap-1" style={delay(200)} aria-label="คะแนนเฉลี่ย 4.9 จาก 5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Icon key={i} name="star" className="h-4 w-4 fill-gold-400 text-gold-400" />
            ))}
            <span className="ml-2 text-sm text-white/60">ตัวอย่างประสบการณ์การใช้งาน</span>
          </div>
        </div>

        <div className="mt-16 grid gap-5 md:grid-cols-3">
          {reviews.map((r, i) => (
            <figure
              key={r.name}
              className={`reveal spot glass group flex flex-col rounded-3xl p-7 transition-[transform,border-color] duration-500 hover:-translate-y-1 hover:border-gold-400/25 ${
                i === 1 ? "md:-translate-y-6 md:hover:-translate-y-7" : ""
              }`}
              style={delay(i * 120)}
            >
              <div className="flex gap-1" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, s) => (
                  <Icon key={s} name="star" className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
                ))}
              </div>
              <blockquote className="mt-5 flex-1 text-[15px] leading-relaxed text-white/80">
                <p>“{r.quote}”</p>
              </blockquote>
              <figcaption className="mt-8 flex items-center gap-3 border-t border-white/10 pt-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-gold-200 via-gold-400 to-gold-600 text-sm font-semibold text-ink-950 transition-transform duration-500 group-hover:scale-110">
                  {r.initials}
                </span>
                <span>
                  <span className="block text-sm font-medium text-white">{r.name}</span>
                  <span className="block text-xs text-white/50">{r.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
