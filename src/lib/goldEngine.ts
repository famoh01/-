import {
  BacktestSummary,
  BacktestTrade,
  Candle,
  ChartSeriesPoint,
  ConsensusSummary,
  Direction,
  FactorScore,
  MacroSnapshot,
  OrderBookSnapshot,
  PivotLevels,
  PriceBasisContext,
  PriceRefMode,
  TimeframeAnalysis,
  TimeframeKey,
} from "../types/market";

export const THAI_BAHT_GOLD_FACTOR = (15.244 / 31.1034768) * 0.965; // ~0.47295

export const TIMEFRAME_META: Record<
  TimeframeKey,
  { label: string; horizon: string; weight: number; lookaheadBars: number; pivotLookback: number }
> = {
  M5: { label: "5 นาที", horizon: "15–40 นาที", weight: 0.1, lookaheadBars: 8, pivotLookback: 48 },
  M15: { label: "15 นาที", horizon: "1–2 ชม.", weight: 0.15, lookaheadBars: 8, pivotLookback: 32 },
  M30: { label: "30 นาที", horizon: "2–4 ชม.", weight: 0.15, lookaheadBars: 8, pivotLookback: 24 },
  H1: { label: "1 ชั่วโมง", horizon: "4–8 ชม.", weight: 0.25, lookaheadBars: 8, pivotLookback: 24 },
  H4: { label: "4 ชั่วโมง", horizon: "12–32 ชม.", weight: 0.2, lookaheadBars: 6, pivotLookback: 18 },
  D1: { label: "รายวัน", horizon: "3–7 วัน", weight: 0.15, lookaheadBars: 5, pivotLookback: 14 },
};

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function calcEMA(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period) return out;
  let sum = 0;
  for (let i = 0; i < period; i++) sum += values[i];
  let prev = sum / period;
  out[period - 1] = prev;
  const k = 2 / (period + 1);
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

function calcRSI(closes: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;
  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gainSum += diff;
    else lossSum += -diff;
  }
  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

function calcMACD(closes: number[], fast = 12, slow = 26, signal = 9) {
  const emaFast = calcEMA(closes, fast);
  const emaSlow = calcEMA(closes, slow);
  const macdLine: (number | null)[] = closes.map((_, i) =>
    emaFast[i] !== null && emaSlow[i] !== null ? (emaFast[i] as number) - (emaSlow[i] as number) : null
  );

  const signalLine: (number | null)[] = new Array(closes.length).fill(null);
  const histogram: (number | null)[] = new Array(closes.length).fill(null);

  const validMacd: number[] = [];
  const validIndices: number[] = [];
  macdLine.forEach((v, idx) => {
    if (v !== null) {
      validMacd.push(v);
      validIndices.push(idx);
    }
  });

  const sigCalc = calcEMA(validMacd, signal);
  sigCalc.forEach((sv, j) => {
    const origIdx = validIndices[j];
    signalLine[origIdx] = sv;
    if (sv !== null && macdLine[origIdx] !== null) {
      histogram[origIdx] = (macdLine[origIdx] as number) - sv;
    }
  });

  return { macdLine, signalLine, histogram };
}

function calcATR(candles: Candle[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length <= period) return out;
  const trs: number[] = [candles[0].high - candles[0].low];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    const prevClose = candles[i - 1].close;
    trs.push(Math.max(c.high - c.low, Math.abs(c.high - prevClose), Math.abs(c.low - prevClose)));
  }
  let sum = 0;
  for (let i = 1; i <= period; i++) sum += trs[i];
  let prev = sum / period;
  out[period] = prev;
  for (let i = period + 1; i < candles.length; i++) {
    prev = (prev * (period - 1) + trs[i]) / period;
    out[i] = prev;
  }
  return out;
}

