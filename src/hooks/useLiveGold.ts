import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BotSettings,
  Candle,
  Direction,
  FeedHealth,
  MacroSnapshot,
  OrderBookSnapshot,
  PriceAlert,
  PriceRefMode,
  SpotGoldSnapshot,
  ThaiGoldSnapshot,
  Ticker24h,
  TimeframeAnalysis,
  TimeframeKey,
  TriggeredAlert,
} from "../types/market";
import {
  connectGoldStream,
  fetchAllGoldKlines,
  fetchGoldTicker24h,
  fetchMacroUsd,
  fetchOrderBook,
  fetchSpotXau,
  fetchThaiGold,
  getExchangeDisplayName,
  TIMEFRAME_ORDER,
} from "../lib/marketApi";
import {
  analyzeTimeframe,
  buildBasisContext,
  computeConsensus,
  convertPrice,
  formatRefPrice,
  getRefLabel,
  runRealBacktest,
} from "../lib/goldEngine";
import {
  buildLiveWebhookPayload,
  formatSignalMessage,
  loadAlertHistory,
  loadBotSettings,
  loadPriceAlerts,
  playAlertTone,
  saveAlertHistory,
  saveBotSettings,
  savePriceAlerts,
  sendBrowserNotification,
  sendTelegramMessage,
  sendWebhookAlert,
} from "../lib/alertService";

const INITIAL_HEALTH: FeedHealth = {
  spot: { ok: false, latencyMs: null, updatedAt: null },
  candles: { ok: false, source: null, latencyMs: null, updatedAt: null },
  ws: { connected: false, lastTickAt: null, reconnects: 0 },
  thaiGold: { ok: false, updatedAt: null },
  macro: { ok: false, updatedAt: null },
};

