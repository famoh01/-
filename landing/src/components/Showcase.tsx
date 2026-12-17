import { useId, useState, type KeyboardEvent } from "react";
import Icon from "./Icon";
import { useGold } from "../hooks/useGold";
import { delay } from "../hooks/useMotion";
import { getStats, requestNotifications, type GoldState, type Signal } from "../lib/goldStore";

const tabs = ["ภาพรวมสด", "สัญญาณล่าสุด", "ผลจริงย้อนหลัง"] as const;

const timeFmt = (t: number) =>
  new Date(t).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const fmtPct = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center text-sm text-white/55">
      {children}
    </div>
  );
}

function Overview({ s }: { s: GoldState }) {
  const stats = getStats(s);
  const kpis = [
    {
      label: "ราคาทองคำปัจจุบัน",
      value: s.price !== null ? `$${s.price.toLocaleString("en-US", { maximumFractionDigits: 2 })}` : "—",
      sub: "XAU/USD สปอต",
    },
    { label: "สัญญาณที่ออกแล้ว", value: String(stats.total), sub: "ทั้งหมด" },
    {
      label: "ถูกทิศทางจริง",
      value: stats.accuracy !== null ? `${stats.accuracy}%` : "—",
      sub: stats.evaluated ? `จาก ${stats.evaluated} สัญญาณที่ครบเวลา` : "รอผลสัญญาณแรก",
    },
    { label: "จุดข้อมูลจริงที่เก็บ", value: String(s.ticks.length), sub: "ตัวอย่างราคาที่บันทึกไว้" },
  ];

  const recent = s.signals.filter((x) => x.evaluated).slice(-12);
  const maxAbs = Math.max(0.05, ...recent.map((x) => Math.abs(x.evaluated!.actualPct)));

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="grid grid-cols-2 gap-3 lg:col-span-2">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors duration-300 hover:border-gold-400/30">
            <p className="text-xs text-white/50">{k.label}</p>
            <p className="mt-2 text-xl font-semibold tabular-nums text-white sm:text-2xl">{k.value}</p>
            <p className="mt-1 text-[11px] text-white/40">{k.sub}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 lg:col-span-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-white">ผลการเคลื่อนไหวจริงของสัญญาณ</p>
          <span className="text-xs text-white/40">{recent.length} ล่าสุด</span>
        </div>
        {recent.length === 0 ? (
          <div className="mt-6">
            <EmptyNote>
              ระบบกำลังบันทึกราคาจริงและรอให้สัญญาณครบ 15 นาที กราฟผลลัพธ์จะปรากฏที่นี่โดยอัตโนมัติ
            </EmptyNote>
          </div>
        ) : (
          <div className="mt-6 flex h-44 items-end gap-2.5" role="img" aria-label="กราฟแท่งแสดงผลการเคลื่อนไหวจริงของสัญญาณล่าสุด">
            {recent.map((x, i) => {
              const e = x.evaluated!;
              const h = Math.max(8, (Math.abs(e.actualPct) / maxAbs) * 100);
              return (
                <div key={x.id} className="group relative flex h-full flex-1 items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-500 ${
                      e.hit
                        ? "bg-gradient-to-t from-emerald-600/60 to-emerald-300 group-hover:to-emerald-200"
                        : "bg-gradient-to-t from-rose-700/60 to-rose-300 group-hover:to-rose-200"
                    }`}
                    style={{ height: `${h}%`, transitionDelay: `${i * 40}ms` }}
                  />
                  <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] tabular-nums text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    {fmtPct(e.actualPct)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-4 text-[11px] text-white/40">สีเขียว = ทิศทางตรงกับที่คาดการณ์ · สีแดง = ไม่ตรง</p>
      </div>
    </div>
  );
}

function SignalRow({ s }: { s: Signal }) {
  const up = s.dir === "up";
  const e = s.evaluated;
  const badge = !e
    ? { text: "รอผล", cls: "border-gold-400/30 bg-gold-400/10 text-gold-200" }
    : e.hit
      ? { text: "ถูกทิศทาง", cls: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300" }
      : { text: "ไม่ตรง", cls: "border-rose-400/30 bg-rose-400/10 text-rose-300" };
  return (
    <li className="grid grid-cols-[auto_1fr] items-center gap-4 p-4 transition-colors duration-300 hover:bg-white/[0.03] sm:grid-cols-[auto_1fr_auto] sm:gap-6 sm:px-6">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${up ? "bg-emerald-400/10 text-emerald-300" : "bg-rose-400/10 text-rose-300"}`}>
        <Icon name={up ? "up" : "down"} className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-white">
          คาดการณ์{up ? "ขึ้น" : "ลง"}{" "}
          <span className={`tabular-nums ${up ? "text-emerald-300" : "text-rose-300"}`}>{fmtPct(s.pct)}</span>
          <span className="text-white/50"> ใน {s.horizonMin} นาที</span>
        </p>
        <p className="text-xs text-white/45">
          {timeFmt(s.createdAt)} · ราคาอ้างอิง ${s.price.toFixed(2)} · ความแรง {s.conf}%
          {e && <> · ผลจริง <span className="tabular-nums">{fmtPct(e.actualPct)}</span></>}
        </p>
      </div>
      <span className={`justify-self-start rounded-full border px-3 py-1 text-xs sm:justify-self-end ${badge.cls}`}>{badge.text}</span>
    </li>
  );
}

function SignalsList({ s }: { s: GoldState }) {
  const [asking, setAsking] = useState(false);
  const list = [...s.signals].reverse().slice(0, 8);

  const enable = async () => {
    setAsking(true);
    await requestNotifications();
    setAsking(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-white">รับการแจ้งเตือนสัญญาณใหม่</p>
          <p className="text-xs text-white/50">
            {s.notify === "granted"
              ? "เปิดแล้ว · คุณจะได้รับแจ้งเตือนเมื่อมีสัญญาณใหม่ขณะเปิดเว็บไซต์นี้"
              : s.notify === "denied"
                ? "ถูกปิดกั้นในเบราว์เซอร์ · เปิดได้ที่การตั้งค่าไซต์"
                : s.notify === "unsupported"
                  ? "เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน"
                  : "กดเปิดเพื่อให้เบราว์เซอร์แจ้งเตือนเมื่อมีสัญญาณใหม่"}
          </p>
        </div>
        {s.notify === "default" && (
          <button
            type="button"
            onClick={enable}
            disabled={asking}
            className="btn-gold inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            <Icon name="bell" className="h-4 w-4" />
            {asking ? "กำลังขอสิทธิ์…" : "เปิดการแจ้งเตือน"}
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <EmptyNote>ยังไม่มีสัญญาณ ระบบจะออกสัญญาณเมื่อรวบรวมข้อมูลราคาจริงได้เพียงพอ</EmptyNote>
      ) : (
        <ul className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-white/[0.03]">
          {list.map((x) => (
            <SignalRow key={x.id} s={x} />
          ))}
        </ul>
      )}
    </div>
  );
}

function TrackRecord({ s }: { s: GoldState }) {
  const stats = getStats(s);
  const rows = s.signals.filter((x) => x.evaluated).slice(-10).reverse();
  const pending = s.signals.length - stats.evaluated;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "สัญญาณที่ครบเวลา", value: String(stats.evaluated) },
          { label: "ถูกทิศทาง", value: String(stats.hits) },
          { label: "กำลังรอผล", value: String(pending) },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-center">
            <p className="text-2xl font-semibold tabular-nums text-white">{k.value}</p>
            <p className="mt-1 text-[11px] text-white/50 sm:text-xs">{k.label}</p>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyNote>ผลจะแสดงหลังจากสัญญาณแรกครบ 15 นาที โดยเทียบกับราคาจริงที่บันทึกไว้</EmptyNote>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03]">
          <table className="w-full min-w-[520px] text-left text-sm">
            <caption className="sr-only">ผลการคาดการณ์จริงล่าสุด เทียบกับราคาที่เคลื่อนไหวจริง</caption>
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-white/45">
                <th scope="col" className="px-6 py-4 font-medium">เวลา</th>
                <th scope="col" className="px-6 py-4 font-medium">คาดการณ์</th>
                <th scope="col" className="px-6 py-4 font-medium">ผลจริง</th>
                <th scope="col" className="px-6 py-4 text-right font-medium">ผล</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.id} className="border-b border-white/5 transition-colors duration-300 last:border-0 hover:bg-white/[0.04]">
                  <td className="px-6 py-4 text-white/70">{timeFmt(x.createdAt)}</td>
                  <td className={`px-6 py-4 tabular-nums ${x.dir === "up" ? "text-emerald-300" : "text-rose-300"}`}>
                    {x.dir === "up" ? "ขึ้น" : "ลง"} {fmtPct(x.pct)}
                  </td>
                  <td className="px-6 py-4 tabular-nums text-white/85">{fmtPct(x.evaluated!.actualPct)}</td>
                  <td className="px-6 py-4 text-right">
                    <span className={x.evaluated!.hit ? "text-emerald-300" : "text-rose-300"}>
                      {x.evaluated!.hit ? "ถูก" : "ผิด"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-[11px] text-white/40">
        ผลทั้งหมดคำนวณจากราคาจริงที่บันทึกโดยระบบ ไม่ได้ถูกแก้ไขด้วยมือ ผลในอนาคตอาจแตกต่าง
      </p>
    </div>
  );
}

export default function Showcase() {
  const [active, setActive] = useState(0);
  const baseId = useId();
  const state = useGold();

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const next = (active + dir + tabs.length) % tabs.length;
      setActive(next);
      document.getElementById(`${baseId}-tab-${next}`)?.focus();
    }
  };

  return (
    <section id="showcase" className="relative scroll-mt-24 py-24 sm:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute right-0 top-1/3 h-[420px] w-[420px] rounded-full bg-gold-500/10 blur-[120px]" />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="reveal text-sm font-medium uppercase tracking-[0.2em] text-gold-400" style={delay(0)}>
            ระบบจริง
          </p>
          <h2 className="reveal mt-4 text-3xl font-bold tracking-tight sm:text-5xl" style={delay(100)}>
            ทุกสัญญาณถูก <span className="text-gold-gradient">บันทึกและตรวจสอบได้</span>
          </h2>
          <p className="reveal mt-5 text-base leading-relaxed text-white/60 sm:text-lg" style={delay(200)}>
            ทุกการคาดการณ์ถูกบันทึกพร้อมราคาอ้างอิง และเทียบกับราคาจริงหลัง 15 นาที คุณจึงเห็นผลตามความเป็นจริง ไม่ใช่ตัวเลขที่ปรับแต่ง
          </p>
        </div>

        <div className="reveal-scale mt-14" style={delay(200)}>
          <div className="mx-auto mb-6 flex w-full max-w-md justify-center">
            <div role="tablist" aria-label="ส่วนแสดงผลลัพธ์จริง" className="glass grid w-full grid-cols-3 gap-1 rounded-full p-1.5">
              {tabs.map((t, i) => {
                const selected = active === i;
                return (
                  <button
                    key={t}
                    id={`${baseId}-tab-${i}`}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    aria-controls={`${baseId}-panel`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActive(i)}
                    onKeyDown={onKey}
                    className={`relative rounded-full px-3 py-2.5 text-sm font-medium transition-all duration-500 ${
                      selected ? "text-ink-950" : "text-white/60 hover:text-white"
                    }`}
                  >
                    {selected && <span className="btn-gold absolute inset-0 rounded-full" aria-hidden="true" />}
                    <span className="relative">{t}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            id={`${baseId}-panel`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${active}`}
            className="glass hairline relative rounded-[2rem] p-5 sm:p-8"
          >
            <div key={active} className="animate-fade-up">
              {active === 0 && <Overview s={state} />}
              {active === 1 && <SignalsList s={state} />}
              {active === 2 && <TrackRecord s={state} />}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
