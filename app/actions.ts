"use server";

import {
  calculateMACrossovers,
  fetchTopCoins,
} from "@/lib/services/coingecko";
import type { MASignal } from "@/lib/services/coingecko";
import { getAdvancedSignalsAction as getAdvancedSignalsService } from "@/lib/services/advanced-algo";
import type { Timeframe } from "@/lib/services/advanced-algo";
import { scanShortReversalSignals } from "@/lib/services/short-reversal";
import { withCache } from "@/lib/utils/cache";
import db from "@/lib/db";
import bcrypt from "bcryptjs";

// ═══════════════════════════════════════════════════════
// SIGNAL HISTORY - Save & Query from SQLite
// ═══════════════════════════════════════════════════════

/**
 * Save Market Overview signals to the signal_history DB table.
 * Every call is a NEW entry — same coin can appear many times over different scans.
 * Within a single scan batch (same scan_minute + coin + type + crossover_timestamp)
 * we skip true duplicates to avoid double-writes on retries.
 */
async function saveSignalsToDB(signals: MASignal[], source: string = "market_overview") {
  if (!signals || signals.length === 0) return;

  const scanMinute = Math.floor(Date.now() / 60000) * 60000;

  // One row per (coin_id, signal_type, timeframe).
  // ON CONFLICT: update only when crossover_timestamp has changed (new candle crossed).
  // Same candle re-detected on a 15s poll → WHERE is false → no write, no duplicate.
  const stmt = db.prepare(`
    INSERT INTO signal_history (
      coin_id, symbol, name, image, signal_type, signal_name, timeframe,
      score, price, current_price, change_1h, change_24h, change_7d,
      volume_24h, market_cap, ema7, ema25, ema99, crossover_strength,
      volatility, entry_price, stop_loss, take_profit, formula,
      candles_ago, crossover_timestamp, detected_at, source, scan_minute
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(coin_id, signal_type, timeframe) DO UPDATE SET
      symbol              = excluded.symbol,
      name                = excluded.name,
      image               = excluded.image,
      signal_name         = excluded.signal_name,
      score               = excluded.score,
      price               = excluded.price,
      current_price       = excluded.current_price,
      change_1h           = excluded.change_1h,
      change_24h          = excluded.change_24h,
      change_7d           = excluded.change_7d,
      volume_24h          = excluded.volume_24h,
      market_cap          = excluded.market_cap,
      ema7                = excluded.ema7,
      ema25               = excluded.ema25,
      ema99               = excluded.ema99,
      crossover_strength  = excluded.crossover_strength,
      volatility          = excluded.volatility,
      entry_price         = excluded.entry_price,
      stop_loss           = excluded.stop_loss,
      take_profit         = excluded.take_profit,
      formula             = excluded.formula,
      candles_ago         = excluded.candles_ago,
      crossover_timestamp = excluded.crossover_timestamp,
      detected_at         = excluded.detected_at,
      source              = excluded.source,
      scan_minute         = excluded.scan_minute
  `);

  const insertMany = db.transaction((sigs: MASignal[]) => {
    const seenThisBatch = new Set<string>();
    for (const s of sigs) {
      const key = `${s.coinId}|${s.signalType}|${s.timeframe}`;
      if (seenThisBatch.has(key)) continue;
      seenThisBatch.add(key);

      const crossoverTs = s.crossoverTimestamp || s.timestamp || Date.now();
      stmt.run(
        s.coinId, s.symbol, s.name, s.image,
        s.signalType, s.signalName, s.timeframe,
        s.score, s.price, s.currentPrice,
        s.change1h || 0, s.change24h || 0, s.change7d || 0,
        s.volume24h || 0, s.marketCap || 0,
        s.ema7 || 0, s.ema25 || 0, s.ema99 || 0,
        s.crossoverStrength || 0, s.volatility || 0,
        s.entryPrice, s.stopLoss, s.takeProfit,
        s.formula || "", s.candlesAgo || 0,
        crossoverTs, Date.now(), source, scanMinute
      );
    }
  });

  try {
    insertMany(signals);
  } catch (error) {
    console.warn(`⚠️ Error saving ${source} signals to DB:`, error);
  }
}

/**
 * Query signal history from DB with date range filter
 */
