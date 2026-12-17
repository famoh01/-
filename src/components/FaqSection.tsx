import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, Plus } from "lucide-react";
import { FAQ_ITEMS } from "../data/faqData";
import { LUXURY_EASE, Reveal, SectionHeader } from "./MotionPrimitives";
import { AlertModalTab } from "./AlertCenterModal";

interface FaqSectionProps {
  onOpenAlerts: (tab?: AlertModalTab) => void;
}

export const FaqSection: React.FC<FaqSectionProps> = ({ onOpenAlerts }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="relative py-18 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
            <SectionHeader
              align="left"
              eyebrow="คำถามที่พบบ่อย"
              title={
                <>
                  คำตอบตรงไปตรงมา
                  <br />
                  <span className="text-gold-gradient">เกี่ยวกับข้อมูลจริงของ Fam</span>
                </>
              }
              description="ชี้แจงอย่างโปร่งใสเรื่องแหล่งราคาทองคำจริง ส่วนต่างระหว่าง Spot กับ PAXG/USDT สูตรคำนวณเปอร์เซ็นต์ และความปลอดภัยของ Telegram Bot Token"
            />

            <Reveal delay={0.1} className="mt-8">
              <div className="glass-vault rounded-2xl p-6">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D8B25C]/30 bg-[#D8B25C]/12 text-[#E7C97A]">
                    <BellRing className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#F5F3ED] sm:text-base">
                      พร้อมเปิดรับแจ้งเตือนบนมือถือแล้วหรือยัง?
                    </h3>
                    <p className="mt-1 text-xs leading-[1.65] text-[#A8A397] sm:text-sm">
                      เชื่อม Telegram Bot ของคุณเองหรือเปิด Desktop Notification ได้ฟรีใน 60 วินาที
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenAlerts("telegram")}
                      className="mt-3.5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#F0D791] underline decoration-[#D8B25C]/40 underline-offset-4 transition-colors hover:text-[#F8E9BD]"
                    >
                      เปิดหน้าตั้งค่า Telegram Bot →
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.08} className="lg:col-span-7">
            <div className="divide-y divide-white/[0.08] rounded-[26px] border border-white/[0.08] bg-[#0B0D12]/80 px-5 sm:px-7">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openIndex === idx;
                const panelId = `faq-panel-${idx}`;
                return (
                  <div key={item.question} className="py-1">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left transition-colors"
                    >
                      <span
                        className={`text-sm font-semibold leading-[1.52] transition-colors sm:text-base ${
                          isOpen ? "text-[#F3DFA6]" : "text-[#F5F3ED] hover:text-[#E7C97A]"
                        }`}
                      >
                        {item.question}
                      </span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                          isOpen
                            ? "rotate-45 border-[#D8B25C]/50 bg-[#D8B25C]/15 text-[#F3DFA6]"
                            : "border-white/12 bg-white/[0.03] text-[#B8B3A7]"
                        }`}
                      >
                        <Plus className="h-4 w-4" />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          role="region"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.28, ease: LUXURY_EASE }}
                          className="overflow-hidden"
                        >
                          <p className="pb-5 pr-6 text-sm leading-[1.78] text-[#B8B3A7] sm:text-[0.94rem]">
                            {item.answer}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
