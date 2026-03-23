const BINANCE_FAPI_BASE = "https://fapi.binance.com/fapi/v1";

// ── Types ────────────────────────────────────────────────────────────────────

export interface MASignal {
  coinId: string;
  symbol: string;
  name: string;
  image: string;
  signalType: "BUY" | "SELL";
  signalName: string;
  timeframe: string;
  score: number;
  price: number;
  currentPrice: number;
  change1h: number;
  change24h: number;
  change7d: number;
  volume24h: number;
  marketCap: number;
  timestamp: number;
  crossoverTimestamp: number;
  candlesAgo: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  volatility: number;
  formula: string;
  ema7: number;
  ema25: number;
  ema99: number;
  ema7Prev: number;
  ema25Prev: number;
  ema99Prev: number;
  crossoverStrength: number;
  volatilityTooltip?: string;
}

interface BinanceTicker {
  symbol: string;
  lastPrice: string;
  priceChange: string;
  priceChangePercent: string;
  weightedAvgPrice: string;
  prevClosePrice: string;
  highPrice: string;
  lowPrice: string;
  volume: string;
  quoteVolume: string;
  openTime: number;
  closeTime: number;
  firstId: number;
  lastId: number;
  count: number;
}

// [timestamp, open, high, low, close, volume, ...]
type BinanceKline = [number, string, string, string, string, string, number, string, number, string, string, string];

// ── Math utilities ───────────────────────────────────────────────────────────

export function calculateEMAArray(prices: number[], period: number): number[] {
  if (!prices || prices.length < period) return [];
  const k = 2 / (period + 1);
  const emaArray: number[] = [];
  let sum = 0;
  for (let i = 0; i < period; i++) sum += prices[i];
  let ema = sum / period;
  for (let i = 0; i < period - 1; i++) emaArray.push(0);
  emaArray.push(ema);
  for (let i = period; i < prices.length; i++) {
    ema = prices[i] * k + ema * (1 - k);
    emaArray.push(ema);
  }
  return emaArray;
}

export function detectCrossover(
  ema7Array: number[],
  ema99Array: number[],
  maxCandlesBack: number = 5,
): { type: "BUY" | "SELL" | null; candlesAgo: number; index: number; ema7At: number; ema25At: number; ema99At: number; ema7Prev: number; ema25Prev: number; ema99Prev: number } {
  const noResult = { type: null as "BUY" | "SELL" | null, candlesAgo: -1, index: -1, ema7At: 0, ema25At: 0, ema99At: 0, ema7Prev: 0, ema25Prev: 0, ema99Prev: 0 };
  const len = Math.min(ema7Array.length, ema99Array.length);
  if (len < 100) return noResult;

  for (let i = len - 1; i >= Math.max(len - maxCandlesBack - 1, 99); i--) {
    const ema7Curr = ema7Array[i];
    const ema99Curr = ema99Array[i];
    const ema7Prev = ema7Array[i - 1];
    const ema99Prev = ema99Array[i - 1];
    if (!ema7Curr || !ema99Curr || !ema7Prev || !ema99Prev || ema7Curr === 0 || ema99Curr === 0 || ema7Prev === 0 || ema99Prev === 0) continue;
    if (ema7Prev <= ema99Prev && ema7Curr > ema99Curr)
      return { type: "BUY", candlesAgo: len - 1 - i, index: i, ema7At: ema7Curr, ema25At: 0, ema99At: ema99Curr, ema7Prev, ema25Prev: 0, ema99Prev };
    if (ema7Prev >= ema99Prev && ema7Curr < ema99Curr)
      return { type: "SELL", candlesAgo: len - 1 - i, index: i, ema7At: ema7Curr, ema25At: 0, ema99At: ema99Curr, ema7Prev, ema25Prev: 0, ema99Prev };
  }
  return noResult;
}

function calculateATR(highs: number[], lows: number[], closes: number[], period = 14): number {
  if (highs.length < period + 1) return 0;
  const trs: number[] = [];
  for (let i = 1; i < highs.length; i++) {
    const tr = Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1]));
    trs.push(tr);
  }
  if (trs.length < period) return 0;
  let atr = trs.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < trs.length; i++) atr = ((atr * (period - 1)) + trs[i]) / period;
  return atr;
}

