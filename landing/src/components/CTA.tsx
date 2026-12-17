import Icon from "./Icon";
import { useGold } from "../hooks/useGold";
import { delay } from "../hooks/useMotion";

export default function CTA() {
  const { status, forecast, price } = useGold();
  const headline =
    forecast.ready && forecast.dir !== "flat"
      ? `ตอนนี้บอทคาดว่าทองจะ${forecast.dir === "up" ? "ขึ้น" : "ลง"} ${Math.abs(forecast.pct).toFixed(2)}% ใน 15 นาที`
      : "พร้อมเห็นทิศทางทองคำ ก่อนที่ตลาดจะขยับหรือยัง?";

  return (
    <section id="cta" className="relative px-5 py-24 sm:px-8 sm:py-32">
      <div className="reveal-scale relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] border border-gold-400/20 bg-gradient-to-br from-gold-400/20 via-ink-900 to-ink-900 px-6 py-16 text-center sm:px-14 sm:py-20">
        <div aria-hidden="true" className="grid-bg absolute inset-0 opacity-50" />
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-gold-400/30 blur-[100px] animate-drift" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-emerald-400/15 blur-[100px] animate-drift" style={{ animationDelay: "-8s" }} />

        <div className="relative">
          <span className="reveal inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-ink-950/60 px-4 py-1.5 text-xs font-medium text-gold-200" style={delay(0)}>
            <span className={`h-1.5 w-1.5 rounded-full ${status === "live" ? "animate-pulse bg-emerald-400" : "bg-gold-400"}`} />
            {price !== null ? `ราคาทองสด $${price.toFixed(2)}` : "กำลังเชื่อมต่อราคาทองคำ"}
          </span>
          <h2 className="reveal mx-auto mt-6 max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl" style={delay(120)}>
            <span className="text-gold-gradient">{headline}</span>
          </h2>
          <p className="reveal mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/65" style={delay(240)}>
            ดูสัญญาณสดและผลการทำนายจริงของระบบได้ทันที ไม่ต้องสมัครสมาชิก
          </p>

          <div className="reveal mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row" style={delay(360)}>
            <a
              href="#live"
              className="btn-gold group inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-base font-semibold"
            >
              ดูสัญญาณสดตอนนี้
              <Icon name="arrow" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </a>
            <a
              href="#showcase"
              className="glass inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-base font-medium text-white transition-colors hover:bg-white/10"
            >
              ตรวจสอบผลจริงย้อนหลัง
            </a>
            <a
              href="../"
              className="glass inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-base font-medium text-white transition-colors hover:bg-white/10"
            >
              เปิดเครื่องมือวิเคราะห์ Fam
              <Icon name="arrow" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
