import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BellRing,
  CheckCircle2,
  Database,
  RefreshCw,
  Send,
  Volume2,
  Webhook,
  X,
  AlertCircle,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { LUXURY_EASE } from "./MotionPrimitives";
import {
  BotSettings,
  FeedHealth,
  PriceBasisContext,
  TimeframeAnalysis,
  TimeframeKey,
} from "../types/market";
import { getExchangeDisplayName, TIMEFRAME_ORDER } from "../lib/marketApi";
import { formatThaiTime } from "../lib/goldEngine";
import {
  buildLiveWebhookPayload,
  formatSignalMessage,
  getNotificationPermission,
  playAlertTone,
  requestBrowserNotificationPermission,
  sendTelegramMessage,
  sendWebhookAlert,
} from "../lib/alertService";

export type AlertModalTab = "monitor" | "telegram" | "webhook" | "sources";

interface AlertCenterModalProps {
  open: boolean;
  initialTab: AlertModalTab;
  onClose: () => void;
  settings: BotSettings;
  onUpdateSettings: (patch: Partial<BotSettings> | ((prev: BotSettings) => BotSettings)) => void;
  analysis: TimeframeAnalysis | null;
  basisCtx: PriceBasisContext;
  health: FeedHealth;
  refreshing: boolean;
  onRefresh: () => void;
}

