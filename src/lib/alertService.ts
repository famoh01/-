import {
  BotSettings,
  Direction,
  PriceAlert,
  PriceBasisContext,
  TimeframeAnalysis,
  TriggeredAlert,
} from "../types/market";
import { convertPrice, formatRefPrice, getRefLabel } from "./goldEngine";

const SETTINGS_KEY = "test_gold_bot_settings_v1";
const PRICE_ALERTS_KEY = "test_gold_price_alerts_v1";
const HISTORY_KEY = "test_gold_alert_history_v1";

export const DEFAULT_BOT_SETTINGS: BotSettings = {
  autoMonitor: false,
  threshold: 68,
  monitoredTfs: ["M15", "H1", "H4"],
  cooldownMinutes: 30,
  browserNotify: true,
  soundEnabled: true,
  telegramEnabled: false,
  telegramToken: "",
  telegramChatId: "",
  webhookEnabled: false,
  webhookUrl: "",
};

export function loadBotSettings(): BotSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_BOT_SETTINGS;
    return { ...DEFAULT_BOT_SETTINGS, ...(JSON.parse(raw) as Partial<BotSettings>) };
  } catch {
    return DEFAULT_BOT_SETTINGS;
  }
}

export function saveBotSettings(settings: BotSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPriceAlerts(): PriceAlert[] {
  try {
    const raw = window.localStorage.getItem(PRICE_ALERTS_KEY);
    return raw ? (JSON.parse(raw) as PriceAlert[]) : [];
  } catch {
    return [];
  }
}

export function savePriceAlerts(alerts: PriceAlert[]): void {
  try {
    window.localStorage.setItem(PRICE_ALERTS_KEY, JSON.stringify(alerts));
  } catch {
    // Ignore
  }
}

export function loadAlertHistory(): TriggeredAlert[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as TriggeredAlert[]) : [];
  } catch {
    return [];
  }
}

export function saveAlertHistory(items: TriggeredAlert[]): void {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 40)));
  } catch {
    // Ignore
  }
}

/** Soft synthesized Web Audio chime (no external audio asset required) */
export function playAlertTone(direction: Direction): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs =
      direction === "up" ? [587.33, 880] : direction === "down" ? [523.25, 392] : [659.25, 659.25];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + idx * 0.12);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.36);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Autoplay policy blocked before user gesture
  }
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendBrowserNotification(title: string, body: string): boolean {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;
  try {
    new Notification(title, {
      body,
      tag: `test-gold-${Date.now()}`,
    });
    return true;
  } catch {
    return false;
  }
}

