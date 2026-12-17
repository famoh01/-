import {
  Candle,
  ExchangeSource,
  MacroSnapshot,
  OrderBookSnapshot,
  SpotGoldSnapshot,
  ThaiGoldSnapshot,
  Ticker24h,
  TimeframeKey,
} from "../types/market";

export const TIMEFRAME_ORDER: TimeframeKey[] = ["M5", "M15", "M30", "H1", "H4", "D1"];

const BINANCE_INTERVAL: Record<TimeframeKey, string> = {
  M5: "5m",
  M15: "15m",
  M30: "30m",
  H1: "1h",
  H4: "4h",
  D1: "1d",
};

const OKX_BAR: Record<TimeframeKey, string> = {
  M5: "5m",
  M15: "15m",
  M30: "30m",
  H1: "1H",
  H4: "4H",
  D1: "1Dutc",
};

const KRAKEN_INTERVAL: Record<TimeframeKey, number> = {
  M5: 5,
  M15: 15,
  M30: 30,
  H1: 60,
  H4: 240,
  D1: 1440,
};

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

/** Real-time international XAU/USD Spot price via Gold-API (CORS: *) */
export async function fetchSpotXau(): Promise<{ data: SpotGoldSnapshot; latencyMs: number }> {
  const t0 = performance.now();
  const raw = await fetchJsonWithTimeout<{
    price: number;
    updatedAt?: string;
    symbol?: string;
  }>("https://api.gold-api.com/price/XAU", 7500);

  if (typeof raw.price !== "number" || !Number.isFinite(raw.price) || raw.price <= 0) {
    throw new Error("Invalid XAU price");
  }
  const updatedAtIso = raw.updatedAt ?? new Date().toISOString();
  const parsedMs = Date.parse(updatedAtIso);
  return {
    latencyMs: Math.round(performance.now() - t0),
    data: {
      price: raw.price,
      updatedAtIso,
      updatedAtMs: Number.isFinite(parsedMs) ? parsedMs : Date.now(),
      source: "Gold-API (XAU/USD Spot)",
    },
  };
}

/** Real-time 96.5% Thai Gold Traders Association price (CORS: *) */
export async function fetchThaiGold(): Promise<ThaiGoldSnapshot> {
  const raw = await fetchJsonWithTimeout<{
    status: string;
    response: {
      update_date: string;
      update_time: string;
      price: {
        gold: { buy: string; sell: string };
        gold_bar: { buy: string; sell: string };
      };
    };
  }>("https://api.chnwt.dev/thai-gold-api/latest", 8000);

  const parseNum = (s: string) => Number(String(s).replace(/,/g, "").trim());
  const barBuy = parseNum(raw.response.price.gold_bar.buy);
  const barSell = parseNum(raw.response.price.gold_bar.sell);
  const ornamentBuy = parseNum(raw.response.price.gold.buy);
  const ornamentSell = parseNum(raw.response.price.gold.sell);

  if (!Number.isFinite(barSell) || barSell <= 0) {
    throw new Error("Invalid Thai gold response");
  }

  return {
    barBuy,
    barSell,
    ornamentBuy,
    ornamentSell,
    updateDate: raw.response.update_date,
    updateTime: raw.response.update_time,
    fetchedAt: Date.now(),
  };
}

/** Compute official ICE US Dollar Index (DXY) from USD-based FX rates */
function computeIceDxy(rates: Record<string, number>): number {
  const eurUsd = 1 / rates.EUR;
  const usdJpy = rates.JPY;
  const gbpUsd = 1 / rates.GBP;
  const usdCad = rates.CAD;
  const usdSek = rates.SEK;
  const usdChf = rates.CHF;
  return (
    50.14348112 *
    Math.pow(eurUsd, -0.576) *
    Math.pow(usdJpy, 0.136) *
    Math.pow(gbpUsd, -0.119) *
    Math.pow(usdCad, 0.091) *
    Math.pow(usdSek, 0.042) *
    Math.pow(usdChf, 0.036)
  );
}

