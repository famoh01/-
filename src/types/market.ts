export type TimeframeKey = "M5" | "M15" | "M30" | "H1" | "H4" | "D1";

export type Direction = "up" | "down" | "neutral";

export type PriceRefMode = "xau" | "paxg" | "thb";

export type ExchangeSource = "binance" | "okx" | "kraken";

export interface Candle {
  time: number; // UTC ms
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  takerBuyVolume?: number; // Exact buyer-initiated volume when provided by Binance
}

export interface OrderBookLevel {
  price: number;
  qty: number;
}

export interface OrderBookSnapshot {
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  bidTotalQty: number;
  askTotalQty: number;
  bidTotalUsd: number;
  askTotalUsd: number;
  imbalancePct: number; // -100 (all ask) to +100 (all bid)
  bestBid: number;
  bestAsk: number;
  spreadUsd: number;
  updatedAt: number;
}

export interface Ticker24h {
  lastPrice: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  priceChange: number;
  priceChangePercent: number;
  volumeBase: number;
  volumeQuote: number;
  bidPrice: number;
  askPrice: number;
  source: ExchangeSource;
  updatedAt: number;
}

export interface SpotGoldSnapshot {
  price: number;
  updatedAtIso: string;
  updatedAtMs: number;
  source: string;
}

export interface ThaiGoldSnapshot {
  barBuy: number;
  barSell: number;
  ornamentBuy: number;
  ornamentSell: number;
  updateDate: string;
  updateTime: string;
  fetchedAt: number;
}

export interface MacroSnapshot {
  usdThb: number;
  dxy: number;
  prevDxy: number;
  dxyChangePct: number;
  rateDate: string;
  fetchedAt: number;
}

export interface FactorScore {
  id: string;
  name: string;
  shortName: string;
  weight: number; // 0..1 summing to 1
  score: number; // -1..+1
  bias: Direction;
  strengthPct: number; // 50..100 directional display
  detail: string;
}

export interface PivotLevels {
  r2: number;
  r1: number;
  pivot: number;
  s1: number;
  s2: number;
  periodHigh: number;
  periodLow: number;
}

export interface IndicatorReadout {
  ema9: number;
  ema21: number;
  ema50: number;
  rsi14: number;
  macd: number;
  macdSignal: number;
  macdHist: number;
  bbUpper: number;
  bbMiddle: number;
  bbLower: number;
  bbPercentB: number;
  atr14: number;
  atrPct: number;
  adx14: number;
  plusDI: number;
  minusDI: number;
  buyFlowPct: number; // 0..100
  isExactOrderFlow: boolean;
}

export interface ChartSeriesPoint {
  time: number;
  label: string;
  fullLabel: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  ema21: number | null;
  ema50: number | null;
  probUp: number;
  rsi: number | null;
}

export interface TimeframeAnalysis {
  tf: TimeframeKey;
  label: string;
  horizon: string;
  weight: number;
  candleCount: number;
  lastCandleTime: number;
  close: number;
  upPct: number;
  downPct: number;
  dominantPct: number;
  direction: Direction;
  regime: "trending" | "ranging" | "volatile";
  confidenceLabel: string;
  summary: string;
  expectedMovePctLow: number;
  expectedMovePctHigh: number;
  expectedMoveUsdLow: number;
  expectedMoveUsdHigh: number;
  entry: number;
  sl: number;
  tp1: number;
  tp2: number;
  slPct: number;
  tp1Pct: number;
  tp2Pct: number;
  rr1: number;
  rr2: number;
  factors: FactorScore[];
  indicators: IndicatorReadout;
  pivots: PivotLevels;
  sparkline: number[];
  series: ChartSeriesPoint[];
}

export interface ConsensusSummary {
  upPct: number;
  downPct: number;
  dominantPct: number;
  direction: Direction;
  alignedCount: number;
  totalCount: number;
  label: string;
}

export interface BacktestTrade {
  id: string;
  entryTime: number;
  exitTime: number;
  direction: "up" | "down";
  predictedPct: number;
  entryPrice: number;
  slPrice: number;
  tp1Price: number;
  exitPrice: number;
  actualMovePct: number;
  rMultiple: number;
  outcome: "win" | "loss" | "timeout";
  barsHeld: number;
}

export interface BacktestSummary {
  tf: TimeframeKey;
  threshold: number;
  barsTested: number;
  lookaheadBars: number;
  fromTime: number;
  toTime: number;
  totalSignals: number;
  wins: number;
  losses: number;
  timeouts: number;
  winRatePct: number; // wins / (wins + losses) when resolved > 0
  totalWinRatePct: number; // wins / totalSignals
  netR: number;
  avgR: number;
  profitFactor: number | null;
  trades: BacktestTrade[];
}

export interface PriceAlert {
  id: string;
  refMode: PriceRefMode;
  condition: "above" | "below";
  targetPrice: number;
  note: string;
  active: boolean;
  createdAt: number;
  triggeredAt?: number;
}

export interface TriggeredAlert {
  id: string;
  timestamp: number;
  kind: "signal" | "price" | "test";
  tf?: TimeframeKey;
  direction: Direction;
  upPct?: number;
  downPct?: number;
  title: string;
  detail: string;
  priceText: string;
  channelsSent: string[];
}

export interface BotSettings {
  autoMonitor: boolean;
  threshold: number; // 55..82
  monitoredTfs: TimeframeKey[];
  cooldownMinutes: number;
  browserNotify: boolean;
  soundEnabled: boolean;
  telegramEnabled: boolean;
  telegramToken: string;
  telegramChatId: string;
  webhookEnabled: boolean;
  webhookUrl: string;
}

export interface FeedHealth {
  spot: { ok: boolean; latencyMs: number | null; updatedAt: number | null; error?: string };
  candles: {
    ok: boolean;
    source: ExchangeSource | null;
    latencyMs: number | null;
    updatedAt: number | null;
    error?: string;
  };
  ws: { connected: boolean; lastTickAt: number | null; reconnects: number };
  thaiGold: { ok: boolean; updatedAt: number | null; error?: string };
  macro: { ok: boolean; updatedAt: number | null; error?: string };
}

export interface PriceBasisContext {
  refMode: PriceRefMode;
  spotXau: number | null;
  paxgLast: number | null;
  basisUsd: number; // spotXau - paxgLast (0 when unavailable)
  usdThb: number | null;
  thaiBarSell: number | null;
  thaiPremiumPerBaht: number; // aligns spot formula with live สมาคมค้าทองคำ sell
}
