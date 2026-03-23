import { Activity, Clock, Database, Shield, Target, AlertTriangle, MonitorPlay, ListFilter, BarChart2, Zap } from "lucide-react";

export const metadata = {
    title: "Documentation | Coinpree v2.0",
    description: "Complete guide to every feature, algorithm, and metric in the Coinpree Algo Terminal v2.0.",
};

export default function DocsPage() {
    return (
        <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8 space-y-10">

            {/* Header */}
            <div className="space-y-2">
                <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full bg-[#0ecb81]/10 border border-[#0ecb81]/30 text-[#0ecb81]">v2.0</span>
                    <span className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest">Coinpree Algo Terminal</span>
                </div>
                <h1 className="text-3xl font-black tracking-tight text-foreground uppercase">User Manual</h1>
                <p className="text-sm text-muted-foreground font-semibold">Every feature, algorithm, and metric — fully explained.</p>
            </div>

            {/* Table of Contents */}
            <nav className="p-5 rounded-xl bg-card border border-border">
                <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-3">Quick Navigation</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                    {[
                        { label: "UI Overview", href: "#ui-overview", icon: "🖥️" },
                        { label: "Table Columns", href: "#columns", icon: "📊" },
                        { label: "Signal Scoring", href: "#scoring", icon: "🎯" },
                        { label: "Binance Futures Scanner", href: "#scanner", icon: "📈" },
                        { label: "EMA Crossover Algorithm", href: "#algorithm", icon: "⚡" },
                        { label: "Data & Timestamps", href: "#data-timings", icon: "⏱️" },
                    ].map((item) => (
                        <a key={item.href} href={item.href}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                            <span>{item.icon}</span>{item.label}
                        </a>
                    ))}
                </div>
            </nav>

            <div className="space-y-8">

                {/* UI OVERVIEW */}
                <section id="ui-overview" className="scroll-mt-24">
                    <div className="p-6 rounded-xl bg-card border border-border space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-indigo-500/10 rounded-lg"><MonitorPlay className="w-5 h-5 text-indigo-500" /></div>
                            <div>
                                <h2 className="text-lg font-black text-foreground uppercase tracking-tight">User Interface Overview</h2>
                                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Controls & KPI Cards</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="bg-muted/40 border border-border/50 rounded-lg p-4 space-y-2">
                                <h3 className="font-black text-foreground uppercase text-[11px] tracking-wider flex items-center gap-1.5">📈 KPI Cards</h3>
                                <ul className="space-y-1.5 text-muted-foreground leading-relaxed">
                                    <li><strong className="text-foreground">BULLISH / BEARISH:</strong> Total BUY and SELL signals active on the selected timeframe.</li>
                                    <li><strong className="text-foreground">AVG SCORE:</strong> Average quality score (0–100) across all visible signals.</li>
                                    <li><strong className="text-foreground">TOP GAINER:</strong> Coin with the highest 24h price gain in the current results.</li>
                                </ul>
                            </div>
                            <div className="bg-muted/40 border border-border/50 rounded-lg p-4 space-y-2">
                                <h3 className="font-black text-foreground uppercase text-[11px] tracking-wider flex items-center gap-1.5">⏱️ Timeframe Selector</h3>
                                <p className="text-muted-foreground">Switch between <strong className="text-foreground">15M · 1H · 4H · 1D</strong>. Each change triggers a fresh Binance scan for that interval.</p>
                                <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                                    <li>15M → more signals, higher noise (scalping)</li>
                                    <li>4H / 1D → fewer, higher-conviction signals (swing)</li>
                                </ul>
                            </div>
                            <div className="bg-muted/40 border border-border/50 rounded-lg p-4 space-y-2">
                                <h3 className="font-black text-foreground uppercase text-[11px] tracking-wider">🟢 Live Auto-Refresh</h3>
                                <p className="text-muted-foreground">The terminal polls Binance every <strong className="text-foreground">15 seconds</strong> silently in the background. New crossovers trigger a flash animation and sound alert.</p>
                            </div>
                            <div className="bg-muted/40 border border-border/50 rounded-lg p-4 space-y-2">
                                <h3 className="font-black text-foreground uppercase text-[11px] tracking-wider">🔍 Search</h3>
                                <p className="text-muted-foreground">Instantly filters by coin symbol or name client-side (e.g. type "BTC" or "Bitcoin"). Zero latency.</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* TABLE COLUMNS */}
                <section id="columns" className="scroll-mt-24">
                    <div className="p-6 rounded-xl bg-card border border-border space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-blue-500/10 rounded-lg"><ListFilter className="w-5 h-5 text-blue-500" /></div>
                            <div>
                                <h2 className="text-lg font-black text-foreground uppercase tracking-tight">Table Columns Explained</h2>
                                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">What every column means</p>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs border border-border rounded-lg">
                                <thead>
                                    <tr className="bg-muted">
                                        <th className="text-left p-3 font-black uppercase tracking-wider whitespace-nowrap text-[10px]">Column</th>
                                        <th className="text-left p-3 font-black uppercase tracking-wider text-[10px]">Meaning</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    <tr>
                                        <td className="p-3 font-bold whitespace-nowrap text-foreground">#</td>
                                        <td className="p-3 text-muted-foreground">Rank sorted by newest crossover timestamp first.</td>
                                    </tr>
                                    <tr>
                                        <td className="p-3 font-bold whitespace-nowrap text-foreground">COIN</td>
                                        <td className="p-3 text-muted-foreground">Logo, symbol, and full name of the asset trading on Binance Futures.</td>
                                    </tr>
                                    <tr>
                                        <td className="p-3 font-bold whitespace-nowrap text-foreground">SIGNAL & TIMING</td>
                                        <td className="p-3 text-muted-foreground">
                                            <ul className="space-y-1 list-disc list-inside">
                                                <li><strong className="text-foreground">BUY</strong> — EMA(7) crossed above EMA(99) on a closed candle.</li>
                                                <li><strong className="text-foreground">SELL</strong> — EMA(7) crossed below EMA(99) on a closed candle.</li>
                                                <li>Timestamp = exact <strong className="text-foreground">candle close time</strong> when the crossover was confirmed.</li>
                                            </ul>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="p-3 font-bold whitespace-nowrap text-foreground">SCORE</td>
                                        <td className="p-3 text-muted-foreground">0–100 quality rating. Only signals ≥ 50 are shown. Higher = stronger confluence.</td>
                                    </tr>
                                    <tr>
                                        <td className="p-3 font-bold whitespace-nowrap text-foreground">CROSSOVER PRICE</td>
                                        <td className="p-3 text-muted-foreground">The <strong className="text-foreground">exact closing price</strong> of the candle where EMA(7) × EMA(99) crossed. This is locked — it never changes after detection.</td>
                                    </tr>
                                    <tr>
                                        <td className="p-3 font-bold whitespace-nowrap text-foreground">1H / 24H</td>
                                        <td className="p-3 text-muted-foreground">Live price change over the last 1 hour and 24 hours from Binance ticker.</td>
                                    </tr>
                                    <tr>
                                        <td className="p-3 font-bold whitespace-nowrap text-foreground">VOLUME</td>
                                        <td className="p-3 text-muted-foreground">24h USDT trading volume. Only coins with <strong className="text-foreground">$50M+ volume</strong> are scanned — low-volume pairs are filtered before any analysis begins.</td>
                                    </tr>
                                    <tr>
                                        <td className="p-3 font-bold whitespace-nowrap text-foreground">MARKET CAP</td>
                                        <td className="p-3 text-muted-foreground">Total market cap in USD billions (from Binance Futures data).</td>
                                    </tr>
                                    <tr>
                                        <td className="p-3 font-bold whitespace-nowrap text-foreground">VOLATILITY</td>
                                        <td className="p-3 text-muted-foreground">Custom 0–10 score using ATR(14), daily price range %, and volume ratio. Higher = wider stop loss needed. Hover to see the full breakdown.</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                {/* SCORING */}
                <section id="scoring" className="scroll-mt-24">
                    <div className="p-6 rounded-xl bg-card border border-border space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-emerald-500/10 rounded-lg"><Target className="w-5 h-5 text-emerald-500" /></div>
                            <div>
                                <h2 className="text-lg font-black text-foreground uppercase tracking-tight">Signal Scoring System</h2>
                                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">How the 0–100 rating is calculated</p>
                            </div>
                        </div>
                        <p className="text-sm text-muted-foreground">Every signal starts at <strong className="text-foreground">50 points</strong>. Confluences are added or subtracted. Signals below 50 are hidden.</p>
                        <div className="bg-muted/40 border border-border/50 rounded-lg overflow-hidden">
                            <table className="w-full text-xs">
                                <tbody className="divide-y divide-border/50">
                                    {[
                                        { label: "Base Score", val: "50 pts", color: "" },
                                        { label: "Trend Detected (all signals get this)", val: "+30 pts", color: "text-[#0ecb81]" },
                                        { label: "RSI Confirmation (50–70 for BUY / 30–50 for SELL)", val: "+10 pts", color: "text-[#0ecb81]" },
                                        { label: "EMA Crossover Strength (gap between EMA7 & EMA99)", val: "+variable", color: "text-[#0ecb81]" },
                                        { label: "24H Price Aligned with Signal Direction", val: "+change%", color: "text-[#0ecb81]" },
                                        { label: "24H Price Opposing Signal Direction", val: "−change%", color: "text-[#f6465d]" },
                                    ].map((row, i) => (
                                        <tr key={i}>
                                            <td className="p-3 text-muted-foreground">{row.label}</td>
                                            <td className={`p-3 font-bold text-right whitespace-nowrap ${row.color || "text-foreground"}`}>{row.val}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[10px] font-black uppercase tracking-wider">
                            {[
                                { range: "50–65", label: "Weak", color: "text-yellow-500 border-yellow-500/30 bg-yellow-500/5" },
                                { range: "66–79", label: "Good", color: "text-blue-400 border-blue-400/30 bg-blue-400/5" },
                                { range: "80–89", label: "Strong", color: "text-[#0ecb81] border-[#0ecb81]/30 bg-[#0ecb81]/5" },
                                { range: "90–100", label: "Very Strong", color: "text-purple-400 border-purple-400/30 bg-purple-400/5" },
                            ].map((s) => (
                                <div key={s.range} className={`p-2.5 rounded-lg border ${s.color}`}>
                                    <div className="text-sm font-black mb-0.5">{s.range}</div>
                                    <div>{s.label}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* SCANNER */}
                <section id="scanner" className="scroll-mt-24">
                    <div className="p-6 rounded-xl bg-card border border-border space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-primary/10 rounded-lg"><BarChart2 className="w-5 h-5 text-primary" /></div>
                            <div>
                                <h2 className="text-lg font-black text-foreground uppercase tracking-tight">Binance Futures Scanner</h2>
                                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Data Source: Binance USDT-M Futures API (100% Live)</p>
                            </div>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-3">
                            <p>The scanner connects <strong className="text-foreground">directly to Binance Futures fAPI</strong> — no third-party aggregator, no CoinGecko, no delays. Every data point comes straight from Binance.</p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                <div className="bg-muted/40 border border-border/50 rounded-lg p-3 space-y-1">
                                    <div className="font-black text-foreground uppercase text-[10px] tracking-wider">Step 1 — Filter</div>
                                    <p>Fetches all USDT-M perpetual tickers. Keeps only pairs with <strong className="text-foreground">$50M+ 24h quote volume</strong>. Sorts by volume descending.</p>
                                </div>
                                <div className="bg-muted/40 border border-border/50 rounded-lg p-3 space-y-1">
                                    <div className="font-black text-foreground uppercase text-[10px] tracking-wider">Step 2 — Fetch Klines</div>
                                    <p>For each pair, fetches <strong className="text-foreground">500 closed candles</strong> on the selected timeframe (15m / 1h / 4h / 1d) directly from Binance Futures.</p>
                                </div>
                                <div className="bg-muted/40 border border-border/50 rounded-lg p-3 space-y-1">
                                    <div className="font-black text-foreground uppercase text-[10px] tracking-wider">Step 3 — Detect</div>
                                    <p>Runs EMA(7) × EMA(99) crossover detection on closed candles only. Records exact close price and close timestamp.</p>
                                </div>
                            </div>
                            <div className="bg-[#0ecb81]/5 border border-[#0ecb81]/20 rounded-lg p-3 text-xs">
                                <strong className="text-[#0ecb81] block mb-1">Why Binance Futures only?</strong>
                                Futures data has tighter spreads, higher liquidity, and perpetual contracts that are always open. The $50M+ volume filter ensures every signal is from an asset actively traded by institutional participants.
                            </div>
                        </div>
                    </div>
                </section>

                {/* ALGORITHM */}
                <section id="algorithm" className="scroll-mt-24">
                    <div className="p-6 rounded-xl bg-card border border-border space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-yellow-500/10 rounded-lg"><Zap className="w-5 h-5 text-yellow-400" /></div>
                            <div>
                                <h2 className="text-lg font-black text-foreground uppercase tracking-tight">EMA Crossover Algorithm</h2>
                                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">EMA(7) × EMA(99) — Core Detection Logic</p>
                            </div>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="bg-[#0ecb81]/5 border border-[#0ecb81]/20 rounded-lg p-4 space-y-2">
                                    <div className="font-black text-[#0ecb81] uppercase text-[11px] tracking-wider">🟢 BUY Signal</div>
                                    <code className="text-xs bg-black/20 px-2 py-1 rounded block font-mono">EMA(7) crosses ABOVE EMA(99)</code>
                                    <p className="text-xs">The fast 7-period EMA moves above the slow 99-period EMA on a <strong className="text-foreground">closed candle</strong>. The prior candle must have had EMA(7) below EMA(99) — confirming this is a fresh crossover, not an ongoing trend.</p>
                                </div>
                                <div className="bg-[#f6465d]/5 border border-[#f6465d]/20 rounded-lg p-4 space-y-2">
                                    <div className="font-black text-[#f6465d] uppercase text-[11px] tracking-wider">🔴 SELL Signal</div>
                                    <code className="text-xs bg-black/20 px-2 py-1 rounded block font-mono">EMA(7) crosses BELOW EMA(99)</code>
                                    <p className="text-xs">The fast 7-period EMA drops below the slow 99-period EMA on a <strong className="text-foreground">closed candle</strong>. Prior candle must have had EMA(7) above EMA(99) — confirming a fresh bearish crossover.</p>
                                </div>
                            </div>
                            <div className="bg-muted/40 border border-border/50 rounded-lg p-4 space-y-2 text-xs">
                                <h3 className="font-black text-foreground uppercase text-[10px] tracking-wider">Key Implementation Details</h3>
                                <ul className="space-y-1.5 list-disc list-inside text-muted-foreground">
                                    <li>EMA calculated using standard formula: <code className="font-mono bg-black/20 px-1 rounded">k = 2 / (period + 1)</code>, seed = SMA of first N candles</li>
                                    <li>Only <strong className="text-foreground">confirmed closed candles</strong> are used — the live unclosed candle is always excluded</li>
                                    <li>Lookback window: <strong className="text-foreground">~3 days</strong> of closed candles per timeframe (288 bars on 15m, 72 on 1h, 18 on 4h, 3 on 1d)</li>
                                    <li>Minimum 200 candles required before any signal can fire</li>
                                    <li><strong className="text-foreground">Crossover Price</strong> = exact close price of the crossover candle (locked, never updated)</li>
                                    <li><strong className="text-foreground">Crossover Timestamp</strong> = close time of the crossover candle (= open time of the next candle)</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                {/* DATA & TIMINGS */}
                <section id="data-timings" className="scroll-mt-24">
                    <div className="p-6 rounded-xl bg-card border border-border space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-cyan-500/10 rounded-lg"><Clock className="w-5 h-5 text-cyan-500" /></div>
                            <div>
                                <h2 className="text-lg font-black text-foreground uppercase tracking-tight">Data Integrity & Timestamps</h2>
                                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Accuracy guarantees</p>
                            </div>
                        </div>
                        <div className="space-y-3 text-sm text-muted-foreground">
                            <div className="bg-muted/40 border border-border/50 rounded-lg p-4 space-y-2 text-xs">
                                <h3 className="font-black text-foreground uppercase text-[10px] tracking-wider">Timestamp = Candle Close Time</h3>
                                <p>The time shown in the <strong className="text-foreground">Signal & Timing</strong> column is the <strong className="text-foreground">exact close time</strong> of the crossover candle — i.e. when the signal was confirmed. On a 1H chart, if the 10:00 AM candle closes at 11:00 AM with a crossover, the timestamp shows <strong className="text-foreground">11:00 AM</strong>.</p>
                                <p className="text-muted-foreground/60">This matches the candle close marker on your TradingView chart.</p>
                            </div>
                            <div className="bg-muted/40 border border-border/50 rounded-lg p-4 space-y-2 text-xs">
                                <h3 className="font-black text-foreground uppercase text-[10px] tracking-wider">No False Mid-Candle Signals</h3>
                                <p>The scanner always excludes the current live (unclosed) candle. A crossover that forms mid-candle and reverts before close will <strong className="text-foreground">never fire a signal</strong>. Only confirmed candle closes trigger detection.</p>
                            </div>
                            <div className="bg-muted/40 border border-border/50 rounded-lg p-4 space-y-2 text-xs">
                                <h3 className="font-black text-foreground uppercase text-[10px] tracking-wider">History & Export</h3>
                                <p>Every confirmed signal is saved to the terminal's SQLite database. Visit <strong className="text-foreground">History</strong> to query by date range, timeframe, or signal type. Use <strong className="text-foreground">Export</strong> to download a CSV for backtesting.</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Risk Warning */}
                <section>
                    <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 text-center space-y-2">
                        <div className="flex items-center justify-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-red-500" />
                            <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">Risk Warning</span>
                        </div>
                        <p className="text-xs text-foreground/50">
                            Trading cryptocurrencies carries extremely high risk. Coinpree Algo Terminal provides mathematical signal detection based on historical candle data. These signals do not constitute financial advice. Always use proper risk management and never risk more than you can afford to lose.
                        </p>
                    </div>
                </section>

            </div>
        </div>
    );
}
