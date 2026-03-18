# Signal Logic & Timing Documentation

This document explains how Coinpree calculates signal timing and how assets are displayed in the terminal to ensure high-precision trade entries.

## 1. Signal Timing Logic (`crossoverTimestamp`)

The system distinguishes between **Detection Time** (when the server found the signal) and **Crossover Time** (when the technical event actually happened on the chart). For trade entries, the **Crossover Time** is used.

### Advanced Signals (Precision Entry)
- **Calculation**: When the algorithm analyzes klines (candles) from Binance, Bybit, or Coinbase, it identifies the exact index (`crossoverIdx`) where the EMA 9 crossed EMA 21.
- **Timestamp**: It retrieves the `time` property of that specific kline from the exchange data.
- **Precision**: This matches the bar-time on professional charts (e.g., TradingView), allowing traders to see exactly which minute or hour the signal became valid.

### Market Overview (Snapshot Base)
- **Calculation**: Since this data often uses relative "Bars Ago" indicators, the system back-calculates the time:
  `crossoverTimestamp = CurrentTime - (BarsAgo * TimeframeDuration)`
- **Updates**: This ensures that even if you refresh the page 10 minutes later, the signal shows the static time it originally occurred, rather than "Just now".

---

## 2. How Coins Appear in the Frontend

The terminal uses a multi-layered filtering and sorting system to show the best opportunities.

### Filtering & Timeframes
- **Strict Scoping**: When you click the "1H" tab, the system only shows coins where a crossover occurred on the 1-hour chart data.
- **Quality Filter**:
  - Assets must have at least **$10M in 24h Volume** to be displayed (ensures liquidity).
  - Known stablecoins (USDT, USDC, etc.) are automatically excluded.
  - Assets with a "Confidence Score" below **50** are hidden to reduce noise.

### Sorting Prioritization
1. **Freshness (Primary)**: The list is sorted by `crossoverTimestamp` DESC. The newest signals always appear at the very top.
2. **Confidence (Secondary)**: If two signals occurred at the same time, the one with the higher score (stronger trend/volume) is ranked higher.

### Live Updates
- **Standard Scanner**: Refreshes every 2 minutes.
- **Advanced Scanner**: Refreshes every 60 seconds.
- **Alerts**: If a new signal appears that wasn't in the previous refresh, a browser notification is triggered (if enabled).

---

## 3. Advanced Strategy (SMC)
Signals aren't just based on EMA crosses. To ensure a "Perfect Entry," the system looks for:
1. **HTF Bias**: Trend alignment on a higher timeframe.
2. **Order Block Pullback**: Price must touch a recently formed supply/demand zone.
3. **Liquidity Sweep**: A "stop-run" wick that rejects the zone, indicating institutional activity.
4. **EMA 9/21 Confirmation**: The final trigger for entry.