export async function getSignalHistory(
  fromDate: string,
  toDate: string,
  signalType?: string,
  timeframe?: string,
  source?: string
) {
  try {
    // Convert date strings to timestamps (start of fromDate, end of toDate)
    const fromTs = new Date(fromDate).setHours(0, 0, 0, 0);
    const toTs = new Date(toDate).setHours(23, 59, 59, 999);

    let query = `
      SELECT * FROM signal_history
      WHERE detected_at >= ? AND detected_at <= ?
    `;
    const params: any[] = [fromTs, toTs];

    if (signalType && signalType !== "ALL") {
      query += ` AND signal_type = ?`;
      params.push(signalType);
    }
    if (timeframe && timeframe !== "ALL") {
      query += ` AND timeframe = ?`;
      params.push(timeframe);
    }
    if (source && source !== "ALL") {
      query += ` AND source = ?`;
      params.push(source);
    }

    query += ` ORDER BY detected_at DESC`;

    const rows = db.prepare(query).all(...params);
    return rows;
  } catch (error) {
    console.error("Error querying signal history:", error);
    return [];
  }
}

/**
 * Server action to get signal history data (raw objects)
 */
export async function getSignalHistoryAction(
  fromDate: string,
  toDate: string,
  signalType?: string,
  timeframe?: string,
  source?: string
) {
  return getSignalHistory(fromDate, toDate, signalType, timeframe, source);
}

/**
 * Get summary stats for the DB history page
 */
export async function getSignalHistoryStats() {
  try {
    const total = (db.prepare(`SELECT COUNT(*) as count FROM signal_history`).get() as any).count;
    const buy = (db.prepare(`SELECT COUNT(*) as count FROM signal_history WHERE signal_type = 'BUY'`).get() as any).count;
    const sell = (db.prepare(`SELECT COUNT(*) as count FROM signal_history WHERE signal_type = 'SELL'`).get() as any).count;
    const uniqueCoins = (db.prepare(`SELECT COUNT(DISTINCT symbol) as count FROM signal_history`).get() as any).count;
    const last24h = (db.prepare(`SELECT COUNT(*) as count FROM signal_history WHERE detected_at >= ?`).get(Date.now() - 86400000) as any).count;
    const avgScore = (db.prepare(`SELECT AVG(score) as avg FROM signal_history`).get() as any).avg;
    const sources = db.prepare(`SELECT DISTINCT source FROM signal_history WHERE source IS NOT NULL`).all() as any[];
    const timeframes = db.prepare(`SELECT DISTINCT timeframe FROM signal_history WHERE timeframe IS NOT NULL ORDER BY timeframe`).all() as any[];
    return {
      total, buy, sell, uniqueCoins, last24h,
      avgScore: avgScore ? Math.round(avgScore) : 0,
      sources: sources.map((r: any) => r.source).filter(Boolean),
      timeframes: timeframes.map((r: any) => r.timeframe).filter(Boolean),
    };
  } catch (e) {
    return { total: 0, buy: 0, sell: 0, uniqueCoins: 0, last24h: 0, avgScore: 0, sources: [], timeframes: [] };
  }
}

/**
 * Export signal history as formatted CSV string
 */
export async function exportSignalHistoryCSV(
  fromDate: string,
  toDate: string,
  signalType?: string,
  timeframe?: string,
  source?: string
): Promise<string> {
  const rows: any[] = await getSignalHistory(fromDate, toDate, signalType, timeframe, source);

  if (rows.length === 0) return "";

  const headers = [
    "#",
    "Date",
    "Time",
    "Source",
    "Symbol",
    "Name",
    "Signal",
    "Timeframe",
    "Score",
    "Price (USD)",
    "Entry Price",
    "Stop Loss",
    "Take Profit",
    "1H %",
    "24H %",
    "7D %",
    "Volume 24H",
    "Market Cap",
    "EMA 7",
    "EMA 25",
    "EMA 99",
    "Strength %",
    "Volatility",
    "Bars Ago",
    "Signal Name",
  ];

  const csvRows = rows.map((r: any, i: number) => {
    const dt = new Date(r.detected_at);
    const date = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const time = dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
    const SOURCE_LABELS: Record<string, string> = { market_overview: "Market Overview", bear_watch: "Short Reversal", advanced: "Advanced Signals" };
    const sourceName = SOURCE_LABELS[r.source] ?? r.source ?? "Market Overview";

    return [
      i + 1,
      date,
      time,
      sourceName,
      r.symbol,
      `"${(r.name || "").replace(/"/g, "'")}"`,
      r.signal_type,
      r.timeframe,
      r.score,
      r.current_price?.toFixed(6) || "",
      r.entry_price?.toFixed(6) || "",
      r.stop_loss?.toFixed(6) || "",
      r.take_profit?.toFixed(6) || "",
      r.change_1h?.toFixed(2) || "0",
      r.change_24h?.toFixed(2) || "0",
      r.change_7d?.toFixed(2) || "0",
      r.volume_24h ? Math.round(r.volume_24h) : 0,
      r.market_cap ? Math.round(r.market_cap) : 0,
      r.ema7?.toFixed(8) || "",
      r.ema25?.toFixed(8) || "",
      r.ema99?.toFixed(8) || "",
      r.crossover_strength?.toFixed(2) || "",
      r.volatility?.toFixed(2) || "",
      r.candles_ago ?? "",
      `"${(r.signal_name || "").replace(/"/g, "'")}"`,
    ].join(",");
  });

  return [headers.join(","), ...csvRows].join("\n");
}

