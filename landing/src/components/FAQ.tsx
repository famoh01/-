import Icon from "./Icon";
import { delay } from "../hooks/useMotion";

const faqs = [
  {
    q: "บอทนี้รับประกันกำไรได้ไหม?",
    a: "ไม่ได้ครับ/ค่ะ Fam เป็นเครื่องมือวิเคราะห์และคาดการณ์การเคลื่อนไหวของราคาเท่านั้น การลงทุนในทองคำมีความเสี่ยงสูง ผลลัพธ์ในอดีตหรือผลจำลองไม่ได้รับประกันผลในอนาคต ควรตั้งเป้าหมายและจำกัดความเสี่ยงของตัวเองเสมอ",
  },
  {
    q: "ต้องมีความรู้เรื่องการเทรดมาก่อนไหม?",
    a: "ไม่จำเป็น สัญญาณทุกสัญญาณแสดงทิศทาง เปอร์เซ็นต์ และคะแนนความมั่นใจในรูปแบบที่อ่านง่าย แต่แนะนำให้ศึกษาการบริหารความเสี่ยงควบคู่กันไปด้วย",
  },
  {
    q: "ใช้กับแพลตฟอร์มหรือโบรกเกอร์ไหนได้บ้าง?",
    a: "Fam ทำงานเป็นระบบแจ้งเตือนและแดชบอร์ดแยกต่างหาก คุณสามารถนำสัญญาณไปใช้กับโบรกเกอร์ใดก็ได้ที่คุณใช้งานอยู่ แผน Elite รองรับการเชื่อมต่อ Webhook / API",
  },
  {
    q: "ข้อมูลทองคำมาจากไหน และอัปเดตบ่อยแค่ไหน?",
    a: "ข้อมูลราคาดึงจากผู้ให้บริการข้อมูลตลาดที่เชื่อถือได้ และอัปเดตสัญญาณทุก 1 นาที ระบบจะแสดงเวลาของข้อมูลล่าสุดในทุกสัญญาณ",
  },
  {
    q: "ยกเลิกการสมัครได้เมื่อไหร่ และมีค่าปรับไหม?",
    a: "ยกเลิกได้ทุกเมื่อจากหน้าบัญชีของคุณ ไม่มีค่าปรับหรือค่าธรรมเนียมแอบแฝง หากยกเลิกระหว่างรอบ บริการจะใช้ได้จนถึงสิ้นรอบที่ชำระแล้ว",
  },
  {
    q: "ข้อมูลและการชำระเงินของฉันปลอดภัยไหม?",
    a: "ข้อมูลทั้งหมดถูกเข้ารหัสด้วยมาตรฐาน AES-256 และการชำระเงินดำเนินการผ่านผู้ให้บริการที่ได้มาตรฐาน เราไม่เก็บข้อมูลบัตรของคุณไว้ในระบบ",
  },
];

export default function FAQ() {
  return (
    <section id="faq" className="relative scroll-mt-24 py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="reveal text-sm font-medium uppercase tracking-[0.2em] text-gold-400" style={delay(0)}>
            คำถามที่พบบ่อย
          </p>
          <h2 className="reveal mt-4 text-3xl font-bold tracking-tight sm:text-5xl" style={delay(100)}>
            มีข้อสงสัย? <span className="text-gold-gradient">เรามีคำตอบ</span>
          </h2>
          <p className="reveal mt-5 text-base leading-relaxed text-white/60" style={delay(200)}>
            หากยังไม่พบคำตอบที่ต้องการ ทีมซัพพอร์ตพร้อมช่วยเหลือทุกวันตั้งแต่ 9:00 – 21:00 น.
          </p>
          <a
            href="mailto:support@test.example"
            className="reveal glass mt-8 inline-flex items-center gap-3 rounded-full px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-white/10"
            style={delay(300)}
          >
            <Icon name="mail" className="h-4 w-4 text-gold-300" />
            support@test.example
          </a>
        </div>

        <div className="space-y-3">
          {faqs.map((f, i) => (
            <details
              key={f.q}
              className="reveal glass group rounded-2xl transition-colors duration-300 open:border-gold-400/25 open:bg-white/[0.06]"
              style={delay(i * 80)}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-2xl px-6 py-5 text-left text-base font-medium text-white marker:content-none [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 text-gold-300 transition-all duration-500 group-open:rotate-45 group-open:border-gold-400/40 group-open:bg-gold-400/10">
                  <Icon name="plus" className="h-4 w-4" />
                </span>
              </summary>
              <div className="grid transition-all duration-500 group-open:animate-fade-up">
                <p className="px-6 pb-6 text-sm leading-relaxed text-white/65">{f.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
