/**
 * Live gold price store.
 *
 * - Pulls the real XAU/USD spot price from https://api.gold-api.com (free, no key, CORS enabled).
 * - Keeps a rolling history of real ticks in localStorage, so forecasts improve over time.
 * - Produces a forecast (percent move over the next HORIZON_MIN minutes) from real ticks.
 * - Records every forecast and later checks it against the real price, so the accuracy
 *   shown to users is measured from actual outcomes.
 */

export type Direction = "up" | "down";

export interface Tick {
  t: number; // timestamp of the price (ms, from API updatedAt)
  p: number; // price in USD per troy ounce
}

export interface Signal {
  id: string;
  createdAt: number;
  price: number;
  dir: Direction;
  pct: number; // predicted % move
  conf: number; // signal strength 50-92
  dueAt: number;
  horizonMin: number;
  evaluated?: { price: number; actualPct: number; hit: boolean; at: number };
}

export interface Forecast {
  ready: boolean;
  samples: number;
  dir: Direction | "flat";
  pct: number;
  conf: number;
}

export type NotifyPermission = "default" | "granted" | "denied" | "unsupported";

export interface GoldState {
  status: "loading" | "live" | "error";
  error: string | null;
  price: number | null;
  updatedAt: number | null;
  lastFetchAt: number | null;
  ticks: Tick[];
  signals: Signal[];
  forecast: Forecast;
  notify: NotifyPermission;
}

export const API_URL = "https://api.gold-api.com/price/XAU";
export const POLL_MS = 30_000;
export const HORIZON_MIN = 15;
export const MIN_TICKS = 20;
const MAX_TICKS = 720; // about 6 hours at 30 second updates
const MAX_SIGNALS = 300;
const SIGNAL_EVERY_MS = HORIZON_MIN * 60_000;
const STORE_KEY = "test-gold-v1";

const emptyForecast: Forecast = { ready: false, samples: 0, dir: "flat", pct: 0, conf: 0 };

function initialState(): GoldState {
  return {
    status: "loading",
    error: null,
    price: null,
    updatedAt: null,
    lastFetchAt: null,
    ticks: [],
    signals: [],
    forecast: emptyForecast,
    notify: detectNotify(),
  };
}

function detectNotify(): NotifyPermission {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

let state: GoldState = initialState();
const listeners = new Set<() => void>();
let started = false;

function emit(patch: Partial<GoldState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
  persist();
}

function persist() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ ticks: state.ticks, signals: state.signals }));
  } catch {
    /* storage may be unavailable (private mode); the app still works in memory */
  }
}

function loadPersisted(): Pick<GoldState, "ticks" | "signals"> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return { ticks: [], signals: [] };
    const parsed = JSON.parse(raw) as Partial<GoldState>;
    return {
      ticks: Array.isArray(parsed.ticks) ? parsed.ticks.slice(-MAX_TICKS) : [],
      signals: Array.isArray(parsed.signals) ? parsed.signals.slice(-MAX_SIGNALS) : [],
    };
  } catch {
    return { ticks: [], signals: [] };
  }
}

function ema(values: number[], span: number): number {
  const k = 2 / (span + 1);
  let e = values[0];
  for (let i = 1; i < values.length; i++) e = values[i] * k + e * (1 - k);
  return e;
}

/**
 * Forecast from real ticks: blends short-term momentum with an EMA crossover,
 * then scales by the signal-to-noise ratio of recent returns.
 * This is a statistical estimate, not a guarantee.
 */
export function computeForecast(ticks: Tick[]): Forecast {
  const n = ticks.length;
  if (n < MIN_TICKS) return { ...emptyForecast, samples: n };

  const prices = ticks.map((t) => t.p);
  const last = prices[n - 1];
  const fast = ema(prices.slice(-30), 5);
  const slow = ema(prices.slice(-40), 20);
  const ref = prices[Math.max(0, n - 11)];

  const momentum = ((last - ref) / ref) * 100;
  const trend = ((fast - slow) / slow) * 100;
  const pct = Math.max(-1.5, Math.min(1.5, (0.5 * momentum + 0.5 * trend) * 1.5));

  const rets: number[] = [];
  for (let i = Math.max(1, n - 60); i < n; i++) rets.push(((prices[i] - prices[i - 1]) / prices[i - 1]) * 100);
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const sd = Math.sqrt(rets.reduce((a, r) => a + (r - mean) ** 2, 0) / rets.length) || 0.0001;

  const horizonSteps = (HORIZON_MIN * 60_000) / POLL_MS;
  const snr = Math.abs(pct) / (sd * Math.sqrt(horizonSteps));
  let conf = Math.round(50 + 40 * (1 - Math.exp(-snr)));
  if (n < 60) conf = Math.min(conf, 65);
  conf = Math.max(50, Math.min(92, conf));

  const dir: Forecast["dir"] = Math.abs(pct) < 0.01 ? "flat" : pct > 0 ? "up" : "down";
  return { ready: true, samples: n, dir, pct: Number(pct.toFixed(2)), conf };
}