/** Real USD/THB & ICE DXY via Frankfurter (ECB data, CORS: *) */
export async function fetchMacroUsd(): Promise<MacroSnapshot> {
  const symbols = "THB,EUR,JPY,GBP,CHF,CAD,SEK";
  const startDate = new Date(Date.now() - 12 * 86_400_000).toISOString().slice(0, 10);

  try {
    const range = await fetchJsonWithTimeout<{
      rates: Record<string, Record<string, number>>;
    }>(`https://api.frankfurter.dev/v1/${startDate}..?base=USD&symbols=${symbols}`, 8000);

    const dates = Object.keys(range.rates).sort();
    if (dates.length >= 2) {
      const latestDate = dates[dates.length - 1];
      const prevDate = dates[dates.length - 2];
      const latest = range.rates[latestDate];
      const prev = range.rates[prevDate];
      const dxy = computeIceDxy(latest);
      const prevDxy = computeIceDxy(prev);
      return {
        usdThb: latest.THB,
        dxy,
        prevDxy,
        dxyChangePct: ((dxy - prevDxy) / prevDxy) * 100,
        rateDate: latestDate,
        fetchedAt: Date.now(),
      };
    }
  } catch {
    // Fall through to single latest endpoint
  }

  const single = await fetchJsonWithTimeout<{
    date: string;
    rates: Record<string, number>;
  }>(`https://api.frankfurter.dev/v1/latest?base=USD&symbols=${symbols}`, 8000);

  const dxy = computeIceDxy(single.rates);
  return {
    usdThb: single.rates.THB,
    dxy,
    prevDxy: dxy,
    dxyChangePct: 0,
    rateDate: single.date,
    fetchedAt: Date.now(),
  };
}

/** Fetch real OHLCV klines from Binance Vision PAXG/USDT (1 PAXG = 1 oz LBMA gold bar) */
async function fetchBinanceKlines(tf: TimeframeKey, limit = 200): Promise<Candle[]> {
  const interval = BINANCE_INTERVAL[tf];
  const raw = await fetchJsonWithTimeout<unknown[][]>(
    `https://data-api.binance.vision/api/v3/klines?symbol=PAXGUSDT&interval=${interval}&limit=${limit}`,
    8500
  );
  return raw.map((row) => ({
    time: Number(row[0]),
    open: Number(row[1]),
    high: Number(row[2]),
    low: Number(row[3]),
    close: Number(row[4]),
    volume: Number(row[5]),
    takerBuyVolume: Number(row[9]),
  }));
}

/** Fallback: OKX XAUT/USDT (Tether Gold, 1 XAUT = 1 oz physical gold) */
async function fetchOkxKlines(tf: TimeframeKey, limit = 200): Promise<Candle[]> {
  const bar = OKX_BAR[tf];
  const raw = await fetchJsonWithTimeout<{ code: string; data: string[][] }>(
    `https://www.okx.com/api/v5/market/candles?instId=XAUT-USDT&bar=${bar}&limit=${Math.min(limit, 300)}`,
    8500
  );
  if (raw.code !== "0" || !Array.isArray(raw.data) || raw.data.length === 0) {
    throw new Error("OKX empty candles");
  }
  // OKX returns newest-first -> reverse to chronological order
  return [...raw.data].reverse().map((row) => ({
    time: Number(row[0]),
    open: Number(row[1]),
    high: Number(row[2]),
    low: Number(row[3]),
    close: Number(row[4]),
    volume: Number(row[5]),
  }));
}

/** Fallback 2: Kraken PAXG/USD */
async function fetchKrakenKlines(tf: TimeframeKey, limit = 200): Promise<Candle[]> {
  const interval = KRAKEN_INTERVAL[tf];
  const raw = await fetchJsonWithTimeout<{
    error: string[];
    result: Record<string, unknown[][]>;
  }>(`https://api.kraken.com/0/public/OHLC?pair=PAXGUSD&interval=${interval}`, 8500);
  const series = raw.result?.PAXGUSD;
  if (!Array.isArray(series) || series.length === 0) {
    throw new Error("Kraken empty candles");
  }
  return series.slice(-limit).map((row) => ({
    time: Number(row[0]) * 1000,
    open: Number(row[1]),
    high: Number(row[2]),
    low: Number(row[3]),
    close: Number(row[4]),
    volume: Number(row[6]),
  }));
}

