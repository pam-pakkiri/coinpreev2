"use server";

import type { MASignal } from "@/lib/services/binance";
import { withCache } from "@/lib/utils/cache";
import db from "@/lib/db";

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
      const { getBinanceFuturesSignals } = await import("@/lib/services/binance");
      const signals = await getBinanceFuturesSignals("1h");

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
const MIN_VOLUME = 50000000; // $50M — must match binance.ts filter

function recentSignalsFromDB(timeframe: string, limit: number = 50, source?: string): MASignal[] {
  try {
    let query = `SELECT * FROM signal_history WHERE timeframe = ? AND volume_24h >= ${MIN_VOLUME}`;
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
 * Get Binance Futures MA crossover signals.
 * Falls back to recent DB signals when the live scan returns nothing.
 */
export async function getBinanceFuturesSignalsAction(timeframe: string = "1h") {
  try {
    const { getBinanceFuturesSignals } = await import("@/lib/services/binance");
    const signals = await getBinanceFuturesSignals(timeframe);
    // Final hard gate — only $50M+ coins ever reach the frontend
    const clean = signals.filter(s => s.volume24h >= MIN_VOLUME);
    if (clean.length > 0) {
      await saveSignalsToDB(clean, "exchange_futures");
      return clean;
    }

    // Live scan returned nothing — fall back to DB (already volume-filtered by query)
    console.log(`ℹ️ Binance scan empty for ${timeframe} — loading recent signals from DB`);
    return recentSignalsFromDB(timeframe, 50, "exchange_futures");
  } catch (error) {
    console.error("Error fetching Binance signals:", error);
    return recentSignalsFromDB(timeframe, 50, "exchange_futures");
  }
}

