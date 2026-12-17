import Icon from "./Icon";

const columns = [
  {
    title: "ผลิตภัณฑ์",
    links: [
      { label: "ฟีเจอร์", href: "#features" },
      { label: "การทำงาน", href: "#showcase" },
      { label: "ราคา", href: "#pricing" },
      { label: "Backtest", href: "#showcase" },
    ],
  },
  {
    title: "บริษัท",
    links: [
      { label: "เกี่ยวกับเรา", href: "#top" },
      { label: "รีวิว", href: "#testimonials" },
      { label: "ร่วมงานกับเรา", href: "#top" },
    ],
  },
  {
    title: "ช่วยเหลือ",
    links: [
      { label: "คำถามที่พบบ่อย", href: "#faq" },
      { label: "ศูนย์ช่วยเหลือ", href: "#faq" },
      { label: "นโยบายความเป็นส่วนตัว", href: "#top" },
      { label: "ข้อกำหนดการใช้งาน", href: "#top" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative border-t border-white/10 bg-ink-900/60 pt-16 pb-10">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <a href="#top" className="inline-flex items-center gap-2.5" aria-label="Fam กลับขึ้นด้านบน">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-gold-200 via-gold-400 to-gold-600 text-ink-950">
                <Icon name="gold" className="h-5 w-5" />
              </span>
              <span className="text-lg font-semibold tracking-tight">
                Fam<span className="text-gold-400">.</span>
              </span>
            </a>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/55">
              บอทบอกเปอร์เซ็นต์การเคลื่อนไหวของราคาทองคำ ว่าจะขึ้นหรือลงกี่เปอร์เซ็นต์ พร้อมคะแนนความมั่นใจทุกสัญญาณ
            </p>
            <div className="mt-6 flex gap-3">
              {["LINE", "TG", "YT"].map((s) => (
                <a
                  key={s}
                  href="#top"
                  aria-label={`ติดตามเราบน ${s}`}
                  className="glass flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold text-white/70 transition-all duration-300 hover:-translate-y-0.5 hover:text-gold-300"
                >
                  {s}
                </a>
              ))}
            </div>
          </div>

          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h3 className="text-sm font-semibold text-white">{c.title}</h3>
              <ul className="mt-5 space-y-3">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="group inline-flex items-center gap-1.5 text-sm text-white/55 transition-colors duration-300 hover:text-gold-300">
                      <span className="h-px w-0 bg-gold-400 transition-all duration-300 group-hover:w-3" aria-hidden="true" />
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="glass mt-14 rounded-2xl p-5 text-xs leading-relaxed text-white/50 sm:p-6">
          <p>
            <span className="font-semibold text-gold-300">ข้อความแจ้งความเสี่ยง:</span>{" "}
            การลงทุนและการเทรดทองคำมีความเสี่ยงสูง อาจทำให้ขาดทุนได้ทั้งหมดหรือบางส่วน ข้อมูลและสัญญาณที่แสดงเป็นเพียงการวิเคราะห์เชิงสถิติ
            ไม่ใช่คำแนะนำในการลงทุน ผลลัพธ์ย้อนหลังและผลจำลองไม่ได้รับประกันผลในอนาคต
            กรุณาศึกษาข้อมูลและใช้วิจารณญาณของคุณเองก่อนตัดสินใจทุกครั้ง
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/40 sm:flex-row">
          <p>© 2026 Fam. สงวนลิขสิทธิ์ทั้งหมด</p>
          <p className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
            ระบบทำงานปกติ · 99.9% uptime
          </p>
        </div>
      </div>
    </footer>
  );
}