export function useLiveGold() {
  const [spot, setSpot] = useState<SpotGoldSnapshot | null>(null);
  const [ticker, setTicker] = useState<Ticker24h | null>(null);
  const [orderBook, setOrderBook] = useState<OrderBookSnapshot | null>(null);
  const [thaiGold, setThaiGold] = useState<ThaiGoldSnapshot | null>(null);
  const [macro, setMacro] = useState<MacroSnapshot | null>(null);
  const [candlesByTf, setCandlesByTf] = useState<Partial<Record<TimeframeKey, Candle[]>>>({});
  const [health, setHealth] = useState<FeedHealth>(INITIAL_HEALTH);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tickFlash, setTickFlash] = useState<"up" | "down" | null>(null);

  const [selectedTf, setSelectedTf] = useState<TimeframeKey>("H1");
  const [refMode, setRefMode] = useState<PriceRefMode>("xau");
  const [settings, setSettingsState] = useState<BotSettings>(() => loadBotSettings());
  const [priceAlerts, setPriceAlertsState] = useState<PriceAlert[]>(() => loadPriceAlerts());
  const [alertHistory, setAlertHistoryState] = useState<TriggeredAlert[]>(() => loadAlertHistory());
  const [activeToast, setActiveToast] = useState<TriggeredAlert | null>(null);
  const [clockNow, setClockNow] = useState(() => Date.now());

  const prevTickPriceRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastBookTickUiRef = useRef<number>(0);
  const wsConnectedRef = useRef<boolean>(false);
  const lastFiredSignalRef = useRef<Partial<Record<TimeframeKey, { at: number; direction: Direction }>>>({});

  const updateSettings = useCallback((patch: Partial<BotSettings> | ((prev: BotSettings) => BotSettings)) => {
    setSettingsState((prev) => {
      const next = typeof patch === "function" ? patch(prev) : { ...prev, ...patch };
      saveBotSettings(next);
      return next;
    });
  }, []);

  const pushHistoryAndToast = useCallback((item: TriggeredAlert) => {
    setAlertHistoryState((prev) => {
      const next = [item, ...prev].slice(0, 40);
      saveAlertHistory(next);
      return next;
    });
    setActiveToast(item);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setActiveToast(null), 6000);
  }, []);

  const triggerFlash = useCallback((newPrice: number) => {
    const prev = prevTickPriceRef.current;
    prevTickPriceRef.current = newPrice;
    if (prev !== null && newPrice !== prev) {
      setTickFlash(newPrice > prev ? "up" : "down");
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setTickFlash(null), 650);
    }
  }, []);

  // Individual fetchers with resilience
  const refreshSpot = useCallback(async () => {
    try {
      const { data, latencyMs } = await fetchSpotXau();
      setSpot(data);
      setHealth((h) => ({
        ...h,
        spot: { ok: true, latencyMs, updatedAt: Date.now() },
      }));
    } catch (err) {
      setHealth((h) => ({
        ...h,
        spot: {
          ...h.spot,
          ok: h.spot.updatedAt !== null && Date.now() - h.spot.updatedAt < 120_000,
          error: err instanceof Error ? err.message : "Spot error",
        },
      }));
    }
  }, []);

  const refreshKlines = useCallback(async () => {
    try {
      const { candlesByTf: map, source, latencyMs } = await fetchAllGoldKlines(200);
      setCandlesByTf(map);
      setHealth((h) => ({
        ...h,
        candles: { ok: true, source, latencyMs, updatedAt: Date.now() },
      }));
    } catch (err) {
      setHealth((h) => ({
        ...h,
        candles: {
          ...h.candles,
          ok: false,
          error: err instanceof Error ? err.message : "Candles error",
        },
      }));
    }
  }, []);

  const refreshTickerAndBook = useCallback(async () => {
    try {
      const t = await fetchGoldTicker24h();
      setTicker(t);
      triggerFlash(t.lastPrice);
    } catch {
      // ignore if WS or fallback will update
    }
    try {
      const ob = await fetchOrderBook();
      setOrderBook(ob);
    } catch {
      // ignore if Binance depth unavailable in region
    }
  }, [triggerFlash]);

  const refreshThaiGold = useCallback(async () => {
    try {
      const tg = await fetchThaiGold();
      setThaiGold(tg);
      setHealth((h) => ({ ...h, thaiGold: { ok: true, updatedAt: Date.now() } }));
    } catch (err) {
      setHealth((h) => ({
        ...h,
        thaiGold: {
          ...h.thaiGold,
          ok: false,
          error: err instanceof Error ? err.message : "Thai gold error",
        },
      }));
    }
  }, []);

  const refreshMacro = useCallback(async () => {
    try {
      const m = await fetchMacroUsd();
      setMacro(m);
      setHealth((h) => ({ ...h, macro: { ok: true, updatedAt: Date.now() } }));
    } catch (err) {
      setHealth((h) => ({
        ...h,
        macro: {
          ...h.macro,
          ok: false,
          error: err instanceof Error ? err.message : "Macro error",
        },
      }));
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled([
      refreshSpot(),
      refreshKlines(),
      refreshTickerAndBook(),
      refreshThaiGold(),
      refreshMacro(),
    ]);
    setLoading(false);
    setRefreshing(false);
  }, [refreshSpot, refreshKlines, refreshTickerAndBook, refreshThaiGold, refreshMacro]);

  // Initial load & periodic polling
  useEffect(() => {
    refreshAll();
    const spotInt = window.setInterval(refreshSpot, 15_000);
    const klineInt = window.setInterval(refreshKlines, 30_000);
    const thaiInt = window.setInterval(refreshThaiGold, 60_000);
    const macroInt = window.setInterval(refreshMacro, 300_000);
    const fallbackTickInt = window.setInterval(() => {
      if (!wsConnectedRef.current) refreshTickerAndBook();
    }, 15_000);
    const clockInt = window.setInterval(() => setClockNow(Date.now()), 5_000);

    return () => {
      window.clearInterval(spotInt);
      window.clearInterval(klineInt);
      window.clearInterval(thaiInt);
      window.clearInterval(macroInt);
      window.clearInterval(fallbackTickInt);
      window.clearInterval(clockInt);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [refreshAll, refreshSpot, refreshKlines, refreshThaiGold, refreshMacro, refreshTickerAndBook]);

  // Live Binance Vision WebSocket connection
  useEffect(() => {
    const disconnect = connectGoldStream({
      onStatus: (connected, reconnects) => {
        wsConnectedRef.current = connected;
        setHealth((h) => ({
          ...h,
          ws: { ...h.ws, connected, reconnects },
        }));
      },
      onBookTicker: (bid, ask) => {
        const now = Date.now();
        if (now - lastBookTickUiRef.current < 400) return;
        lastBookTickUiRef.current = now;
        const mid = (bid + ask) / 2;
        triggerFlash(mid);
        setTicker((prev) => {
          if (!prev) {
            return {
              lastPrice: mid,
              openPrice: mid,
              highPrice: mid,
              lowPrice: mid,
              priceChange: 0,
              priceChangePercent: 0,
              volumeBase: 0,
              volumeQuote: 0,
              bidPrice: bid,
              askPrice: ask,
              source: "binance",
              updatedAt: now,
            };
          }
          const change = mid - prev.openPrice;
          const pct = prev.openPrice > 0 ? (change / prev.openPrice) * 100 : prev.priceChangePercent;
          return {
            ...prev,
            lastPrice: mid,
            bidPrice: bid,
            askPrice: ask,
            highPrice: Math.max(prev.highPrice, mid),
            lowPrice: prev.lowPrice > 0 ? Math.min(prev.lowPrice, mid) : mid,
            priceChange: change,
            priceChangePercent: pct,
            source: "binance",
            updatedAt: now,
          };
        });
        setHealth((h) => ({ ...h, ws: { ...h.ws, connected: true, lastTickAt: now } }));
      },
      onMiniTicker: (last, open, high, low, volBase, volQuote) => {
        const now = Date.now();
        const change = last - open;
        const pct = open > 0 ? (change / open) * 100 : 0;
        setTicker((prev) => ({
          lastPrice: last,
          openPrice: open,
          highPrice: high,
          lowPrice: low,
          priceChange: change,
          priceChangePercent: pct,
          volumeBase: volBase,
          volumeQuote: volQuote,
          bidPrice: prev?.bidPrice ?? last,
          askPrice: prev?.askPrice ?? last,
          source: "binance",
          updatedAt: now,
        }));
      },
      onDepth: (book) => {
        setOrderBook(book);
      },
    });
    return disconnect;
  }, [triggerFlash]);

  // Live raw exchange price (PAXG/XAUT) & Basis Context
  const liveRawPrice = useMemo(() => {
    if (ticker?.lastPrice && ticker.lastPrice > 0) return ticker.lastPrice;
    const h1 = candlesByTf.H1;
    if (h1 && h1.length > 0) return h1[h1.length - 1].close;
    return spot?.price ?? null;
  }, [ticker, candlesByTf.H1, spot]);

  const basisCtx = useMemo(
    () =>
      buildBasisContext(
        refMode,
        spot?.price ?? null,
        liveRawPrice,
        macro?.usdThb ?? null,
        thaiGold?.barSell ?? null
      ),
    [refMode, spot, liveRawPrice, macro, thaiGold]
  );

  // Sync browser tab title with live gold price
  useEffect(() => {
    if (!liveRawPrice) return;
    const display = formatRefPrice(liveRawPrice, basisCtx);
    document.title = `${display} ${getRefLabel(refMode)} — Fam บอทวิเคราะห์ทองคำ`;
  }, [liveRawPrice, basisCtx, refMode]);

  // Quantize orderbook & live price lightly so indicator math stays responsive without heavy churn
  const quantizedRawPrice = liveRawPrice ? Math.round(liveRawPrice * 4) / 4 : null;
  const quantizedBookImbalance = orderBook ? Math.round(orderBook.imbalancePct / 2) * 2 : null;
  const stableOrderBookRef = useRef<OrderBookSnapshot | null>(null);
  if (orderBook) stableOrderBookRef.current = orderBook;

  // Compute real quantitative analysis for all 6 timeframes
  const analyses = useMemo(() => {
    const out: Partial<Record<TimeframeKey, TimeframeAnalysis>> = {};
    const bookForMath = quantizedBookImbalance !== null ? stableOrderBookRef.current : null;

    for (const tf of TIMEFRAME_ORDER) {
      const rawCandles = candlesByTf[tf];
      if (!rawCandles || rawCandles.length < 40) continue;
      let working = rawCandles;
      if (quantizedRawPrice && quantizedRawPrice > 0) {
        const last = rawCandles[rawCandles.length - 1];
        if (Math.abs(last.close - quantizedRawPrice) >= 0.05) {
          working = [
            ...rawCandles.slice(0, -1),
            {
              ...last,
              close: quantizedRawPrice,
              high: Math.max(last.high, quantizedRawPrice),
              low: Math.min(last.low, quantizedRawPrice),
            },
          ];
        }
      }
      out[tf] = analyzeTimeframe(tf, working, bookForMath, macro);
    }
    return out;
  }, [candlesByTf, quantizedRawPrice, quantizedBookImbalance, macro]);

  const currentAnalysis = analyses[selectedTf] ?? null;
  const consensus = useMemo(() => computeConsensus(analyses), [analyses]);

  // Real zero-lookahead walk-forward backtest on selected timeframe & threshold
  const backtest = useMemo(() => {
    const raw = candlesByTf[selectedTf];
    if (!raw || raw.length < 70) return null;
    return runRealBacktest(selectedTf, raw, settings.threshold);
  }, [candlesByTf, selectedTf, settings.threshold]);

  // Real alert dispatcher (sound + browser + Telegram + Webhook)
  const dispatchSignalAlert = useCallback(
    async (
      analysis: TimeframeAnalysis,
      options: { isTest?: boolean; forceChannels?: boolean } = {}
    ) => {
      const { isTest = false, forceChannels = false } = options;
      const msg = formatSignalMessage(analysis, basisCtx, isTest);
      const channelsSent: string[] = ["เว็บ"];

      if (settings.soundEnabled) {
        playAlertTone(analysis.direction);
      }
      if (settings.browserNotify && sendBrowserNotification(msg.title, msg.body)) {
        channelsSent.push("Desktop");
      }

      if ((settings.telegramEnabled || forceChannels) && settings.telegramToken && settings.telegramChatId) {
        const res = await sendTelegramMessage(settings.telegramToken, settings.telegramChatId, msg.html);
        if (res.ok) channelsSent.push("Telegram");
      }

      if ((settings.webhookEnabled || forceChannels) && settings.webhookUrl) {
        const payload = buildLiveWebhookPayload(
          analysis,
          basisCtx,
          getExchangeDisplayName(health.candles.source)
        );
        const res = await sendWebhookAlert(settings.webhookUrl, payload, msg.plain);
        if (res.ok) channelsSent.push("Webhook");
      }

      const record: TriggeredAlert = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        kind: isTest ? "test" : "signal",
        tf: analysis.tf,
        direction: analysis.direction,
        upPct: analysis.upPct,
        downPct: analysis.downPct,
        title: msg.title,
        detail: msg.body,
        priceText: formatRefPrice(analysis.entry, basisCtx),
        channelsSent,
      };
      pushHistoryAndToast(record);
      return record;
    },
    [basisCtx, settings, health.candles.source, pushHistoryAndToast]
  );

  // Auto-monitor real timeframe signals against user's threshold & cooldown
  useEffect(() => {
    if (!settings.autoMonitor) return;
    const now = Date.now();
    const cooldownMs = settings.cooldownMinutes * 60_000;

    for (const tf of settings.monitoredTfs) {
      const a = analyses[tf];
      if (!a || a.direction === "neutral") continue;
      if (a.dominantPct < settings.threshold) continue;

      const prev = lastFiredSignalRef.current[tf];
      const sameDirInCooldown = prev && prev.direction === a.direction && now - prev.at < cooldownMs;
      const flippedTooFast = prev && now - prev.at < 60_000;
      if (sameDirInCooldown || flippedTooFast) continue;

      lastFiredSignalRef.current[tf] = { at: now, direction: a.direction };
      void dispatchSignalAlert(a, { isTest: false });
    }
  }, [analyses, settings.autoMonitor, settings.monitoredTfs, settings.threshold, settings.cooldownMinutes, dispatchSignalAlert]);

  // Custom price alert management & live trigger check
  const addPriceAlert = useCallback(
    (alert: Omit<PriceAlert, "id" | "active" | "createdAt">) => {
      const item: PriceAlert = {
        ...alert,
        id: `pa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        active: true,
        createdAt: Date.now(),
      };
      setPriceAlertsState((prev) => {
        const next = [item, ...prev].slice(0, 20);
        savePriceAlerts(next);
        return next;
      });
    },
    []
  );

  const removePriceAlert = useCallback((id: string) => {
    setPriceAlertsState((prev) => {
      const next = prev.filter((a) => a.id !== id);
      savePriceAlerts(next);
      return next;
    });
  }, []);

  const clearAlertHistory = useCallback(() => {
    setAlertHistoryState([]);
    saveAlertHistory([]);
  }, []);

  useEffect(() => {
    if (!liveRawPrice) return;
    const activeOnes = priceAlerts.filter((a) => a.active);
    if (activeOnes.length === 0) return;

    const triggeredIds: string[] = [];
    for (const pa of activeOnes) {
      const ctxForAlert = buildBasisContext(
        pa.refMode,
        spot?.price ?? null,
        liveRawPrice,
        macro?.usdThb ?? null,
        thaiGold?.barSell ?? null
      );
      const currentVal = convertPrice(liveRawPrice, ctxForAlert);
      const hit =
        (pa.condition === "above" && currentVal >= pa.targetPrice) ||
        (pa.condition === "below" && currentVal <= pa.targetPrice);

      if (hit) {
        triggeredIds.push(pa.id);
        const dir: Direction = pa.condition === "above" ? "up" : "down";
        const unit = pa.refMode === "thb" ? "฿" : "$";
        const targetTxt = `${unit}${pa.targetPrice.toLocaleString("en-US", {
          maximumFractionDigits: pa.refMode === "thb" ? 0 : 2,
        })}`;
        const nowTxt = formatRefPrice(liveRawPrice, ctxForAlert);
        const title = `ถึงราคาเป้าหมาย ${getRefLabel(pa.refMode)} ${
          pa.condition === "above" ? "≥" : "≤"
        } ${targetTxt}`;
        const detail = `ราคาปัจจุบัน ${nowTxt}${pa.note ? ` • ${pa.note}` : ""}`;

        if (settings.soundEnabled) playAlertTone(dir);
        const browserOk = settings.browserNotify && sendBrowserNotification(title, detail);
        void (async () => {
          const channelsSent: string[] = ["เว็บ"];
          if (browserOk) channelsSent.push("Desktop");
          if (settings.telegramEnabled && settings.telegramToken && settings.telegramChatId) {
            const res = await sendTelegramMessage(
              settings.telegramToken,
              settings.telegramChatId,
              `🔔 <b>${title}</b>\n${detail}`
            );
            if (res.ok) channelsSent.push("Telegram");
          }
          if (settings.webhookEnabled && settings.webhookUrl) {
            const res = await sendWebhookAlert(
              settings.webhookUrl,
              {
                bot: "Fam Gold Bot",
                event: "PRICE_ALERT",
                reference: getRefLabel(pa.refMode),
                condition: pa.condition,
                target_price: pa.targetPrice,
                current_price: Number(currentVal.toFixed(2)),
                note: pa.note,
                timestamp: new Date().toISOString(),
              },
              `🔔 ${title} — ${detail}`
            );
            if (res.ok) channelsSent.push("Webhook");
          }
          pushHistoryAndToast({
            id: `pah-${Date.now()}-${pa.id}`,
            timestamp: Date.now(),
            kind: "price",
            direction: dir,
            title,
            detail,
            priceText: nowTxt,
            channelsSent,
          });
        })();
      }
    }

    if (triggeredIds.length > 0) {
      setPriceAlertsState((prev) => {
        const next = prev.map((a) =>
          triggeredIds.includes(a.id) ? { ...a, active: false, triggeredAt: Date.now() } : a
        );
        savePriceAlerts(next);
        return next;
      });
    }
  }, [liveRawPrice, priceAlerts, spot, macro, thaiGold, settings, pushHistoryAndToast]);

  const liveWebhookJson = useMemo(() => {
    if (!currentAnalysis) return null;
    return JSON.stringify(
      buildLiveWebhookPayload(
        currentAnalysis,
        basisCtx,
        getExchangeDisplayName(health.candles.source)
      ),
      null,
      2
    );
  }, [currentAnalysis, basisCtx, health.candles.source]);

  return {
    spot,
    ticker,
    orderBook,
    thaiGold,
    macro,
    liveRawPrice,
    basisCtx,
    health,
    loading,
    refreshing,
    tickFlash,
    clockNow,
    selectedTf,
    setSelectedTf,
    refMode,
    setRefMode,
    analyses,
    currentAnalysis,
    consensus,
    backtest,
    settings,
    updateSettings,
    priceAlerts,
    addPriceAlert,
    removePriceAlert,
    alertHistory,
    clearAlertHistory,
    activeToast,
    dismissToast: () => setActiveToast(null),
    refreshAll,
    dispatchSignalAlert,
    liveWebhookJson,
  };
}