export const AlertCenterModal: React.FC<AlertCenterModalProps> = ({
  open,
  initialTab,
  onClose,
  settings,
  onUpdateSettings,
  analysis,
  basisCtx,
  health,
  refreshing,
  onRefresh,
}) => {
  const [tab, setTab] = useState<AlertModalTab>(initialTab);
  const [notifPerm, setNotifPerm] = useState(() => getNotificationPermission());
  const [tgStatus, setTgStatus] = useState<{ state: "idle" | "sending" | "ok" | "err"; msg?: string }>({
    state: "idle",
  });
  const [whStatus, setWhStatus] = useState<{ state: "idle" | "sending" | "ok" | "err"; msg?: string }>({
    state: "idle",
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!open) return;
    setNotifPerm(getNotificationPermission());
    setTgStatus({ state: "idle" });
    setWhStatus({ state: "idle" });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const toggleTf = (tf: TimeframeKey) => {
    onUpdateSettings((prev) => {
      const exists = prev.monitoredTfs.includes(tf);
      const next = exists
        ? prev.monitoredTfs.filter((t) => t !== tf)
        : [...prev.monitoredTfs, tf];
      return { ...prev, monitoredTfs: next.length > 0 ? next : [tf] };
    });
  };

  const handleRequestNotif = async () => {
    const res = await requestBrowserNotificationPermission();
    setNotifPerm(res);
    if (res === "granted") {
      onUpdateSettings({ browserNotify: true });
    }
  };

  const handleTestTelegram = async () => {
    setTgStatus({ state: "sending" });
    const text = analysis
      ? formatSignalMessage(analysis, basisCtx, true).html
      : "🔔 <b>[ทดสอบ] Fam Gold Bot</b>\nเชื่อมต่อ Telegram สำเร็จแล้ว!";
    const res = await sendTelegramMessage(settings.telegramToken, settings.telegramChatId, text);
    if (res.ok) {
      setTgStatus({ state: "ok", msg: "ส่งข้อความเข้า Telegram สำเร็จจริง!" });
      onUpdateSettings({ telegramEnabled: true });
    } else {
      setTgStatus({ state: "err", msg: res.error ?? "ส่งไม่สำเร็จ" });
    }
  };

  const handleTestWebhook = async () => {
    setWhStatus({ state: "sending" });
    const payload = analysis
      ? buildLiveWebhookPayload(analysis, basisCtx, getExchangeDisplayName(health.candles.source))
      : { bot: "Fam Gold Bot", event: "TEST", timestamp: new Date().toISOString() };
    const plain = analysis
      ? formatSignalMessage(analysis, basisCtx, true).plain
      : "🔔 [ทดสอบ] Fam Gold Bot เชื่อมต่อ Webhook สำเร็จ!";
    const res = await sendWebhookAlert(settings.webhookUrl, payload, plain);
    if (res.ok) {
      setWhStatus({ state: "ok", msg: "ส่ง Webhook POST สำเร็จจริง!" });
      onUpdateSettings({ webhookEnabled: true });
    } else {
      setWhStatus({ state: "err", msg: res.error ?? "ส่งไม่สำเร็จ" });
    }
  };

  const tabs: { id: AlertModalTab; label: string; icon: React.ReactNode }[] = [
    { id: "monitor", label: "อัตโนมัติ", icon: <BellRing className="h-3.5 w-3.5" /> },
    { id: "telegram", label: "Telegram จริง", icon: <Send className="h-3.5 w-3.5" /> },
    { id: "webhook", label: "Webhook / MT5", icon: <Webhook className="h-3.5 w-3.5" /> },
    { id: "sources", label: "แหล่งข้อมูล", icon: <Database className="h-3.5 w-3.5" /> },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alert-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/78 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            className="glass-vault-gold relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[28px] p-5 sm:p-7"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <BrandLogo />
                <h3 id="alert-modal-title" className="mt-2 text-lg font-bold text-[#F5F3ED]">
                  ศูนย์ตั้งค่าบอทและแจ้งเตือนจริง
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่าง"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-[#C6C1B6] hover:bg-white/[0.1] hover:text-[#F5F3ED]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-[#0A0C10] p-1 sm:grid-cols-4">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    tab === t.id
                      ? "bg-[#D8B25C] text-[#0A0B0E]"
                      : "text-[#A8A397] hover:text-[#F5F3ED]"
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-4">
              {/* TAB: AUTO MONITOR */}
              {tab === "monitor" && (
                <>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.autoMonitor}
                    onClick={() => onUpdateSettings({ autoMonitor: !settings.autoMonitor })}
                    className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-colors ${
                      settings.autoMonitor
                        ? "border-[#22C58B]/45 bg-[#22C58B]/[0.08]"
                        : "border-white/10 bg-[#0B0D12]/80"
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-[#F5F3ED]">
                        เปิดระบบเฝ้าตลาดและแจ้งเตือนอัตโนมัติ
                      </div>
                      <div className="mt-0.5 text-xs text-[#B8B3A7]">
                        ทำงานทันทีเมื่อเปอร์เซ็นต์ขึ้นหรือลงถึงเกณฑ์ (ระหว่างที่เปิดแท็บเว็บนี้ไว้)
                      </div>
                    </div>
                    <span
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                        settings.autoMonitor ? "bg-[#22C58B]" : "bg-white/16"
                      }`}
                    >
                      <span
                        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-[#0A0B0E] transition-transform ${
                          settings.autoMonitor ? "translate-x-5.5" : "translate-x-1"
                        }`}
                      />
                    </span>
                  </button>

                  {/* Threshold */}
                  <div className="rounded-2xl border border-white/[0.08] bg-[#0B0D12]/75 p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#E7C97A]">เกณฑ์เปอร์เซ็นต์ขั้นต่ำ</span>
                      <span className="font-mono text-sm font-bold text-[#F5F3ED]">
                        ≥ {settings.threshold}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={55}
                      max={80}
                      step={1}
                      value={settings.threshold}
                      onChange={(e) => onUpdateSettings({ threshold: Number(e.target.value) })}
                      className="gold-slider mt-3"
                      style={{
                        background: `linear-gradient(to right, #D8B25C 0%, #E7C97A ${
                          ((settings.threshold - 55) / 25) * 100
                        }%, rgba(255,255,255,0.12) ${
                          ((settings.threshold - 55) / 25) * 100
                        }%, rgba(255,255,255,0.12) 100%)`,
                      }}
                    />
                  </div>

                  {/* Monitored TFs */}
                  <div>
                    <span className="mb-2 block text-xs font-semibold text-[#D6D1C6]">
                      ไทม์เฟรมที่ให้บอทเฝ้าดู
                    </span>
                    <div className="grid grid-cols-6 gap-1.5">
                      {TIMEFRAME_ORDER.map((tf) => {
                        const on = settings.monitoredTfs.includes(tf);
                        return (
                          <button
                            key={tf}
                            type="button"
                            onClick={() => toggleTf(tf)}
                            className={`cursor-pointer rounded-xl border py-2 font-mono text-xs font-semibold transition-colors ${
                              on
                                ? "border-[#D8B25C]/60 bg-[#D8B25C]/18 text-[#F3DFA6]"
                                : "border-white/10 bg-[#0B0D12]/70 text-[#8E897E]"
                            }`}
                          >
                            {tf}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Cooldown */}
                  <div>
                    <span className="mb-2 block text-xs font-semibold text-[#D6D1C6]">
                      เว้นระยะห่างแจ้งเตือนซ้ำ (ต่อไทม์เฟรม)
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[5, 15, 30, 60].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onUpdateSettings({ cooldownMinutes: m })}
                          className={`cursor-pointer rounded-xl border py-2 text-xs font-semibold ${
                            settings.cooldownMinutes === m
                              ? "border-[#D8B25C]/60 bg-[#D8B25C]/18 text-[#F3DFA6]"
                              : "border-white/10 bg-[#0B0D12]/70 text-[#A8A397]"
                          }`}
                        >
                          {m} นาที
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Desktop Notification & Sound */}
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0B0D12]/75 px-3.5 py-3">
                      <div className="text-xs">
                        <div className="font-semibold text-[#F5F3ED]">Desktop Notification</div>
                        <div className="text-[10.5px] text-[#9E998E]">
                          {notifPerm === "granted"
                            ? "อนุญาตแล้ว ✓"
                            : notifPerm === "denied"
                            ? "ถูกบล็อกในเบราว์เซอร์"
                            : notifPerm === "unsupported"
                            ? "ไม่รองรับ"
                            : "ยังไม่อนุญาต"}
                        </div>
                      </div>
                      {notifPerm === "granted" ? (
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ browserNotify: !settings.browserNotify })}
                          className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            settings.browserNotify
                              ? "bg-[#22C58B]/18 text-[#34D89D]"
                              : "bg-white/10 text-[#A8A397]"
                          }`}
                        >
                          {settings.browserNotify ? "เปิด" : "ปิด"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={notifPerm === "unsupported" || notifPerm === "denied"}
                          onClick={handleRequestNotif}
                          className="cursor-pointer rounded-lg bg-[#D8B25C]/18 px-2.5 py-1 text-[11px] font-semibold text-[#F3DFA6] disabled:opacity-40"
                        >
                          ขอสิทธิ์
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0B0D12]/75 px-3.5 py-3">
                      <div className="flex items-center gap-2 text-xs">
                        <Volume2 className="h-4 w-4 text-[#E7C97A]" />
                        <div>
                          <div className="font-semibold text-[#F5F3ED]">เสียงแจ้งเตือน</div>
                          <button
                            type="button"
                            onClick={() => playAlertTone("up")}
                            className="cursor-pointer text-[10.5px] text-[#E7C97A] underline"
                          >
                            ลองฟังเสียง
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                        className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          settings.soundEnabled
                            ? "bg-[#22C58B]/18 text-[#34D89D]"
                            : "bg-white/10 text-[#A8A397]"
                        }`}
                      >
                        {settings.soundEnabled ? "เปิด" : "ปิด"}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* TAB: REAL TELEGRAM */}
              {tab === "telegram" && (
                <>
                  <div className="rounded-xl border border-[#22C58B]/25 bg-[#22C58B]/[0.06] p-3.5 text-xs leading-[1.6] text-[#C8E6D8]">
                    Telegram Bot API รองรับการส่งตรงจากเบราว์เซอร์ (CORS เปิด) โดย Token ของคุณถูกเก็บเฉพาะใน{" "}
                    <span className="font-mono text-[#F5F3ED]">localStorage</span> ของเครื่องนี้เท่านั้น
                  </div>

                  <div>
                    <label htmlFor="tg-token" className="mb-1.5 block text-xs font-medium text-[#D6D1C6]">
                      Telegram Bot Token (จาก @BotFather)
                    </label>
                    <input
                      id="tg-token"
                      type="password"
                      value={settings.telegramToken}
                      onChange={(e) => onUpdateSettings({ telegramToken: e.target.value })}
                      placeholder="123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxx"
                      className="w-full rounded-xl border border-white/12 bg-[#080A0E] px-3.5 py-2.5 font-mono text-xs text-[#F5F3ED] placeholder:text-[#7E796F] focus:border-[#D8B25C]/60"
                    />
                  </div>

                  <div>
                    <label htmlFor="tg-chat" className="mb-1.5 block text-xs font-medium text-[#D6D1C6]">
                      Chat ID หรือ Group ID (ดูได้จาก @userinfobot)
                    </label>
                    <input
                      id="tg-chat"
                      type="text"
                      value={settings.telegramChatId}
                      onChange={(e) => onUpdateSettings({ telegramChatId: e.target.value })}
                      placeholder="เช่น 987654321 หรือ -1001234567890"
                      className="w-full rounded-xl border border-white/12 bg-[#080A0E] px-3.5 py-2.5 font-mono text-xs text-[#F5F3ED] placeholder:text-[#7E796F] focus:border-[#D8B25C]/60"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#D6D1C6]">
                      <input
                        type="checkbox"
                        checked={settings.telegramEnabled}
                        onChange={(e) => onUpdateSettings({ telegramEnabled: e.target.checked })}
                        className="h-4 w-4 accent-[#D8B25C]"
                      />
                      <span>ส่งเข้า Telegram อัตโนมัติเมื่อเกิดสัญญาณ</span>
                    </label>

                    <button
                      type="button"
                      disabled={tgStatus.state === "sending"}
                      onClick={handleTestTelegram}
                      className="btn-gold inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{tgStatus.state === "sending" ? "กำลังส่ง..." : "ทดสอบส่งจริง"}</span>
                    </button>
                  </div>

                  {tgStatus.state === "ok" && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#22C58B]/35 bg-[#22C58B]/10 px-3.5 py-2.5 text-xs text-[#34D89D]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{tgStatus.msg}</span>
                    </div>
                  )}
                  {tgStatus.state === "err" && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#E85D68]/35 bg-[#E85D68]/10 px-3.5 py-2.5 text-xs text-[#F06F7A]">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{tgStatus.msg}</span>
                    </div>
                  )}

                  <div className="rounded-xl border border-white/[0.07] bg-[#0A0C10]/75 p-3.5 text-[11px] leading-[1.65] text-[#A8A397]">
                    <strong className="text-[#E7C97A]">วิธีสร้างใน 60 วินาที:</strong>
                    <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                      <li>เปิด Telegram ค้นหา <span className="font-mono text-[#F5F3ED]">@BotFather</span> แล้วพิมพ์ <span className="font-mono">/newbot</span> เพื่อรับ Token</li>
                      <li>กดเปิดแชตกับบอทที่เพิ่งสร้างแล้วกดปุ่ม <strong>Start</strong> 1 ครั้ง</li>
                      <li>ค้นหา <span className="font-mono text-[#F5F3ED]">@userinfobot</span> เพื่อคัดลอกตัวเลข <strong>Id</strong> มาวางด้านบน</li>
                    </ol>
                  </div>
                </>
              )}

              {/* TAB: WEBHOOK / DISCORD / MT5 */}
              {tab === "webhook" && (
                <>
                  <p className="text-xs leading-[1.65] text-[#B8B3A7]">
                    รองรับ <strong>Discord Webhook</strong> โดยตรง หรือส่ง JSON ไปยังตัวกลางอย่าง{" "}
                    <strong>n8n, Make, Cloudflare Worker</strong> เพื่อส่งต่อไปยัง <strong>LINE OA (Messaging API)</strong>{" "}
                    หรือ <strong>MT5 EA</strong> (หมายเหตุ: ปลายทางต้องเปิด CORS และ LINE Notify ปิดให้บริการแล้วตั้งแต่ มี.ค. 2025)
                  </p>

                  <div>
                    <label htmlFor="wh-url" className="mb-1.5 block text-xs font-medium text-[#D6D1C6]">
                      Webhook URL (POST JSON)
                    </label>
                    <input
                      id="wh-url"
                      type="url"
                      value={settings.webhookUrl}
                      onChange={(e) => onUpdateSettings({ webhookUrl: e.target.value })}
                      placeholder="https://discord.com/api/webhooks/... หรือ URL ปลายทางของคุณ"
                      className="w-full rounded-xl border border-white/12 bg-[#080A0E] px-3.5 py-2.5 font-mono text-xs text-[#F5F3ED] placeholder:text-[#7E796F] focus:border-[#D8B25C]/60"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#D6D1C6]">
                      <input
                        type="checkbox"
                        checked={settings.webhookEnabled}
                        onChange={(e) => onUpdateSettings({ webhookEnabled: e.target.checked })}
                        className="h-4 w-4 accent-[#D8B25C]"
                      />
                      <span>เปิดส่ง Webhook อัตโนมัติ</span>
                    </label>

                    <button
                      type="button"
                      disabled={whStatus.state === "sending"}
                      onClick={handleTestWebhook}
                      className="btn-gold inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
                    >
                      <Webhook className="h-3.5 w-3.5" />
                      <span>{whStatus.state === "sending" ? "กำลังส่ง..." : "ทดสอบ POST จริง"}</span>
                    </button>
                  </div>

                  {whStatus.state === "ok" && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#22C58B]/35 bg-[#22C58B]/10 px-3.5 py-2.5 text-xs text-[#34D89D]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{whStatus.msg}</span>
                    </div>
                  )}
                  {whStatus.state === "err" && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#E85D68]/35 bg-[#E85D68]/10 px-3.5 py-2.5 text-xs text-[#F06F7A]">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{whStatus.msg}</span>
                    </div>
                  )}
                </>
              )}

              {/* TAB: DATA SOURCES & HEALTH */}
              {tab === "sources" && (
                <>
                  <div className="space-y-2.5">
                    {[
                      {
                        name: "XAU/USD Spot (Gold-API)",
                        ok: health.spot.ok,
                        meta: health.spot.updatedAt
                          ? `อัปเดต ${formatThaiTime(health.spot.updatedAt, "clock")} น. • ${health.spot.latencyMs ?? "—"} ms`
                          : health.spot.error ?? "กำลังเชื่อมต่อ...",
                      },
                      {
                        name: `แท่งเทียน 6 TF (${getExchangeDisplayName(health.candles.source)})`,
                        ok: health.candles.ok,
                        meta: health.candles.updatedAt
                          ? `อัปเดต ${formatThaiTime(health.candles.updatedAt, "clock")} น. • ${health.candles.latencyMs ?? "—"} ms`
                          : health.candles.error ?? "กำลังเชื่อมต่อ...",
                      },
                      {
                        name: "WebSocket สด (PAXG/USDT Book & Depth)",
                        ok: health.ws.connected,
                        meta: health.ws.connected
                          ? health.ws.lastTickAt
                            ? `รับ Tick ล่าสุด ${formatThaiTime(health.ws.lastTickAt, "clock")} น.`
                            : "เชื่อมต่อแล้ว"
                          : `โหมด REST สำรอง (ลองเชื่อมใหม่ ${health.ws.reconnects} ครั้ง)`,
                      },
                      {
                        name: "สมาคมค้าทองคำไทย 96.5% (chnwt.dev)",
                        ok: health.thaiGold.ok,
                        meta: health.thaiGold.updatedAt
                          ? `อัปเดต ${formatThaiTime(health.thaiGold.updatedAt, "clock")} น.`
                          : health.thaiGold.error ?? "กำลังเชื่อมต่อ...",
                      },
                      {
                        name: "USD/THB & ICE DXY (Frankfurter ECB)",
                        ok: health.macro.ok,
                        meta: health.macro.updatedAt
                          ? `อัปเดต ${formatThaiTime(health.macro.updatedAt, "clock")} น.`
                          : health.macro.error ?? "กำลังเชื่อมต่อ...",
                      },
                    ].map((s) => (
                      <div
                        key={s.name}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0A0C10]/80 px-4 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-[#F5F3ED]">{s.name}</div>
                          <div className="mt-0.5 font-mono text-[10.5px] text-[#9E998E]">{s.meta}</div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                            s.ok
                              ? "bg-[#22C58B]/14 text-[#34D89D]"
                              : "bg-[#D8B25C]/14 text-[#F0D791]"
                          }`}
                        >
                          {s.ok ? "ONLINE" : "FALLBACK"}
                        </span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={refreshing}
                    onClick={onRefresh}
                    className="btn-gold inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold sm:text-sm disabled:opacity-50"
                  >
                    <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                    <span>{refreshing ? "กำลังรีเฟรชทุกแหล่งข้อมูล..." : "รีเฟรชข้อมูลทั้งหมดตอนนี้"}</span>
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