function calcADX(candles: Candle[], period = 14) {
  const n = candles.length;
  const adx: (number | null)[] = new Array(n).fill(null);
  const plusDI: (number | null)[] = new Array(n).fill(null);
  const minusDI: (number | null)[] = new Array(n).fill(null);
  if (n <= period * 2) return { adx, plusDI, minusDI };

  const tr: number[] = new Array(n).fill(0);
  const pdm: number[] = new Array(n).fill(0);
  const mdm: number[] = new Array(n).fill(0);

  for (let i = 1; i < n; i++) {
    const upMove = candles[i].high - candles[i - 1].high;
    const downMove = candles[i - 1].low - candles[i].low;
    pdm[i] = upMove > downMove && upMove > 0 ? upMove : 0;
    mdm[i] = downMove > upMove && downMove > 0 ? downMove : 0;
    tr[i] = Math.max(
      candles[i].high - candles[i].low,
      Math.abs(candles[i].high - candles[i - 1].close),
      Math.abs(candles[i].low - candles[i - 1].close)
    );
  }

  let sTR = 0;
  let sPDM = 0;
  let sMDM = 0;
  for (let i = 1; i <= period; i++) {
    sTR += tr[i];
    sPDM += pdm[i];
    sMDM += mdm[i];
  }

  const dx: number[] = new Array(n).fill(0);
  for (let i = period; i < n; i++) {
    if (i > period) {
      sTR = sTR - sTR / period + tr[i];
      sPDM = sPDM - sPDM / period + pdm[i];
      sMDM = sMDM - sMDM / period + mdm[i];
    }
    const pdi = sTR > 0 ? (100 * sPDM) / sTR : 0;
    const mdi = sTR > 0 ? (100 * sMDM) / sTR : 0;
    plusDI[i] = pdi;
    minusDI[i] = mdi;
    const denom = pdi + mdi;
    dx[i] = denom > 0 ? (100 * Math.abs(pdi - mdi)) / denom : 0;
  }

  let dxSum = 0;
  for (let i = period; i < period * 2; i++) dxSum += dx[i];
  let prevAdx = dxSum / period;
  adx[period * 2 - 1] = prevAdx;
  for (let i = period * 2; i < n; i++) {
    prevAdx = (prevAdx * (period - 1) + dx[i]) / period;
    adx[i] = prevAdx;
  }

  return { adx, plusDI, minusDI };
}

function calcBollinger(closes: number[], period = 20, mult = 2) {
  const n = closes.length;
  const upper: (number | null)[] = new Array(n).fill(null);
  const middle: (number | null)[] = new Array(n).fill(null);
  const lower: (number | null)[] = new Array(n).fill(null);
  const percentB: (number | null)[] = new Array(n).fill(null);

  for (let i = period - 1; i < n; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += closes[j];
    const mean = sum / period;
    let sq = 0;
    for (let j = i - period + 1; j <= i; j++) sq += Math.pow(closes[j] - mean, 2);
    const std = Math.sqrt(sq / period);
    const u = mean + mult * std;
    const l = mean - mult * std;
    upper[i] = u;
    middle[i] = mean;
    lower[i] = l;
    percentB[i] = u > l ? (closes[i] - l) / (u - l) : 0.5;
  }
  return { upper, middle, lower, percentB };
}

interface PrecomputedIndicators {
  ema9: (number | null)[];
  ema21: (number | null)[];
  ema50: (number | null)[];
  rsi14: (number | null)[];
  macdLine: (number | null)[];
  signalLine: (number | null)[];
  histogram: (number | null)[];
  atr14: (number | null)[];
  adx14: (number | null)[];
  plusDI: (number | null)[];
  minusDI: (number | null)[];
  bbUpper: (number | null)[];
  bbMiddle: (number | null)[];
  bbLower: (number | null)[];
  bbPercentB: (number | null)[];
}

function precomputeIndicators(candles: Candle[]): PrecomputedIndicators {
  const closes = candles.map((c) => c.close);
  const ema9 = calcEMA(closes, 9);
  const ema21 = calcEMA(closes, 21);
  const ema50 = calcEMA(closes, 50);
  const rsi14 = calcRSI(closes, 14);
  const { macdLine, signalLine, histogram } = calcMACD(closes, 12, 26, 9);
  const atr14 = calcATR(candles, 14);
  const { adx: adx14, plusDI, minusDI } = calcADX(candles, 14);
  const { upper: bbUpper, middle: bbMiddle, lower: bbLower, percentB: bbPercentB } = calcBollinger(
    closes,
    20,
    2
  );
  return {
    ema9,
    ema21,
    ema50,
    rsi14,
    macdLine,
    signalLine,
    histogram,
    atr14,
    adx14,
    plusDI,
    minusDI,
    bbUpper,
    bbMiddle,
    bbLower,
    bbPercentB,
  };
}

function scoreRsi(rsi: number, prevRsi: number): number {
  let base = 0;
  if (rsi >= 50) {
    if (rsi <= 68) {
      base = ((rsi - 50) / 18) * 0.85;
    } else if (rsi <= 78) {
      // Strong momentum starting to cool
      base = 0.85 - ((rsi - 68) / 10) * 0.55;
    } else {
      // Extreme overbought exhaustion risk
      base = clamp(0.3 - ((rsi - 78) / 10) * 0.65, -0.45, 0.3);
    }
  } else {
    if (rsi >= 32) {
      base = -((50 - rsi) / 18) * 0.85;
    } else if (rsi >= 22) {
      base = -0.85 + ((32 - rsi) / 10) * 0.55;
    } else {
      base = clamp(-0.3 + ((22 - rsi) / 10) * 0.65, -0.3, 0.45);
    }
  }
  const slopeBonus = clamp((rsi - prevRsi) / 12, -0.25, 0.25);
  return clamp(base + slopeBonus, -1, 1);
}