/** Fetch all 6 timeframes in parallel with automatic exchange failover */
export async function fetchAllGoldKlines(
  limit = 200
): Promise<{
  candlesByTf: Record<TimeframeKey, Candle[]>;
  source: ExchangeSource;
  latencyMs: number;
}> {
  const t0 = performance.now();
  const providers: { name: ExchangeSource; fn: (tf: TimeframeKey, lim: number) => Promise<Candle[]> }[] = [
    { name: "binance", fn: fetchBinanceKlines },
    { name: "okx", fn: fetchOkxKlines },
    { name: "kraken", fn: fetchKrakenKlines },
  ];

  let lastErr: unknown;
  for (const provider of providers) {
    try {
      const results = await Promise.all(TIMEFRAME_ORDER.map((tf) => provider.fn(tf, limit)));
      const map = {} as Record<TimeframeKey, Candle[]>;
      TIMEFRAME_ORDER.forEach((tf, idx) => {
        if (results[idx].length < 40) {
          throw new Error(`Insufficient candles on ${tf}`);
        }
        map[tf] = results[idx];
      });
      return {
        candlesByTf: map,
        source: provider.name,
        latencyMs: Math.round(performance.now() - t0),
      };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error("Unable to fetch live gold candles");
}

/** Fetch 24h Ticker from Binance Vision (with OKX fallback) */
export async function fetchGoldTicker24h(): Promise<Ticker24h> {
  try {
    const raw = await fetchJsonWithTimeout<Record<string, string>>(
      "https://data-api.binance.vision/api/v3/ticker/24hr?symbol=PAXGUSDT",
      7000
    );
    return {
      lastPrice: Number(raw.lastPrice),
      openPrice: Number(raw.openPrice),
      highPrice: Number(raw.highPrice),
      lowPrice: Number(raw.lowPrice),
      priceChange: Number(raw.priceChange),
      priceChangePercent: Number(raw.priceChangePercent),
      volumeBase: Number(raw.volume),
      volumeQuote: Number(raw.quoteVolume),
      bidPrice: Number(raw.bidPrice),
      askPrice: Number(raw.askPrice),
      source: "binance",
      updatedAt: Date.now(),
    };
  } catch {
    const raw = await fetchJsonWithTimeout<{ code: string; data: Record<string, string>[] }>(
      "https://www.okx.com/api/v5/market/ticker?instId=XAUT-USDT",
      7000
    );
    const d = raw.data[0];
    const last = Number(d.last);
    const open = Number(d.open24h);
    return {
      lastPrice: last,
      openPrice: open,
      highPrice: Number(d.high24h),
      lowPrice: Number(d.low24h),
      priceChange: last - open,
      priceChangePercent: open > 0 ? ((last - open) / open) * 100 : 0,
      volumeBase: Number(d.vol24h),
      volumeQuote: Number(d.volCcy24h),
      bidPrice: Number(d.bidPx),
      askPrice: Number(d.askPx),
      source: "okx",
      updatedAt: Date.now(),
    };
  }
}

export function buildOrderBookSnapshot(
  rawBids: [string, string][],
  rawAsks: [string, string][]
): OrderBookSnapshot {
  const bids = rawBids.slice(0, 10).map(([p, q]) => ({ price: Number(p), qty: Number(q) }));
  const asks = rawAsks.slice(0, 10).map(([p, q]) => ({ price: Number(p), qty: Number(q) }));
  const bidTotalQty = bids.reduce((s, b) => s + b.qty, 0);
  const askTotalQty = asks.reduce((s, a) => s + a.qty, 0);
  const bidTotalUsd = bids.reduce((s, b) => s + b.price * b.qty, 0);
  const askTotalUsd = asks.reduce((s, a) => s + a.price * a.qty, 0);
  const total = bidTotalQty + askTotalQty || 1;
  const bestBid = bids[0]?.price ?? 0;
  const bestAsk = asks[0]?.price ?? 0;
  return {
    bids,
    asks,
    bidTotalQty,
    askTotalQty,
    bidTotalUsd,
    askTotalUsd,
    imbalancePct: ((bidTotalQty - askTotalQty) / total) * 100,
    bestBid,
    bestAsk,
    spreadUsd: Math.max(0, bestAsk - bestBid),
    updatedAt: Date.now(),
  };
}

/** Initial REST Order Book snapshot */
export async function fetchOrderBook(): Promise<OrderBookSnapshot> {
  const raw = await fetchJsonWithTimeout<{
    bids: [string, string][];
    asks: [string, string][];
  }>("https://data-api.binance.vision/api/v3/depth?symbol=PAXGUSDT&limit=10", 6500);
  return buildOrderBookSnapshot(raw.bids, raw.asks);
}

export interface StreamCallbacks {
  onStatus: (connected: boolean, reconnects: number) => void;
  onBookTicker: (bid: number, ask: number) => void;
  onMiniTicker: (last: number, open: number, high: number, low: number, volBase: number, volQuote: number) => void;
  onDepth: (book: OrderBookSnapshot) => void;
}

/** Live sub-second WebSocket stream for PAXG/USDT via Binance Vision public endpoint */
export function connectGoldStream(cb: StreamCallbacks): () => void {
  let ws: WebSocket | null = null;
  let closedByUser = false;
  let reconnects = 0;
  let retryTimer: number | null = null;

  const url =
    "wss://data-stream.binance.vision/stream?streams=paxgusdt@bookTicker/paxgusdt@miniTicker/paxgusdt@depth10@1000ms";

  const open = () => {
    if (closedByUser) return;
    try {
      ws = new WebSocket(url);
    } catch {
      scheduleReconnect();
      return;
    }

    ws.onopen = () => {
      reconnects = 0;
      cb.onStatus(true, 0);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          stream?: string;
          data?: Record<string, unknown>;
        };
        if (!msg.stream || !msg.data) return;

        if (msg.stream.endsWith("@bookTicker")) {
          const bid = Number(msg.data.b);
          const ask = Number(msg.data.a);
          if (bid > 0 && ask > 0) cb.onBookTicker(bid, ask);
        } else if (msg.stream.endsWith("@miniTicker")) {
          const last = Number(msg.data.c);
          const openP = Number(msg.data.o);
          const high = Number(msg.data.h);
          const low = Number(msg.data.l);
          const vBase = Number(msg.data.v);
          const vQuote = Number(msg.data.q);
          if (last > 0) cb.onMiniTicker(last, openP, high, low, vBase, vQuote);
        } else if (msg.stream.includes("@depth10")) {
          const bids = msg.data.bids as [string, string][] | undefined;
          const asks = msg.data.asks as [string, string][] | undefined;
          if (Array.isArray(bids) && Array.isArray(asks)) {
            cb.onDepth(buildOrderBookSnapshot(bids, asks));
          }
        }
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onerror = () => {
      // onclose will trigger reconnect
    };

    ws.onclose = () => {
      cb.onStatus(false, reconnects);
      if (!closedByUser) scheduleReconnect();
    };
  };

  const scheduleReconnect = () => {
    if (closedByUser || retryTimer !== null) return;
    reconnects += 1;
    cb.onStatus(false, reconnects);
    const delay = Math.min(25_000, 1800 * Math.pow(1.6, Math.min(reconnects, 6)));
    retryTimer = window.setTimeout(() => {
      retryTimer = null;
      open();
    }, delay);
  };

  open();

  return () => {
    closedByUser = true;
    if (retryTimer !== null) window.clearTimeout(retryTimer);
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      ws.close();
    }
  };
}

export function getExchangeDisplayName(source: ExchangeSource | null): string {
  if (source === "binance") return "Binance Vision (PAXG/USDT)";
  if (source === "okx") return "OKX (XAUT/USDT)";
  if (source === "kraken") return "Kraken (PAXG/USD)";
  return "กำลังเชื่อมต่อ...";
}