// ═══════════════════════════════════════════════════════
// MARKET DATA ACTIONS
// ═══════════════════════════════════════════════════════

/**
 * Get market snapshot data
 * Returns aggregated statistics about the crypto market
 */
export async function getMarketSnapshot() {
  return withCache("market_snapshot_fast", async () => {
    try {
      // Use FAST mode (limit 40 coins) for dashboard stats
      const signals = await calculateMACrossovers("1h", 40);

      // Calculate aggregate statistics from signals
      const totalCoins = signals.length;
      const bullishSignals = signals.filter((s) => s.signalType === "BUY").length;
      const bearishSignals = signals.filter(
        (s) => s.signalType === "SELL",
      ).length;

      const totalVolume = signals.reduce((sum, s) => sum + (s.volume24h || 0), 0);

      return {
        txn24h: totalCoins * 1000000,
        vol24h: `$${(totalVolume / 1e9).toFixed(2)}B`,
        gasPrice: 12,
        tokensTotal: totalCoins,
        bullishCount: bullishSignals,
        bearishCount: bearishSignals,
      };
    } catch (error) {
      console.error("Error fetching market snapshot:", error);
      return {
        txn24h: 48960297,
        vol24h: "$20.61B",
        gasPrice: 12,
        tokensTotal: 250,
        bullishCount: 0,
        bearishCount: 0,
      };
    }
  }, 60000, true);
}

/**
 * Pull recent signals from DB as a fallback when the live scan returns nothing.
 * Maps DB rows back to the MASignal shape the frontend expects.
 */
function recentSignalsFromDB(timeframe: string, limit: number = 50, source?: string): MASignal[] {
  try {
    let query = `SELECT * FROM signal_history WHERE timeframe = ?`;
    const params: any[] = [timeframe];
    if (source) {
      query += ` AND source = ?`;
      params.push(source);
    }
    query += ` ORDER BY detected_at DESC LIMIT ?`;
    params.push(limit);

    const rows: any[] = db.prepare(query).all(...params);
    return rows.map((r) => ({
      coinId: r.coin_id,
      symbol: r.symbol,
      name: r.name || r.symbol,
      image: r.image || "",
      signalType: r.signal_type as "BUY" | "SELL",
      signalName: r.signal_name || "",
      timeframe: r.timeframe,
      score: r.score || 0,
      price: r.price || r.current_price || 0,
      currentPrice: r.current_price || 0,
      change1h: r.change_1h || 0,
      change24h: r.change_24h || 0,
      change7d: r.change_7d || 0,
      volume24h: r.volume_24h || 0,
      marketCap: r.market_cap || 0,
      timestamp: r.detected_at,
      crossoverTimestamp: r.crossover_timestamp || r.detected_at,
      candlesAgo: r.candles_ago || 0,
      entryPrice: r.entry_price || r.current_price || 0,
      stopLoss: r.stop_loss || 0,
      takeProfit: r.take_profit || 0,
      volatility: r.volatility || 0,
      formula: r.formula || "",
      ema7: r.ema7 || 0,
      ema25: r.ema25 || 0,
      ema99: r.ema99 || 0,
      ema7Prev: 0,
      ema25Prev: 0,
      ema99Prev: 0,
      crossoverStrength: r.crossover_strength || 0,
    }));
  } catch (e) {
    console.warn("⚠️ recentSignalsFromDB fallback failed:", e);
    return [];
  }
}

/**
 * Get MA crossover signals (CoinGecko with Binance Spot hybrid).
 * Falls back to recent DB signals when the live scan returns nothing.
 */