export function calculateVolatilityScore(
  dailyData: number[][] | null,
  currentPrice: number,
  volume24h: number,
  change24h: number,
): { score: number; tooltip: string; interpretation: string } {
  if (!dailyData || dailyData.length < 21) return { score: 0, tooltip: "Insufficient Daily Data", interpretation: "No Data" };
  const highs = dailyData.map(d => d[2]);
  const lows = dailyData.map(d => d[3]);
  const closes = dailyData.map(d => d[4]);
  const volumes = dailyData.map(d => d[5]);
  const lastIdx = dailyData.length - 1;
  if (lastIdx < 0) return { score: 0, tooltip: "No data", interpretation: "No Data" };

  const rangePct = closes[lastIdx] ? ((highs[lastIdx] - lows[lastIdx]) / closes[lastIdx]) * 100 : 0;
  let rangeScore = rangePct < 1 ? 0 : rangePct < 2 ? 0.5 : rangePct < 4 ? 1 : rangePct < 7 ? 1.5 : rangePct < 10 ? 2 : 2.5;

  const atr = calculateATR(highs, lows, closes, 14);
  const atrPct = currentPrice ? (atr / currentPrice) * 100 : 0;
  let atrScore = atrPct < 0.5 ? 0 : atrPct < 1 ? 0.5 : atrPct < 2 ? 1 : atrPct < 4 ? 1.5 : atrPct < 6 ? 2 : 2.5;

  const currentVol = volume24h || volumes[lastIdx];
  let volScore = 0;
  if (volumes.length > 21) {
    const prev20Vols = volumes.slice(volumes.length - 21, volumes.length - 1);
    const avgVol = prev20Vols.length > 0 ? prev20Vols.reduce((a, b) => a + b, 0) / prev20Vols.length : 0;
    const volRatio = avgVol > 0 ? currentVol / avgVol : 1;
    volScore = volRatio < 1 ? 0 : volRatio < 1.5 ? 0.5 : volRatio < 2 ? 1 : volRatio < 3 ? 1.5 : volRatio < 5 ? 2 : 2.5;
  }

  const trendPct = Math.abs(change24h);
  let trendScore = trendPct < 1 ? 0 : trendPct < 3 ? 0.5 : trendPct < 6 ? 1 : trendPct < 10 ? 1.5 : trendPct < 15 ? 2 : 2.5;

  const finalScore = Math.min(Math.max(rangeScore + atrScore + volScore + trendScore, 0), 10);
  let interpretation = "Very Low";
  if (finalScore >= 2) interpretation = "Low";
  if (finalScore >= 4) interpretation = "Medium";
  if (finalScore >= 6) interpretation = "High";
  if (finalScore >= 8) interpretation = "Very High";
  if (finalScore >= 10) interpretation = "Extreme";

  return {
    score: finalScore,
    tooltip: `Score: ${finalScore.toFixed(1)}/10 (${interpretation})\nPrice Range: ${rangePct.toFixed(2)}% (+${rangeScore})\nATR Volatility: ${atrPct.toFixed(2)}% (+${atrScore})\nVolume Ratio: ${(currentVol / (volume24h || 1)).toFixed(2)}x (+${volScore})\nTrend Speed: ${trendPct.toFixed(2)}% (+${trendScore})`,
    interpretation,
  };
}

function calculateVolatility(prices: number[]): number {
  if (!prices || prices.length < 2) return 0;
  const returns = [];
  for (let i = 1; i < prices.length; i++) returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
  const mean = returns.reduce((s, r) => s + r, 0) / returns.length;
  const variance = returns.reduce((s, r) => s + Math.pow(r - mean, 2), 0) / returns.length;
  return Math.sqrt(variance) * 100;
}

function calculateRSI(prices: number[], period = 14): number {
  if (prices.length < period + 1) return 0;
  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff >= 0) gains += diff; else losses -= diff;
  }
  let avgGain = gains / period, avgLoss = losses / period;
  for (let i = period + 1; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff >= 0) { avgGain = (avgGain * (period - 1) + diff) / period; avgLoss = (avgLoss * (period - 1)) / period; }
    else { avgGain = (avgGain * (period - 1)) / period; avgLoss = (avgLoss * (period - 1) - diff) / period; }
  }
  if (avgLoss === 0) return 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

// ── Binance API helpers ──────────────────────────────────────────────────────

export async function fetchBinanceKlines(symbol: string, timeframe: string): Promise<number[][] | null> {
  try {
    const intervalMap: Record<string, string> = { "15m": "15m", "1h": "1h", "4h": "4h", "1d": "1d" };
    const interval = intervalMap[timeframe] || "1h";
    const res = await fetch(`${BINANCE_FAPI_BASE}/klines?symbol=${symbol}&interval=${interval}&limit=500`, { cache: "no-store" });
    if (!res.ok) return null;
    const klines = await res.json();
    return klines.map((k: any[]) => [k[0], parseFloat(k[1]), parseFloat(k[2]), parseFloat(k[3]), parseFloat(k[4]), parseFloat(k[5])]);
  } catch { return null; }
}

