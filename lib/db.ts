import Database from 'better-sqlite3';
import path from 'path';

// Singleton for database connection to prevent multiple connections in dev
let db: Database.Database;

const dbPath = path.join(process.cwd(), 'coinpree.db');

// Initialize DB
try {
  if (process.env.NODE_ENV === 'production') {
    db = new Database(dbPath);
  } else {
    // In development mode, use a global variable so that the value
    // is preserved across module reloads caused by HMR (Hot Module Replacement).
    if (!(global as any).db) {
      (global as any).db = new Database(dbPath);
    }
    db = (global as any).db;
  }

  // Create tables if they don't exist
  // Added basic columns for CoinGecko market data
  db.exec(`
    CREATE TABLE IF NOT EXISTS coins (
      id TEXT PRIMARY KEY,
      symbol TEXT,
      name TEXT,
      image TEXT,
      current_price REAL,
      market_cap REAL,
      market_cap_rank INTEGER,
      total_volume REAL,
      price_change_percentage_1h_in_currency REAL,
      price_change_percentage_24h_in_currency REAL,
      price_change_percentage_7d_in_currency REAL,
      circulating_supply REAL,
      total_supply REAL,
      max_supply REAL,
      ath REAL,
      ath_change_percentage REAL,
      ath_date TEXT,
      atl REAL,
      atl_change_percentage REAL,
      atl_date TEXT,
      last_updated TEXT,
      sparkline_in_7d TEXT,
      tradeable_on_binance INTEGER,
      tradeable_on_bybit INTEGER,
      updated_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS price_history (
      coin_id TEXT,
      price REAL,
      timestamp INTEGER,
      PRIMARY KEY (coin_id, timestamp)
    );

    CREATE TABLE IF NOT EXISTS signal_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      coin_id TEXT NOT NULL,
      symbol TEXT NOT NULL,
      name TEXT,
      image TEXT,
      signal_type TEXT NOT NULL,
      signal_name TEXT,
      timeframe TEXT NOT NULL,
      score INTEGER,
      price REAL,
      current_price REAL,
      change_1h REAL,
      change_24h REAL,
      change_7d REAL,
      volume_24h REAL,
      market_cap REAL,
      ema7 REAL,
      ema25 REAL,
      ema99 REAL,
      crossover_strength REAL,
      volatility REAL,
      entry_price REAL,
      stop_loss REAL,
      take_profit REAL,
      formula TEXT,
      candles_ago INTEGER,
      crossover_timestamp INTEGER,
      detected_at INTEGER NOT NULL,
      source TEXT,
      scan_minute INTEGER
    );

    CREATE INDEX IF NOT EXISTS idx_signal_history_detected ON signal_history(detected_at);
    CREATE INDEX IF NOT EXISTS idx_signal_history_symbol ON signal_history(symbol);
    CREATE INDEX IF NOT EXISTS idx_signal_history_type ON signal_history(signal_type);

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT UNIQUE,
      password TEXT,
      image TEXT,
      created_at INTEGER
    );
  `);

  // Safely migrate existing databases.
  // Each step is isolated so a pre-existing column/index never crashes the whole
  // init and forces a silent fallback to :memory: (which has NO tables).
  const migrations: string[] = [
    // Add new columns (idempotent — ignored if already exist)
    `ALTER TABLE signal_history ADD COLUMN source TEXT`,
    `ALTER TABLE signal_history ADD COLUMN scan_minute INTEGER`,
    `CREATE INDEX IF NOT EXISTS idx_signal_history_source ON signal_history(source)`,
    `CREATE INDEX IF NOT EXISTS idx_signal_history_scan_minute ON signal_history(scan_minute)`,
    // Drop old indexes so the new unique one can be created cleanly
    `DROP INDEX IF EXISTS idx_signal_unique_event`,
    `DROP INDEX IF EXISTS idx_signal_unique_coin`,
    // Remove duplicate rows before adding unique constraint —
    // keep only the row with the highest id (most recent) per (coin, type, timeframe)
    `DELETE FROM signal_history WHERE id NOT IN (
       SELECT MAX(id) FROM signal_history GROUP BY coin_id, signal_type, timeframe
     )`,
    // One row per (coin + direction + timeframe)
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_signal_unique_coin ON signal_history(coin_id, signal_type, timeframe)`,
    // Remove legacy Short Reversal data
    `DELETE FROM signal_history WHERE source = 'bear_watch'`,
  ];
  for (const migration of migrations) {
    try { db.exec(migration); } catch (_) { /* already applied — ignore */ }
  }

  console.log('✅ SQLite Database initialized at ' + dbPath);
} catch (error) {
  console.error('❌ Failed to initialize SQLite database:', error);
  // Fallback to in-memory DB if file access fails (unlikely)
  db = new Database(':memory:');
}

export default db;