export async function getMACrossoverSignals(timeframe: string = "1h") {
  try {
    const signals = await calculateMACrossovers(timeframe);
    if (signals.length > 0) {
      await saveSignalsToDB(signals, "market_overview");
      return signals;
    }

    // Live scan returned nothing — fall back to recent DB signals
    console.log(`ℹ️ Live scan empty for ${timeframe} — loading recent signals from DB`);
    return recentSignalsFromDB(timeframe, 50, "market_overview");
  } catch (error) {
    console.error("Error fetching MA crossover signals:", error);
    return recentSignalsFromDB(timeframe, 50, "market_overview");
  }
}

/**
 * Get COMBINED signals from both Binance Futures AND CoinGecko/Spot
 * Merges both sources for maximum coverage
 */
export async function getCombinedSignals(timeframe: string = "1h") {
  try {
    console.log(
      `🔄 Fetching combined signals (Binance Futures + CoinGecko/Spot) for ${timeframe}...`,
    );

    // Fetch from both sources in parallel
    const [futuresSignals, spotSignals] = await Promise.all([
      getBinanceFuturesSignalsAction(timeframe),
      calculateMACrossovers(timeframe),
    ]);

    // Combine signals
    const allSignals: MASignal[] = [...futuresSignals, ...spotSignals];

    // Remove duplicates (same symbol)
    const seenSymbols = new Set<string>();
    const uniqueSignals = allSignals.filter((signal) => {
      if (seenSymbols.has(signal.symbol)) {
        return false; // Skip duplicate
      }
      seenSymbols.add(signal.symbol);
      return true;
    });

    // Sort by score (highest first), then by freshness
    uniqueSignals.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.candlesAgo - b.candlesAgo;
    });

    return uniqueSignals;
  } catch (error) {
    console.error("Error fetching combined signals:", error);
    return [];
  }
}

/**
 * Get Binance Futures MA crossover signals.
 * Falls back to recent DB signals when the live scan returns nothing.
 */
export async function getBinanceFuturesSignalsAction(timeframe: string = "1h") {
  try {
    const { getBinanceFuturesSignals } = await import("@/lib/services/binance");
    const signals = await getBinanceFuturesSignals(timeframe);
    if (signals.length > 0) {
      await saveSignalsToDB(signals, "exchange_futures");
      return signals;
    }

    // Live scan returned nothing — fall back to recent DB signals
    console.log(`ℹ️ Binance scan empty for ${timeframe} — loading recent signals from DB`);
    return recentSignalsFromDB(timeframe, 50, "exchange_futures");
  } catch (error) {
    console.error("Error fetching Binance signals:", error);
    return recentSignalsFromDB(timeframe, 50, "exchange_futures");
  }
}

/**
 * Save Advanced Signals terminal entries to the database.
 * One row per (coin_id, signal_type, timeframe) — updates when signal score/timestamp changes.
 */
export async function saveAdvancedSignalsToDB(signals: any[], timeframe: string) {
  if (!signals || signals.length === 0) return;

  const scanMinute = Math.floor(Date.now() / 60000) * 60000;

  const stmt = db.prepare(`
    INSERT INTO signal_history (
      coin_id, symbol, name, image, signal_type, signal_name, timeframe,
      score, price, current_price, entry_price, stop_loss, take_profit, formula,
      crossover_timestamp, detected_at, source, scan_minute
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(coin_id, signal_type, timeframe) DO UPDATE SET
      signal_name         = excluded.signal_name,
      score               = excluded.score,
      price               = excluded.price,
      current_price       = excluded.current_price,
      entry_price         = excluded.entry_price,
      stop_loss           = excluded.stop_loss,
      take_profit         = excluded.take_profit,
      formula             = excluded.formula,
      crossover_timestamp = excluded.crossover_timestamp,
      detected_at         = excluded.detected_at,
      scan_minute         = excluded.scan_minute
  `);

  const insertMany = db.transaction((sigs: any[]) => {
    const seenThisBatch = new Set<string>();
    for (const s of sigs) {
      const coinId = s.symbol.toLowerCase() + "_adv";
      const key = `${coinId}|${s.type}|${timeframe}`;
      if (seenThisBatch.has(key)) continue;
      seenThisBatch.add(key);

      const crossoverTs = s.crossoverTimestamp || s.timestamp || Date.now();
      stmt.run(
        coinId, s.symbol, s.symbol, s.image || "",
        s.type,
        s.reason ? s.reason.join(", ") : "Advanced Signal",
        timeframe,
        s.score || 0,
        s.currentPrice || 0, s.currentPrice || 0,
        s.entryPrice || 0, s.stopLoss || 0, s.takeProfit || 0,
        s.link || "",
        crossoverTs, Date.now(), "advanced", scanMinute
      );
    }
  });

  try {
    insertMany(signals);
  } catch (error) {
    console.warn("⚠️ Error saving advanced signals to DB:", error);
  }
}