// ── Symbol → image mapping ───────────────────────────────────────────────────

export const BINANCE_TO_COINGECKO: Record<string, { id: string; image: string }> = {
  BTCUSDT: { id: "bitcoin", image: "https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png" },
  ETHUSDT: { id: "ethereum", image: "https://coin-images.coingecko.com/coins/images/279/large/ethereum.png" },
  BNBUSDT: { id: "binancecoin", image: "https://coin-images.coingecko.com/coins/images/825/large/bnb-icon2_2x.png" },
  SOLUSDT: { id: "solana", image: "https://coin-images.coingecko.com/coins/images/4128/large/solana.png" },
  XRPUSDT: { id: "ripple", image: "https://coin-images.coingecko.com/coins/images/44/large/xrp-symbol-white-128.png" },
  ADAUSDT: { id: "cardano", image: "https://coin-images.coingecko.com/coins/images/975/large/cardano.png" },
  DOGEUSDT: { id: "dogecoin", image: "https://coin-images.coingecko.com/coins/images/5/large/dogecoin.png" },
  MATICUSDT: { id: "matic-network", image: "https://coin-images.coingecko.com/coins/images/4713/large/matic-token-icon.png" },
  DOTUSDT: { id: "polkadot", image: "https://coin-images.coingecko.com/coins/images/12171/large/polkadot.png" },
  AVAXUSDT: { id: "avalanche-2", image: "https://coin-images.coingecko.com/coins/images/12559/large/Avalanche_Circle_RedWhite_Trans.png" },
  SHIBUSDT: { id: "shiba-inu", image: "https://coin-images.coingecko.com/coins/images/11939/large/shiba.png" },
  LINKUSDT: { id: "chainlink", image: "https://coin-images.coingecko.com/coins/images/877/large/chainlink-new-logo.png" },
  UNIUSDT: { id: "uniswap", image: "https://coin-images.coingecko.com/coins/images/12504/large/uni.jpg" },
  ATOMUSDT: { id: "cosmos", image: "https://coin-images.coingecko.com/coins/images/1481/large/cosmos_hub.png" },
  LTCUSDT: { id: "litecoin", image: "https://coin-images.coingecko.com/coins/images/2/large/litecoin.png" },
  ETCUSDT: { id: "ethereum-classic", image: "https://coin-images.coingecko.com/coins/images/453/large/ethereum-classic-logo.png" },
  NEARUSDT: { id: "near", image: "https://coin-images.coingecko.com/coins/images/10365/large/near.jpg" },
  ALGOUSDT: { id: "algorand", image: "https://coin-images.coingecko.com/coins/images/4380/large/download.png" },
  TRXUSDT: { id: "tron", image: "https://coin-images.coingecko.com/coins/images/1094/large/tron-logo.png" },
  FILUSDT: { id: "filecoin", image: "https://coin-images.coingecko.com/coins/images/12817/large/filecoin.png" },
  VETUSDT: { id: "vechain", image: "https://coin-images.coingecko.com/coins/images/1167/large/VeChain-Logo-768x725.png" },
  XLMUSDT: { id: "stellar", image: "https://coin-images.coingecko.com/coins/images/100/large/Stellar_symbol_black_RGB.png" },
  ICPUSDT: { id: "internet-computer", image: "https://coin-images.coingecko.com/coins/images/14495/large/Internet_Computer_logo.png" },
  APTUSDT: { id: "aptos", image: "https://coin-images.coingecko.com/coins/images/26455/large/aptos_round.png" },
  ARBUSDT: { id: "arbitrum", image: "https://coin-images.coingecko.com/coins/images/16547/large/photo_2023-03-29_21.47.00.jpeg" },
  OPUSDT: { id: "optimism", image: "https://coin-images.coingecko.com/coins/images/25244/large/Optimism.png" },
  INJUSDT: { id: "injective-protocol", image: "https://coin-images.coingecko.com/coins/images/12882/large/Secondary_Symbol.png" },
  LDOUSDT: { id: "lido-dao", image: "https://coin-images.coingecko.com/coins/images/13573/large/Lido_DAO.png" },
  PEPEUSDT: { id: "pepe", image: "https://coin-images.coingecko.com/coins/images/29850/large/pepe-token.jpeg" },
  SUIUSDT: { id: "sui", image: "https://coin-images.coingecko.com/coins/images/26375/large/sui_asset.jpeg" },
  AAVEUSDT: { id: "aave", image: "https://coin-images.coingecko.com/coins/images/12645/large/aave-token-round.png" },
  MKRUSDT: { id: "maker", image: "https://coin-images.coingecko.com/coins/images/1364/large/Mark_Maker.png" },
};