function computeOrderFlow(candles: Candle[], idx: number, lookback = 6) {
  const start = Math.max(0, idx - lookback + 1);
  let totalVol = 0;
  let buyVol = 0;
  let exactCount = 0;
  let count = 0;

  for (let i = start; i <= idx; i++) {
    const c = candles[i];
    const v = Math.max(c.volume, 1e-8);
    totalVol += v;
    count++;
    if (typeof c.takerBuyVolume === "number" && Number.isFinite(c.takerBuyVolume)) {
      buyVol += c.takerBuyVolume;
      exactCount++;
    } else {
      const range = c.high - c.low;
      const clv = range > 0 ? (c.close - c.low) / range : 0.5;
      buyVol += v * clv;
    }
  }

  const buyRatio = totalVol > 0 ? clamp(buyVol / totalVol, 0, 1) : 0.5;
  return {
    buyFlowPct: buyRatio * 100,
    isExact: exactCount === count && count > 0,
  };
}

function scoreAtIndex(
  candles: Candle[],
  ind: PrecomputedIndicators,
  idx: number,
  liveOrderBook: OrderBookSnapshot | null,
  liveMacro: MacroSnapshot | null
) {
  const c = candles[idx];
  const close = c.close;
  const atr = Math.max(ind.atr14[idx] ?? close * 0.0025, close * 0.0004);
  const ema9 = ind.ema9[idx] ?? close;
  const ema21 = ind.ema21[idx] ?? close;
  const ema50 = ind.ema50[idx] ?? ema21;
  const ema21Prev = ind.ema21[Math.max(0, idx - 4)] ?? ema21;
  const rsi = ind.rsi14[idx] ?? 50;
  const prevRsi = ind.rsi14[Math.max(0, idx - 2)] ?? rsi;
  const macd = ind.macdLine[idx] ?? 0;
  const macdSig = ind.signalLine[idx] ?? 0;
  const hist = ind.histogram[idx] ?? 0;
  const prevHist = ind.histogram[Math.max(0, idx - 1)] ?? hist;
  const adx = ind.adx14[idx] ?? 20;
  const pdi = ind.plusDI[idx] ?? 20;
  const mdi = ind.minusDI[idx] ?? 20;
  const pctB = ind.bbPercentB[idx] ?? 0.5;

  // 1. EMA Trend Structure (0.26)
  const d9_21 = clamp((ema9 - ema21) / (atr * 1.15), -1, 1);
  const d21_50 = clamp((ema21 - ema50) / (atr * 1.9), -1, 1);
  const dC_50 = clamp((close - ema50) / (atr * 2.1), -1, 1);
  const slope21 = clamp((ema21 - ema21Prev) / (atr * 1.1), -1, 1);
  const emaScore = clamp(d9_21 * 0.34 + d21_50 * 0.28 + dC_50 * 0.18 + slope21 * 0.2, -1, 1);
  const emaDetail =
    ema9 > ema21 && ema21 > ema50
      ? "EMA9 > 21 > 50"
      : ema9 < ema21 && ema21 < ema50
      ? "EMA9 < 21 < 50"
      : close >= ema21
      ? "ราคาเหนือ EMA21"
      : "ราคาใต้ EMA21";

  // 2. RSI 14 Momentum (0.18)
  const rsiScore = scoreRsi(rsi, prevRsi);
  const rsiTag = rsi > 70 ? "Overbought" : rsi < 30 ? "Oversold" : rsi >= 52 ? "โมเมนตัมบวก" : rsi <= 48 ? "โมเมนตัมลบ" : "สมดุล";
  const rsiDetail = `RSI ${rsi.toFixed(1)} (${rsiTag})`;

  // 3. MACD (12, 26, 9) (0.18)
  const histNorm = clamp(hist / (atr * 0.48), -1, 1);
  const histAccel = clamp((hist - prevHist) / (atr * 0.22), -1, 1);
  const macdPos = clamp(macd / (atr * 1.1), -1, 1);
  const macdScore = clamp(histNorm * 0.5 + histAccel * 0.3 + macdPos * 0.2, -1, 1);
  const macdDetail = `Hist ${hist >= 0 ? "+" : ""}${hist.toFixed(2)} ${
    Math.abs(hist) >= Math.abs(prevHist) ? "(เร่งตัว)" : "(แผ่วลง)"
  }`;

  // 4. Real Order Flow / Volume (0.16)
  const flow = computeOrderFlow(candles, idx, 6);
  const flowScore = clamp((flow.buyFlowPct - 50) / 14, -1, 1);
  const flowDetail = `${flow.isExact ? "ซื้อ" : "แรงซื้อ"} ${flow.buyFlowPct.toFixed(1)}% / ขาย ${(
    100 - flow.buyFlowPct
  ).toFixed(1)}%`;

  // 5. Volatility Band + Live Order Book Imbalance (0.12)
  let bbScore = 0;
  if (pctB >= 0.5 && pctB <= 0.92) bbScore = ((pctB - 0.5) / 0.42) * 0.75;
  else if (pctB > 0.92) bbScore = clamp(0.75 - ((pctB - 0.92) / 0.25) * 0.9, -0.35, 0.75);
  else if (pctB >= 0.08) bbScore = -((0.5 - pctB) / 0.42) * 0.75;
  else bbScore = clamp(-0.75 + ((0.08 - pctB) / 0.25) * 0.9, -0.75, 0.35);

  let bookBandScore = bbScore;
  let bookBandDetail = `BB %B ${pctB.toFixed(2)}`;
  if (liveOrderBook) {
    const bookScore = clamp(liveOrderBook.imbalancePct / 45, -1, 1);
    bookBandScore = clamp(bookScore * 0.58 + bbScore * 0.42, -1, 1);
    const bidShare = (liveOrderBook.bidTotalQty / Math.max(liveOrderBook.bidTotalQty + liveOrderBook.askTotalQty, 1e-8)) * 100;
    bookBandDetail = `Bid ${bidShare.toFixed(0)}% • %B ${pctB.toFixed(2)}`;
  }

  // 6. Macro USD / DXY (inverse correlation to gold) (0.10)
  let macroScore = 0;
  let macroDetail = "รอข้อมูล ECB DXY";
  if (liveMacro) {
    macroScore = clamp(-liveMacro.dxyChangePct * 1.45, -1, 1);
    macroDetail = `DXY ${liveMacro.dxy.toFixed(2)} (${liveMacro.dxyChangePct >= 0 ? "+" : ""}${liveMacro.dxyChangePct.toFixed(2)}%)`;
  } else {
    // Inside historical backtest (no per-bar intraday DXY), substitute ADX DI bias so zero look-ahead
    macroScore = clamp((pdi - mdi) / 28, -1, 1);
    macroDetail = `+DI ${pdi.toFixed(0)} / -DI ${mdi.toFixed(0)}`;
  }

  const rawWeighted =
    emaScore * 0.26 +
    rsiScore * 0.18 +
    macdScore * 0.18 +
    flowScore * 0.16 +
    bookBandScore * 0.12 +
    macroScore * 0.1;

  // Attenuate conviction when ADX shows true sideways market
  let regimeMultiplier = 1;
  let regime: "trending" | "ranging" | "volatile" = "trending";
  if (adx < 17) {
    regime = "ranging";
    regimeMultiplier = 0.62 + (adx / 17) * 0.34;
  } else if (atr / close > 0.011) {
    regime = "volatile";
    regimeMultiplier = 0.92;
  } else if (adx > 26) {
    regimeMultiplier = 1 + Math.min(0.14, (adx - 26) * 0.006);
  }

  const adjusted = clamp(rawWeighted * regimeMultiplier, -1.05, 1.05);
  const probUpRaw = 1 / (1 + Math.exp(-adjusted * 2.45));
  const upPct = round1(clamp(probUpRaw * 100, 12, 88));
  const downPct = round1(100 - upPct);

  const toFactor = (
    id: string,
    name: string,
    shortName: string,
    weight: number,
    s: number,
    detail: string
  ): FactorScore => {
    const bias: Direction = Math.abs(s) < 0.08 ? "neutral" : s > 0 ? "up" : "down";
    const strengthPct = Math.round(50 + Math.abs(s) * 46);
    return { id, name, shortName, weight, score: s, bias, strengthPct, detail };
  };

  const factors: FactorScore[] = [
    toFactor("ema", "โครงสร้างเทรนด์ EMA", "EMA 9/21/50", 0.26, emaScore, emaDetail),
    toFactor("rsi", "โมเมนตัม RSI (14)", "RSI 14", 0.18, rsiScore, rsiDetail),
    toFactor("macd", "แรงส่ง MACD", "MACD", 0.18, macdScore, macdDetail),
    toFactor(
      "flow",
      flow.isExact ? "แรงซื้อขายจริง (Order Flow)" : "แรงซื้อขายจากวอลุ่ม",
      "Order Flow",
      0.16,
      flowScore,
      flowDetail
    ),
    toFactor(
      "book",
      liveOrderBook ? "Order Book & Bollinger" : "กรอบ Bollinger %B",
      liveOrderBook ? "Book & BB" : "BB %B",
      0.12,
      bookBandScore,
      bookBandDetail
    ),
    toFactor("macro", "ดัชนีดอลลาร์ (DXY)", "DXY Macro", 0.1, macroScore, macroDetail),
  ];

  return {
    upPct,
    downPct,
    atr,
    adx,
    pdi,
    mdi,
    ema9,
    ema21,
    ema50,
    rsi,
    macd,
    macdSig,
    hist,
    pctB,
    buyFlowPct: flow.buyFlowPct,
    isExactOrderFlow: flow.isExact,
    regime,
    factors,
  };
}