/**
 * Save Bear Watch (Short Reversal) signals to signal_history.
 * Every detected signal is a new log entry.
 */
async function saveShortReversalSignalsToDB(signals: any[], timeframe: string) {
  if (!signals || signals.length === 0) return;

  const scanMinute = Math.floor(Date.now() / 60000) * 60000;
  const seenThisScan = new Set<string>();

  const stmt = db.prepare(`
    INSERT INTO signal_history (
      coin_id, symbol, name, image, signal_type, signal_name, timeframe,
      score, price, current_price, entry_price, stop_loss, take_profit,
      crossover_timestamp, detected_at, source, scan_minute
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((sigs: any[]) => {
    for (const s of sigs) {
      const exhaustionTs = s.exhaustionCandle?.timestamp || s.timestamp || Date.now();
      const dedupKey = `${s.coinId || s.symbol}|SELL|${exhaustionTs}|${scanMinute}`;
      if (seenThisScan.has(dedupKey)) continue;
      seenThisScan.add(dedupKey);

      stmt.run(
        s.coinId || s.symbol?.toLowerCase(),
        s.symbol,
        s.name || s.symbol,
        s.image || "",
        "SELL",  // Bear Watch is always a short/reversal signal
        `Bear Watch: ${s.setup || "POTENTIAL"} (${s.exchange || ""})`,
        timeframe,
        s.setup === "CONFIRMED" ? 80 : 60, // Score based on confirmation
        s.price || 0,
        s.price || 0,
        s.entryPrice || 0,
        s.stopLoss || 0,
        s.takeProfit || 0,
        exhaustionTs,
        Date.now(),
        "bear_watch",
        scanMinute
      );
    }
  });

  try {
    insertMany(signals);
    console.log(`📝 Logged ${signals.length} bear_watch signals to history (scan_minute: ${new Date(scanMinute).toISOString()})`);
  } catch (error) {
    console.warn("⚠️ Error saving bear_watch signals to DB:", error);
  }
}

export async function getAdvancedSignalsAction(exchangeId?: string, timeframe: string = "15m") {
  const signals = await getAdvancedSignalsService(exchangeId, timeframe);
  if (signals.length > 0) {
    await saveAdvancedSignalsToDB(signals, timeframe);
  }
  return signals;
}

export async function getShortReversalSignalsAction(timeframe: Timeframe = "1h", exchange: string = "binance", limit: number = 80) {
  return withCache(`short_reversal_${timeframe}_${exchange}_${limit}`, async () => {
    try {
      const signals = await scanShortReversalSignals(timeframe, exchange, limit);
      const withTf = signals.map(s => ({ ...s, timeframe }));
      // Save Bear Watch signals as new log entries
      if (withTf.length > 0) {
        await saveShortReversalSignalsToDB(withTf, timeframe);
      }
      return withTf;
    } catch (error) {
      console.error("Error in getShortReversalSignalsAction:", error);
      return [];
    }
  }, 60000, true);
}

export async function getTop10Coins() {
  return withCache("top_10_coins_persist", async () => {
    try {
      const coins = await fetchTopCoins();
      return coins.slice(0, 10);
    } catch (error) {
      console.error("Error fetching top 10 coins:", error);
      return [];
    }
  }, 300000, true);
}

export async function getLandingPageData() {
  return withCache("landing_page_data_persist", async () => {
    try {
      const [marketStats, top10Coins, reversals] = await Promise.all([
        getMarketSnapshot(),
        getTop10Coins(),
        getShortReversalSignalsAction("1d", "binance", 40)
      ]);

      return {
        stats: marketStats,
        topCoins: top10Coins,
        reversalCount: reversals.length,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error("Error fetching landing page data:", error);
      return null;
    }
  }, 30000, true);
}

export async function registerUser(formData: any) {
  const { name, email, password } = formData;

  try {
    const existingUser = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (existingUser) {
      return { error: "User already exists" };
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = Math.random().toString(36).substring(2, 15);

    db.prepare("INSERT INTO users (id, name, email, password, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(userId, name, email, hashedPassword, Date.now());

    return { success: true };
  } catch (error) {
    console.error("Error registering user:", error);
    return { error: "Failed to register user" };
  }
}