// ── Cache ────────────────────────────────────────────────────────────────────

let binanceSignalsCache: { data: MASignal[]; timestamp: number; timeframe: string } | null = null;
const BINANCE_CACHE_DURATION = 30000;

// ── Main scanner ─────────────────────────────────────────────────────────────

export async function getBinanceFuturesSignals(timeframe = "1h"): Promise<MASignal[]> {
  try {
    const now = Date.now();
    if (binanceSignalsCache && binanceSignalsCache.timeframe === timeframe && now - binanceSignalsCache.timestamp < BINANCE_CACHE_DURATION) {
      return binanceSignalsCache.data;
    }

    const intervalMap: Record<string, string> = { "15m": "15m", "30m": "30m", "1h": "1h", "4h": "4h", "1d": "1d" };
    const interval = intervalMap[timeframe] || "1h";

    // Always fetch fresh — never serve stale ticker data that might pass volume filter incorrectly
    const tickerRes = await fetch(`${BINANCE_FAPI_BASE}/ticker/24hr`, { cache: "no-store" });
    if (!tickerRes.ok) throw new Error("Failed to fetch Binance tickers");
    const tickers: BinanceTicker[] = await tickerRes.json();

    // $50M+ quote volume (USDT) USDT-M perpetuals only
    const topPairs = tickers
      .filter(t => t.symbol.endsWith("USDT") && parseFloat(t.quoteVolume) >= 50000000)
      .sort((a, b) => parseFloat(b.quoteVolume) - parseFloat(a.quoteVolume));

    console.log(`🚀 Scanning ${topPairs.length} Binance Futures pairs ($50M+ volume) on ${timeframe}...`);

    const batchSize = 20;
    const results: (MASignal | null)[] = [];

    for (let i = 0; i < topPairs.length; i += batchSize) {
      const batch = topPairs.slice(i, i + batchSize);
      const batchResults = await Promise.all(batch.map(pair => processPair(pair, interval, timeframe)));
      results.push(...batchResults);
      if (i + batchSize < topPairs.length) await new Promise(r => setTimeout(r, 50));
    }

    // Double-check volume — guards against any stale data or edge cases
    const validSignals = results.filter((s): s is MASignal => s !== null && s.score >= 50 && s.volume24h >= 50000000);
    validSignals.sort((a, b) => b.crossoverTimestamp - a.crossoverTimestamp);

    console.log(`✅ ${validSignals.length} signals (${validSignals.filter(s => s.signalType === "BUY").length} BUY, ${validSignals.filter(s => s.signalType === "SELL").length} SELL)`);

    binanceSignalsCache = { data: validSignals, timestamp: Date.now(), timeframe };
    return validSignals;
  } catch (error) {
    console.error("Error fetching Binance Futures signals:", error);
    return [];
  }
}

const msPerBar: Record<string, number> = {
  "15m": 900000, "30m": 1800000, "1h": 3600000, "4h": 14400000, "1d": 86400000,
};