function evaluateSignals(signals: Signal[], ticks: Tick[]): Signal[] {
  return signals.map((s) => {
    if (s.evaluated || Date.now() < s.dueAt) return s;
    const outcome = ticks.find((t) => t.t >= s.dueAt);
    if (!outcome) return s;
    const actualPct = ((outcome.p - s.price) / s.price) * 100;
    const hit = s.dir === "up" ? actualPct > 0 : actualPct < 0;
    return { ...s, evaluated: { price: outcome.p, actualPct: Number(actualPct.toFixed(2)), hit, at: outcome.t } };
  });
}

function announce(signal: Signal) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  const label = signal.dir === "up" ? "ขึ้น" : "ลง";
  new Notification(`Fam: ทองคำคาดการณ์${label} ${signal.pct > 0 ? "+" : ""}${signal.pct.toFixed(2)}%`, {
    body: `ราคาอ้างอิง $${signal.price.toFixed(2)} · ดูผลภายใน ${signal.horizonMin} นาที`,
    tag: "test-gold-signal",
  });
}

function ingest(price: number, t: number) {
  const now = Date.now();
  const last = state.ticks[state.ticks.length - 1];
  const ticks = last && last.t === t ? state.ticks : [...state.ticks, { t, p: price }].slice(-MAX_TICKS);

  const forecast = computeForecast(ticks);
  let signals = evaluateSignals(state.signals, ticks);

  const lastSignal = signals[signals.length - 1];
  const due = !lastSignal || now - lastSignal.createdAt >= SIGNAL_EVERY_MS;
  if (forecast.ready && forecast.dir !== "flat" && due) {
    const signal: Signal = {
      id: `${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`,
      createdAt: now,
      price,
      dir: forecast.dir,
      pct: forecast.pct,
      conf: forecast.conf,
      dueAt: now + HORIZON_MIN * 60_000,
      horizonMin: HORIZON_MIN,
    };
    signals = [...signals, signal].slice(-MAX_SIGNALS);
    announce(signal);
  }

  emit({
    status: "live",
    error: null,
    price,
    updatedAt: t,
    lastFetchAt: now,
    ticks,
    signals,
    forecast,
  });
}

async function poll() {
  try {
    const res = await fetch(API_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`เซิร์ฟเวอร์ตอบกลับ ${res.status}`);
    const data = (await res.json()) as { price?: unknown; updatedAt?: unknown };
    const price = Number(data.price);
    const t = Date.parse(String(data.updatedAt));
    if (!Number.isFinite(price) || price <= 0 || Number.isNaN(t)) throw new Error("ข้อมูลราคาไม่ถูกต้อง");
    ingest(price, t);
  } catch (err) {
    const message = err instanceof Error ? err.message : "ไม่สามารถเชื่อมต่อได้";
    emit({
      status: state.price === null ? "error" : "live",
      error: `${message} · จะลองใหม่อัตโนมัติ`,
    });
  }
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  const persisted = loadPersisted();
  state = { ...state, ...persisted, forecast: computeForecast(persisted.ticks) };
  listeners.forEach((l) => l());
  void poll();
  window.setInterval(() => void poll(), POLL_MS);
}

export function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getState(): GoldState {
  return state;
}

export async function requestNotifications(): Promise<NotifyPermission> {
  if (!("Notification" in window)) {
    emit({ notify: "unsupported" });
    return "unsupported";
  }
  const permission = await Notification.requestPermission();
  emit({ notify: permission });
  return permission;
}

export interface Stats {
  total: number;
  evaluated: number;
  hits: number;
  accuracy: number | null;
}

export function getStats(s: GoldState): Stats {
  const evaluated = s.signals.filter((x) => x.evaluated);
  const hits = evaluated.filter((x) => x.evaluated?.hit).length;
  return {
    total: s.signals.length,
    evaluated: evaluated.length,
    hits,
    accuracy: evaluated.length ? Math.round((hits / evaluated.length) * 100) : null,
  };
}