function calcPivots(candles: Candle[], lookback: number): PivotLevels {
  const end = Math.max(1, candles.length - 1);
  const start = Math.max(0, end - lookback);
  let high = -Infinity;
  let low = Infinity;
  for (let i = start; i < end; i++) {
    if (candles[i].high > high) high = candles[i].high;
    if (candles[i].low < low) low = candles[i].low;
  }
  const close = candles[end - 1]?.close ?? candles[candles.length - 1].close;
  if (!Number.isFinite(high)) high = close;
  if (!Number.isFinite(low)) low = close;
  const pivot = (high + low + close) / 3;
  return {
    pivot,
    r1: 2 * pivot - low,
    s1: 2 * pivot - high,
    r2: pivot + (high - low),
    s2: pivot - (high - low),
    periodHigh: high,
    periodLow: low,
  };
}

export function formatThaiTime(tsMs: number, mode: "short" | "date" | "full" | "clock" = "short"): string {
  const d = new Date(tsMs);
  if (mode === "clock") {
    return new Intl.DateTimeFormat("th-TH", {
      timeZone: "Asia/Bangkok",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(d);
  }
  if (mode === "short") {
    return new Intl.DateTimeFormat("th-TH", {
      timeZone: "Asia/Bangkok",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);
  }
  if (mode === "date") {
    return new Intl.DateTimeFormat("th-TH", {
      timeZone: "Asia/Bangkok",
      day: "2-digit",
      month: "short",
    }).format(d);
  }
  return new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

/** Full real-time quantitative analysis for one timeframe */
export function analyzeTimeframe(
  tf: TimeframeKey,
  candles: Candle[],
  liveOrderBook: OrderBookSnapshot | null,
  liveMacro: MacroSnapshot | null
): TimeframeAnalysis {
  const meta = TIMEFRAME_META[tf];
  const ind = precomputeIndicators(candles);
  const lastIdx = candles.length - 1;
  const last = candles[lastIdx];
  const scored = scoreAtIndex(candles, ind, lastIdx, liveOrderBook, liveMacro);

  const upPct = scored.upPct;
  const downPct = scored.downPct;
  const dominantPct = Math.max(upPct, downPct);
  const direction: Direction = Math.abs(upPct - 50) < 3 ? "neutral" : upPct > 50 ? "up" : "down";

  const confidenceLabel =
    direction === "neutral"
      ? "ตลาดก้ำกึ่ง • ควรรอ"
      : dominantPct >= 75
      ? direction === "up"
        ? "แรงซื้อชัดเจนมาก"
        : "แรงขายชัดเจนมาก"
      : dominantPct >= 64
      ? direction === "up"
        ? "โน้มเอียงขาขึ้น"
        : "โน้มเอียงขาลง"
      : direction === "up"
      ? "เอียงขึ้นเล็กน้อย"
      : "เอียงลงเล็กน้อย";

  const alignedFactors = scored.factors.filter((f) => f.bias === direction).length;
  const regimeThai =
    scored.regime === "ranging"
      ? `ตลาดแกว่งตัวแคบ (ADX ${scored.adx.toFixed(0)})`
      : scored.regime === "volatile"
      ? `ความผันผวนสูง (ATR ${( (scored.atr / last.close) * 100 ).toFixed(2)}%)`
      : `มีแนวโน้มชัดเจน (ADX ${scored.adx.toFixed(0)})`;

  const summary =
    direction === "neutral"
      ? `แรงซื้อและแรงขายใกล้เคียงกัน ${regimeThai} — แนะนำรอให้เปอร์เซ็นต์ผ่านเกณฑ์ก่อนตัดสินใจ`
      : `ปัจจัยสอดคล้อง ${alignedFactors} จาก ${scored.factors.length} ด้านฝั่ง${
          direction === "up" ? "ขึ้น" : "ลง"
        } • ${regimeThai}`;

  const atr = scored.atr;
  const expectedMoveUsdLow = atr * 0.85;
  const expectedMoveUsdHigh = atr * 1.65;
  const expectedMovePctLow = (expectedMoveUsdLow / last.close) * 100;
  const expectedMovePctHigh = (expectedMoveUsdHigh / last.close) * 100;

  const entry = last.close;
  const slDist = atr * 1.25;
  const tp1Dist = atr * 1.6;
  const tp2Dist = atr * 2.65;
  const sign = direction === "down" ? -1 : 1;

  const sl = entry - sign * slDist;
  const tp1 = entry + sign * tp1Dist;
  const tp2 = entry + sign * tp2Dist;

  // Build recent 120-bar series for synchronized chart
  const seriesStart = Math.max(0, candles.length - 120);
  const series: ChartSeriesPoint[] = [];
  for (let i = seriesStart; i < candles.length; i++) {
    const ci = candles[i];
    const barScore =
      i === lastIdx
        ? scored.upPct
        : scoreAtIndex(candles, ind, i, null, null).upPct;
    series.push({
      time: ci.time,
      label: formatThaiTime(ci.time, tf === "D1" ? "date" : "short"),
      fullLabel: formatThaiTime(ci.time, tf === "D1" ? "date" : "full"),
      open: ci.open,
      high: ci.high,
      low: ci.low,
      close: ci.close,
      volume: ci.volume,
      ema21: ind.ema21[i],
      ema50: ind.ema50[i],
      probUp: barScore,
      rsi: ind.rsi14[i],
    });
  }

  return {
    tf,
    label: meta.label,
    horizon: meta.horizon,
    weight: meta.weight,
    candleCount: candles.length,
    lastCandleTime: last.time,
    close: last.close,
    upPct,
    downPct,
    dominantPct,
    direction,
    regime: scored.regime,
    confidenceLabel,
    summary,
    expectedMovePctLow,
    expectedMovePctHigh,
    expectedMoveUsdLow,
    expectedMoveUsdHigh,
    entry,
    sl,
    tp1,
    tp2,
    slPct: (slDist / entry) * 100,
    tp1Pct: (tp1Dist / entry) * 100,
    tp2Pct: (tp2Dist / entry) * 100,
    rr1: round1(tp1Dist / slDist),
    rr2: round1(tp2Dist / slDist),
    factors: scored.factors,
    indicators: {
      ema9: scored.ema9,
      ema21: scored.ema21,
      ema50: scored.ema50,
      rsi14: scored.rsi,
      macd: scored.macd,
      macdSignal: scored.macdSig,
      macdHist: scored.hist,
      bbUpper: ind.bbUpper[lastIdx] ?? last.close + atr,
      bbMiddle: ind.bbMiddle[lastIdx] ?? last.close,
      bbLower: ind.bbLower[lastIdx] ?? last.close - atr,
      bbPercentB: scored.pctB,
      atr14: atr,
      atrPct: (atr / last.close) * 100,
      adx14: scored.adx,
      plusDI: scored.pdi,
      minusDI: scored.mdi,
      buyFlowPct: scored.buyFlowPct,
      isExactOrderFlow: scored.isExactOrderFlow,
    },
    pivots: calcPivots(candles, meta.pivotLookback),
    sparkline: candles.slice(-28).map((x) => x.close),
    series,
  };
}

/** Weighted multi-timeframe consensus from all analyzed timeframes */
export function computeConsensus(
  analyses: Partial<Record<TimeframeKey, TimeframeAnalysis>>
): ConsensusSummary | null {
  const list = Object.values(analyses).filter((a): a is TimeframeAnalysis => Boolean(a));
  if (list.length === 0) return null;
  let wSum = 0;
  let upSum = 0;
  for (const a of list) {
    wSum += a.weight;
    upSum += a.upPct * a.weight;
  }
  const upPct = round1(wSum > 0 ? upSum / wSum : 50);
  const downPct = round1(100 - upPct);
  const dominantPct = Math.max(upPct, downPct);
  const direction: Direction = Math.abs(upPct - 50) < 2.5 ? "neutral" : upPct > 50 ? "up" : "down";
  const alignedCount = list.filter((a) => a.direction === direction).length;
  const label =
    direction === "neutral"
      ? "ภาพรวมเป็นกลาง"
      : direction === "up"
      ? `ภาพรวมฝั่งขึ้น (${alignedCount}/${list.length} TF)`
      : `ภาพรวมฝั่งลง (${alignedCount}/${list.length} TF)`;
  return {
    upPct,
    downPct,
    dominantPct,
    direction,
    alignedCount,
    totalCount: list.length,
    label,
  };
}

/** Zero-lookahead walk-forward backtest on REAL historical candles */
export function runRealBacktest(
  tf: TimeframeKey,
  candles: Candle[],
  threshold: number
): BacktestSummary {
  const meta = TIMEFRAME_META[tf];
  const lookahead = meta.lookaheadBars;
  const ind = precomputeIndicators(candles);
  const startIdx = Math.min(candles.length - 1, 52);
  const endIdx = Math.max(startIdx, candles.length - lookahead - 1);

  const trades: BacktestTrade[] = [];
  let skipUntil = startIdx;

  for (let i = startIdx; i < endIdx; i++) {
    if (i < skipUntil) continue;
    const s = scoreAtIndex(candles, ind, i, null, null);
    const dominant = Math.max(s.upPct, s.downPct);
    if (dominant < threshold) continue;

    const direction: "up" | "down" = s.upPct >= 50 ? "up" : "down";
    const entry = candles[i].close;
    const atr = s.atr;
    const slDist = atr * 1.25;
    const tp1Dist = atr * 1.6;
    const slPrice = direction === "up" ? entry - slDist : entry + slDist;
    const tp1Price = direction === "up" ? entry + tp1Dist : entry - tp1Dist;

    let outcome: "win" | "loss" | "timeout" = "timeout";
    let exitPrice = candles[i + lookahead].close;
    let exitTime = candles[i + lookahead].time;
    let barsHeld = lookahead;

    for (let k = 1; k <= lookahead; k++) {
      const bar = candles[i + k];
      if (direction === "up") {
        // Conservative ordering: if both hit same bar, count SL first
        if (bar.low <= slPrice) {
          outcome = "loss";
          exitPrice = slPrice;
          exitTime = bar.time;
          barsHeld = k;
          break;
        }
        if (bar.high >= tp1Price) {
          outcome = "win";
          exitPrice = tp1Price;
          exitTime = bar.time;
          barsHeld = k;
          break;
        }
      } else {
        if (bar.high >= slPrice) {
          outcome = "loss";
          exitPrice = slPrice;
          exitTime = bar.time;
          barsHeld = k;
          break;
        }
        if (bar.low <= tp1Price) {
          outcome = "win";
          exitPrice = tp1Price;
          exitTime = bar.time;
          barsHeld = k;
          break;
        }
      }
    }

    const signedDiff = direction === "up" ? exitPrice - entry : entry - exitPrice;
    const rMultiple = Math.round((signedDiff / slDist) * 100) / 100;
    const actualMovePct = ((exitPrice - entry) / entry) * 100;

    trades.push({
      id: `${tf}-${candles[i].time}`,
      entryTime: candles[i].time,
      exitTime,
      direction,
      predictedPct: dominant,
      entryPrice: entry,
      slPrice,
      tp1Price,
      exitPrice,
      actualMovePct,
      rMultiple,
      outcome,
      barsHeld,
    });

    // Prevent overlapping duplicate positions until trade exits
    skipUntil = i + barsHeld + 1;
  }

  const wins = trades.filter((t) => t.outcome === "win").length;
  const losses = trades.filter((t) => t.outcome === "loss").length;
  const timeouts = trades.filter((t) => t.outcome === "timeout").length;
  const resolved = wins + losses;
  const grossProfit = trades.filter((t) => t.rMultiple > 0).reduce((a, b) => a + b.rMultiple, 0);
  const grossLoss = Math.abs(
    trades.filter((t) => t.rMultiple < 0).reduce((a, b) => a + b.rMultiple, 0)
  );
  const netR = Math.round(trades.reduce((a, b) => a + b.rMultiple, 0) * 100) / 100;

  return {
    tf,
    threshold,
    barsTested: Math.max(0, endIdx - startIdx),
    lookaheadBars: lookahead,
    fromTime: candles[startIdx]?.time ?? Date.now(),
    toTime: candles[endIdx]?.time ?? Date.now(),
    totalSignals: trades.length,
    wins,
    losses,
    timeouts,
    winRatePct: resolved > 0 ? round1((wins / resolved) * 100) : 0,
    totalWinRatePct: trades.length > 0 ? round1((wins / trades.length) * 100) : 0,
    netR,
    avgR: trades.length > 0 ? Math.round((netR / trades.length) * 100) / 100 : 0,
    profitFactor: grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : grossProfit > 0 ? 99 : null,
    trades: [...trades].reverse(), // newest first
  };
}

/** Build price conversion context across XAU/USD Spot, PAXG/USDT, and Thai 96.5% */
export function buildBasisContext(
  refMode: PriceRefMode,
  spotXau: number | null,
  paxgLast: number | null,
  usdThb: number | null,
  thaiBarSell: number | null
): PriceBasisContext {
  const basisUsd = spotXau && paxgLast ? spotXau - paxgLast : 0;
  let thaiPremiumPerBaht = 0;
  if (thaiBarSell && usdThb && (spotXau || paxgLast)) {
    const baseUsd = spotXau ?? (paxgLast as number);
    const theoretical = baseUsd * usdThb * THAI_BAHT_GOLD_FACTOR;
    thaiPremiumPerBaht = thaiBarSell - theoretical;
  }
  return { refMode, spotXau, paxgLast, basisUsd, usdThb, thaiBarSell, thaiPremiumPerBaht };
}

/** Convert a raw exchange (PAXG/XAUT USD) price into the user's selected display reference */
export function convertPrice(rawUsd: number, ctx: PriceBasisContext): number {
  if (ctx.refMode === "paxg") return rawUsd;
  const spotEq = rawUsd + ctx.basisUsd;
  if (ctx.refMode === "xau") return spotEq;
  const fx = ctx.usdThb ?? 34;
  return spotEq * fx * THAI_BAHT_GOLD_FACTOR + ctx.thaiPremiumPerBaht;
}

/** Convert a raw USD delta/distance (e.g. ATR or TP/SL distance) */
export function convertDelta(rawDeltaUsd: number, ctx: PriceBasisContext): number {
  if (ctx.refMode === "thb") {
    const fx = ctx.usdThb ?? 34;
    return rawDeltaUsd * fx * THAI_BAHT_GOLD_FACTOR;
  }
  return rawDeltaUsd;
}

export function formatRefPrice(rawUsd: number, ctx: PriceBasisContext, compact = false): string {
  const val = convertPrice(rawUsd, ctx);
  if (ctx.refMode === "thb") {
    const rounded = Math.round(val / 10) * 10;
    return `฿${rounded.toLocaleString("en-US")}`;
  }
  return `$${val.toLocaleString("en-US", {
    minimumFractionDigits: compact ? 0 : 2,
    maximumFractionDigits: compact ? 1 : 2,
  })}`;
}

export function formatRefDelta(rawDeltaUsd: number, ctx: PriceBasisContext, showPlus = true): string {
  const val = convertDelta(rawDeltaUsd, ctx);
  const sign = val > 0 ? (showPlus ? "+" : "") : val < 0 ? "-" : "";
  const abs = Math.abs(val);
  if (ctx.refMode === "thb") {
    return `${sign}฿${Math.round(abs).toLocaleString("en-US")}`;
  }
  return `${sign}$${abs.toFixed(2)}`;
}

export function getRefLabel(refMode: PriceRefMode): string {
  if (refMode === "xau") return "XAU/USD Spot";
  if (refMode === "paxg") return "PAXG/USDT";
  return "ทองแท่ง 96.5%";
}

export function getMarketSession(nowMs = Date.now()): {
  name: string;
  sub: string;
  isWeekend: boolean;
  isHighLiquidity: boolean;
} {
  const d = new Date(nowMs);
  const day = d.getUTCDay(); // 0 Sun, 6 Sat
  const utcHour = d.getUTCHours();

  // Forex XAU/USD closes Fri 22:00 UTC to Sun 22:00 UTC
  const isWeekend =
    day === 6 || (day === 5 && utcHour >= 22) || (day === 0 && utcHour < 22);
  if (isWeekend) {
    return {
      name: "ตลาด Forex ปิดเสาร์-อาทิตย์",
      sub: "วิเคราะห์ต่อเนื่องจาก PAXG/USDT 24/7",
      isWeekend: true,
      isHighLiquidity: false,
    };
  }
  if (utcHour >= 12 && utcHour < 16) {
    return {
      name: "London–NY Overlap",
      sub: "สภาพคล่องสูงสุด • ผันผวนแรง",
      isWeekend: false,
      isHighLiquidity: true,
    };
  }
  if (utcHour >= 7 && utcHour < 16) {
    return {
      name: "รอบตลาดลอนดอน",
      sub: "สภาพคล่องสูง • 14:00–23:00 น.",
      isWeekend: false,
      isHighLiquidity: true,
    };
  }
  if (utcHour >= 13 && utcHour < 21) {
    return {
      name: "รอบตลาดนิวยอร์ก",
      sub: "สภาพคล่องสูง • ระวังข่าวสหรัฐฯ",
      isWeekend: false,
      isHighLiquidity: true,
    };
  }
  return {
    name: "รอบตลาดเอเชีย",
    sub: "โตเกียว/ซิดนีย์ • แกว่งตัวปานกลาง",
    isWeekend: false,
    isHighLiquidity: false,
  };
}