async function processPair(pair: BinanceTicker, interval: string, timeframe: string): Promise<MASignal | null> {
  try {
    const klineRes = await fetch(`${BINANCE_FAPI_BASE}/klines?symbol=${pair.symbol}&interval=${interval}&limit=500`, { cache: "no-store" });
    if (!klineRes.ok) return null;
    const klines: BinanceKline[] = await klineRes.json();

    // Live price from ticker (not from klines)
    const currentPrice = parseFloat(pair.lastPrice) || parseFloat(klines[klines.length - 1][4]);

    // Use ONLY confirmed closed candles for EMA + crossover detection.
    // The last kline from Binance is the still-open current candle — exclude it
    // so we never fire on a mid-candle crossover that hasn't been confirmed yet.
    const closedKlines = klines.slice(0, -1);
    if (closedKlines.length < 200) return null;

    const prices = closedKlines.map(k => parseFloat(k[4]));

    const ema7Array = calculateEMAArray(prices, 7);
    const ema99Array = calculateEMAArray(prices, 99);
    if (ema7Array.length < 100 || ema99Array.length < 100) return null;

    const rsi = calculateRSI(prices, 14);

    // How far back to scan for a crossover (per timeframe ≈ 3 days of closed candles)
    const lookbackMap: Record<string, number> = { "15m": 288, "30m": 144, "1h": 72, "4h": 18, "1d": 3 };
    const lookback = lookbackMap[timeframe] || 72;
    const crossover = detectCrossover(ema7Array, ema99Array, lookback);
    if (!crossover.type) return null;

    const signalType = crossover.type;
    // candlesAgo is relative to the last CLOSED candle (index = closedKlines.length - 1)
    const candlesAgoLabel = crossover.candlesAgo === 0 ? "Fresh" : `${crossover.candlesAgo} bar${crossover.candlesAgo > 1 ? "s" : ""} ago`;
    const signalName = signalType === "BUY"
      ? `Strong Uptrend (${candlesAgoLabel})`
      : `Strong Downtrend (${candlesAgoLabel})`;

    const ema7 = crossover.ema7At;
    const ema99 = crossover.ema99At;
    const crossoverStrength = ema99 > 0
      ? (signalType === "BUY" ? ((ema7 - ema99) / ema99) * 100 : ((ema99 - ema7) / ema99) * 100)
      : 0;

    // Exact confirmed close price of the crossover candle
    const crossoverCandle = closedKlines[crossover.index];
    const entryPrice = crossoverCandle ? parseFloat(crossoverCandle[4]) : currentPrice;

    // Crossover is CONFIRMED at candle close — use the next candle's open time
    // (= close time of crossover candle), falling back to open + bar duration.
    const nextCandle = closedKlines[crossover.index + 1];
    const crossoverTimestamp = nextCandle
      ? nextCandle[0]
      : crossoverCandle
        ? crossoverCandle[0] + (msPerBar[timeframe] || 3600000)
        : Date.now();

    const change24h = parseFloat(pair.priceChangePercent);
    let score = 50;
    let stopLoss = 0, takeProfit = 0;

    if (signalType === "BUY") {
      stopLoss = entryPrice * 0.95;
      takeProfit = entryPrice * 1.1;
      score += 30; // all detected signals include "Uptrend/Downtrend"
      if (rsi > 50 && rsi < 70) score += 10;
      score += crossoverStrength * 5;
      score += change24h;
    } else {
      stopLoss = entryPrice * 1.05;
      takeProfit = entryPrice * 0.9;
      score += 30;
      if (rsi < 50 && rsi > 30) score += 10;
      score += crossoverStrength * 5;
      score -= change24h;
    }
    score = Math.min(Math.max(Math.round(score), 0), 100);

    // 1h change: current price vs close 1 hour ago (on closed klines array)
    // 15m → 4 closed candles ago, 30m → 2 closed candles ago, 1h → 1 closed candle ago
    let change1h = 0;
    const p = prices;
    if (timeframe === "15m" && p.length > 4) change1h = ((currentPrice - p[p.length - 4]) / p[p.length - 4]) * 100;
    else if (timeframe === "30m" && p.length > 2) change1h = ((currentPrice - p[p.length - 2]) / p[p.length - 2]) * 100;
    else if (timeframe === "1h" && p.length > 0) change1h = ((currentPrice - p[p.length - 1]) / p[p.length - 1]) * 100;

    const dailyData = await fetchBinanceKlines(pair.symbol, "1d");
    const volMetric = calculateVolatilityScore(dailyData, currentPrice, parseFloat(pair.quoteVolume), change24h);

    const rawSymbol = pair.symbol.replace("USDT", "");
    const meta = BINANCE_TO_COINGECKO[pair.symbol];
    const finalName = meta?.id ? meta.id.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") : rawSymbol;
    const finalImage = meta?.image || "";

    return {
      coinId: pair.symbol,
      symbol: rawSymbol,
      name: finalName,
      image: finalImage,
      signalType,
      signalName,
      timeframe,
      score,
      price: currentPrice,
      currentPrice,
      change1h,
      change24h,
      change7d: 0,
      volume24h: parseFloat(pair.quoteVolume),
      marketCap: 0,
      timestamp: Date.now(),
      crossoverTimestamp,
      candlesAgo: crossover.candlesAgo,
      entryPrice,
      stopLoss,
      takeProfit,
      volatility: volMetric.score,
      volatilityTooltip: volMetric.tooltip,
      formula: `EMA(7)=${ema7.toFixed(6)} | EMA(99)=${ema99.toFixed(6)} | RSI: ${Math.round(rsi)}`,
      ema7,
      ema25: 0,
      ema99,
      ema7Prev: crossover.ema7Prev,
      ema25Prev: 0,
      ema99Prev: crossover.ema99Prev,
      crossoverStrength,
    };
  } catch { return null; }
}
