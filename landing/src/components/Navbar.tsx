import { useState } from "react";
import Icon from "./Icon";
import { useScrolled } from "../hooks/useMotion";

const links = [
  { href: "#features", label: "ฟีเจอร์" },
  { href: "#showcase", label: "การทำงาน" },
  { href: "#testimonials", label: "รีวิว" },
  { href: "#pricing", label: "ราคา" },
  { href: "#faq", label: "คำถาม" },
];

export default function Navbar() {
  const scrolled = useScrolled(24);
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled ? "py-3" : "py-5"
      }`}
    >
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 transition-all duration-500 sm:px-6 ${
          scrolled ? "" : ""
        }`}
      >
        <nav
          aria-label="เมนูหลัก"
          className={`glass flex w-full items-center justify-between rounded-full px-4 py-2.5 transition-all duration-500 sm:px-5 ${
            scrolled ? "bg-ink-950/70 shadow-2xl shadow-black/40" : "bg-white/[0.03]"
          }`}
        >
          <a href="#top" className="group flex items-center gap-2.5" aria-label="Fam หน้าแรก" onClick={close}>
            <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-gold-200 via-gold-400 to-gold-600 text-ink-950 shadow-lg shadow-gold-500/30 transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-105">
              <Icon name="gold" className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold tracking-tight">
              Fam<span className="text-gold-400">.</span>
            </span>
          </a>

          <ul className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className="relative rounded-full px-4 py-2 text-sm text-white/70 transition-colors duration-300 hover:text-white after:absolute after:bottom-1 after:left-4 after:right-4 after:h-px after:origin-left after:scale-x-0 after:bg-gold-400 after:transition-transform after:duration-500 hover:after:scale-x-100"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <a
              href="#pricing"
              className="btn-gold relative hidden overflow-hidden rounded-full px-5 py-2.5 text-sm font-semibold sm:inline-flex"
            >
              เริ่มทดลองใช้ฟรี
            </a>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "ปิดเมนู" : "เปิดเมนู"}
              onClick={() => setOpen((v) => !v)}
            >
              <Icon name={open ? "close" : "menu"} className="h-5 w-5" />
            </button>
          </div>
        </nav>
      </div>

      <div
        id="mobile-menu"
        className={`mx-4 mt-2 origin-top overflow-hidden rounded-3xl transition-all duration-500 lg:hidden ${
          open ? "max-h-[460px] opacity-100" : "pointer-events-none max-h-0 opacity-0"
        }`}
      >
        <div className="glass rounded-3xl bg-ink-900/90 p-3">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={close}
                  className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-base text-white/80 transition-colors hover:bg-white/5 hover:text-white"
                >
                  {l.label}
                  <Icon name="arrow" className="h-4 w-4 text-gold-400" />
                </a>
              </li>
            ))}
          </ul>
          <a href="#pricing" onClick={close} className="btn-gold relative mt-2 flex items-center justify-center overflow-hidden rounded-2xl px-5 py-3.5 text-sm font-semibold">
            เริ่มทดลองใช้ฟรี 7 วัน
          </a>
        </div>
      </div>
    </header>
  );
}