/** Send REAL message directly via Telegram Bot API (CORS: * verified) */
export async function sendTelegramMessage(
  token: string,
  chatId: string,
  text: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanToken = token.trim();
  const cleanChat = chatId.trim();
  if (!cleanToken || !cleanChat) {
    return { ok: false, error: "กรุณากรอก Bot Token และ Chat ID" };
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${cleanToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: cleanChat,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
    const data = (await res.json()) as { ok: boolean; description?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.description ?? `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "ส่งไม่สำเร็จ" };
  }
}

/** Build live JSON webhook payload (also compatible with Discord when wrapped) */
export function buildLiveWebhookPayload(
  analysis: TimeframeAnalysis,
  ctx: PriceBasisContext,
  sourceName: string
) {
  const isThb = ctx.refMode === "thb";
  const roundPrice = (v: number) =>
    isThb ? Math.round(convertPrice(v, ctx)) : Number(convertPrice(v, ctx).toFixed(2));

  return {
    bot: "Fam Gold Bot",
    timestamp: new Date().toISOString(),
    source: sourceName,
    reference: getRefLabel(ctx.refMode),
    symbol: "XAUUSD",
    timeframe: analysis.tf,
    price: roundPrice(analysis.entry),
    spot_xau_usd: ctx.spotXau ? Number(ctx.spotXau.toFixed(2)) : null,
    probability_up: analysis.upPct,
    probability_down: analysis.downPct,
    direction: analysis.direction.toUpperCase(),
    regime: analysis.regime.toUpperCase(),
    expected_move_pct: `${analysis.direction === "down" ? "-" : "+"}${analysis.expectedMovePctLow.toFixed(2)}%..${analysis.expectedMovePctHigh.toFixed(2)}%`,
    levels: {
      entry: roundPrice(analysis.entry),
      sl: roundPrice(analysis.sl),
      tp1: roundPrice(analysis.tp1),
      tp2: roundPrice(analysis.tp2),
    },
    indicators: {
      rsi14: Number(analysis.indicators.rsi14.toFixed(2)),
      adx14: Number(analysis.indicators.adx14.toFixed(2)),
      atr14: Number(analysis.indicators.atr14.toFixed(2)),
      macd_hist: Number(analysis.indicators.macdHist.toFixed(3)),
      buy_flow_pct: Number(analysis.indicators.buyFlowPct.toFixed(1)),
    },
  };
}

/** Send REAL Webhook POST (supports Discord webhooks and custom JSON/MT5/n8n endpoints) */
export async function sendWebhookAlert(
  url: string,
  payload: Record<string, unknown>,
  plainSummary: string
): Promise<{ ok: boolean; error?: string; opaque?: boolean }> {
  const cleanUrl = url.trim();
  if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://")) {
    return { ok: false, error: "URL ต้องขึ้นต้นด้วย https://" };
  }
  const isDiscord = /discord(app)?\.com\/api\/webhooks\//i.test(cleanUrl);
  const body = isDiscord ? { content: plainSummary } : payload;

  try {
    const res = await fetch(cleanUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    // Many private webhook relays don't send CORS headers on localhost/custom servers
    return {
      ok: false,
      error:
        err instanceof Error
          ? `${err.message} (ตรวจสอบ CORS ของปลายทาง Webhook)`
          : "เชื่อมต่อปลายทางไม่สำเร็จ",
    };
  }
}

export function formatSignalMessage(
  analysis: TimeframeAnalysis,
  ctx: PriceBasisContext,
  isTest = false
): { html: string; plain: string; title: string; body: string } {
  const dirIcon = analysis.direction === "up" ? "🟢" : analysis.direction === "down" ? "🔴" : "🟡";
  const dirThai =
    analysis.direction === "up"
      ? `โอกาสขึ้น ${analysis.upPct.toFixed(1)}%`
      : analysis.direction === "down"
      ? `โอกาสลง ${analysis.downPct.toFixed(1)}%`
      : `ตลาดก้ำกึ่ง (${analysis.upPct.toFixed(0)}/${analysis.downPct.toFixed(0)})`;

  const ref = getRefLabel(ctx.refMode);
  const entryTxt = formatRefPrice(analysis.entry, ctx);
  const slTxt = formatRefPrice(analysis.sl, ctx);
  const tp1Txt = formatRefPrice(analysis.tp1, ctx);
  const tp2Txt = formatRefPrice(analysis.tp2, ctx);
  const sign = analysis.direction === "down" ? "-" : "+";
  const moveTxt = `${sign}${analysis.expectedMovePctLow.toFixed(2)}% ถึง ${sign}${analysis.expectedMovePctHigh.toFixed(2)}%`;
  const prefix = isTest ? "[ทดสอบ] " : "";

  const html = [
    `${dirIcon} <b>${prefix}Fam Gold Bot • ${ref} (${analysis.tf})</b>`,
    `ทิศทาง: <b>${dirThai}</b>`,
    `สัดส่วน: ขึ้น ${analysis.upPct.toFixed(1)}% | ลง ${analysis.downPct.toFixed(1)}%`,
    `ราคาอ้างอิง: <code>${entryTxt}</code>`,
    `กรอบคาดการณ์: <code>${moveTxt}</code>`,
    `SL: <code>${slTxt}</code> | TP1: <code>${tp1Txt}</code> | TP2: <code>${tp2Txt}</code>`,
    `RSI(14): ${analysis.indicators.rsi14.toFixed(1)} • ADX: ${analysis.indicators.adx14.toFixed(0)} • แรงซื้อ: ${analysis.indicators.buyFlowPct.toFixed(0)}%`,
    `<i>${analysis.summary}</i>`,
  ].join("\n");

  const plain = html.replace(/<\/?[^>]+(>|$)/g, "");
  const title = `${prefix}Fam ${ref} (${analysis.tf}): ${dirThai}`;
  const body = `ราคา ${entryTxt} • กรอบ ${moveTxt} • TP1 ${tp1Txt} / SL ${slTxt}`;
  return { html, plain, title, body };
}
