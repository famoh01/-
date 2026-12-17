import { useGold } from "../hooks/useGold";
import { MIN_TICKS, POLL_MS } from "../lib/goldStore";
import Icon from "./Icon";

const W = 600;
const H = 240;
const PAD = 16;
const PROJ = 70;
const SHOW = 80; // most recent ticks shown

export default function LiveChart() {
  const { status, error, price, updatedAt, ticks, forecast, lastFetchAt } = useGold();

  const data = ticks.slice(-SHOW);
  const hasChart = data.length >= 2;
  const prices = data.map((d) => d.p);
  const last = price ?? prices[prices.length - 1] ?? null;
  const first = prices[0];
  const sessionPct = hasChart && first ? ((last! - first) / first) * 100 : 0;

  const min = hasChart ? Math.min(...prices) : 0;
  const max = hasChart ? Math.max(...prices) : 1;
  const range = max - min || 1;
  const cw = W - PAD * 2 - PROJ;
  const n = data.length;
  const yOf = (v: number) => PAD + (1 - (v - min) / range) * (H - PAD * 2);
  const xOf = (i: number) => PAD + (n <= 1 ? cw : (i / (n - 1)) * cw);

  const pts = data.map((d, i) => [xOf(i), yOf(d.p)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = hasChart ? `${line} L${pts[n - 1][0].toFixed(1)} ${H} L${pts[0][0].toFixed(1)} ${H} Z` : "";

  const lx = hasChart ? pts[n - 1][0] : PAD;
  const ly = hasChart ? pts[n - 1][1] : H / 2;
  const projX = PAD + cw + PROJ - 12;
  const projTarget = last !== null ? last * (1 + forecast.pct / 100) : 0;
  const projY = last !== null ? Math.max(PAD, Math.min(H - PAD, yOf(projTarget))) : H / 2;

  const ready = forecast.ready;
  const flat = !ready || forecast.dir === "flat";
  const up = forecast.dir === "up";
  const color = flat ? "#f0c15a" : up ? "#34d399" : "#fb7185";
  const label = !ready ? "กำลังรวบรวมข้อมูล" : flat ? "ทรงตัว" : up ? "ขึ้น" : "ลง";
  const arrow = flat ? "—" : up ? "▲" : "▼";

  const collected = Math.min(ticks.length, MIN_TICKS);
  const timeText = updatedAt
    ? new Date(updatedAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "--:--:--";

  return (
    <div className="glass hairline relative rounded-3xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs tracking-wide text-white/50">XAU / USD · ราคาทองคำสปอตจริง</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-white sm:text-3xl" aria-live="polite">
            {last !== null ? `$${last.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—"}
          </p>
          {hasChart && (
            <p className={`mt-1 text-xs tabular-nums ${sessionPct >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
              {sessionPct >= 0 ? "+" : ""}
              {sessionPct.toFixed(2)}% ตั้งแต่เริ่มดูในหน้านี้
            </p>
          )}
        </div>
        <span
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
            status === "error"
              ? "border-rose-400/30 bg-rose-400/10 text-rose-300"
              : status === "loading"
                ? "border-gold-400/30 bg-gold-400/10 text-gold-200"
                : "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
          }`}
        >
          <span className="relative flex h-2 w-2">
            {status === "live" && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                status === "error" ? "bg-rose-400" : status === "loading" ? "bg-gold-400" : "bg-emerald-400"
              }`}
            />
          </span>
          {status === "error" ? "ออฟไลน์" : status === "loading" ? "กำลังเชื่อมต่อ" : "LIVE"}
        </span>
      </div>

      {status === "error" && error && (
        <p role="alert" className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/5 px-3 py-2 text-xs text-rose-200">
          {error}
        </p>
      )}

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-4 h-auto w-full"
        role="img"
        aria-label={
          ready
            ? `กราฟราคาทองคำจริง คาดการณ์ว่า${label} ${Math.abs(forecast.pct).toFixed(2)} เปอร์เซ็นต์ใน 15 นาที`
            : "กราฟราคาทองคำจริง กำลังรวบรวมข้อมูล"
        }
      >
        <defs>
          <linearGradient id="hero-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#f0c15a" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f0c15a" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={PAD}
            x2={W - PAD}
            y1={PAD + f * (H - PAD * 2)}
            y2={PAD + f * (H - PAD * 2)}
            stroke="rgba(255,255,255,0.06)"
          />
        ))}
        {hasChart && (
          <>
            <path d={area} fill="url(#hero-area)" />
            <path d={line} fill="none" stroke="#f0c15a" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {ready && (
              <line x1={lx} y1={ly} x2={projX} y2={projY} stroke={color} strokeWidth="2" strokeDasharray="5 6" />
            )}
            <circle cx={lx} cy={ly} r="4" fill="#f7d37a" />
            <circle
              cx={lx}
              cy={ly}
              r="4"
              fill="#f7d37a"
              className="animate-pulse-ring"
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />
            {ready && <circle cx={projX} cy={projY} r="5" fill={color} />}
          </>
        )}
        {!hasChart && (
          <text x={W / 2} y={H / 2} textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="14">
            กำลังโหลดราคาจริง…
          </text>
        )}
      </svg>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:p-4">
          <p className="text-[11px] text-white/50 sm:text-xs">สัญญาณ 15 นาที</p>
          <p className="mt-1 text-base font-semibold tabular-nums sm:text-lg" style={{ color }}>
            {arrow} {label}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:p-4">
          <p className="text-[11px] text-white/50 sm:text-xs">เปอร์เซ็นต์คาดการณ์</p>
          <p className="mt-1 text-base font-semibold tabular-nums sm:text-lg" style={{ color }}>
            {!ready || flat ? "0.00" : `${up ? "+" : ""}${forecast.pct.toFixed(2)}`}%
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:p-4">
          <p className="text-[11px] text-white/50 sm:text-xs">ความแรงสัญญาณ</p>
          <p className="mt-1 text-base font-semibold tabular-nums text-gold-300 sm:text-lg">
            {ready ? `${forecast.conf}%` : "—"}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="ความคืบหน้าการรวบรวมข้อมูล" aria-valuemin={0} aria-valuemax={MIN_TICKS} aria-valuenow={collected}>
          <div
            className="h-full rounded-full bg-gradient-to-r from-gold-500 via-gold-300 to-gold-200 transition-all duration-700 ease-out"
            style={{ width: `${ready ? 100 : (collected / MIN_TICKS) * 100}%` }}
          />
        </div>
        <p className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] text-white/40">
          <span>
            {ready
              ? `วิเคราะห์จากข้อมูลจริง ${ticks.length} จุด`
              : `รวบรวมข้อมูลจริง ${collected}/${MIN_TICKS} จุด (ประมาณ ${Math.ceil(((MIN_TICKS - collected) * POLL_MS) / 60000)} นาที)`}
          </span>
          <span>
            อัปเดต {timeText} · ทุก {POLL_MS / 1000} วินาที
          </span>
        </p>
      </div>

      <div className="glass absolute -left-3 -top-4 hidden animate-float items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:flex" aria-hidden="true">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
          <Icon name="bell" className="h-3.5 w-3.5" />
        </span>
        <div>
          <p className="text-[11px] font-semibold text-white">ข้อมูลจากตลาดจริง</p>
          <p className="text-[10px] text-white/50">{lastFetchAt ? "เชื่อมต่อแล้ว" : "กำลังเชื่อมต่อ…"}</p>
        </div>
      </div>
    </div>
  );
}
