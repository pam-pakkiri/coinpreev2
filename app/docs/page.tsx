import { Activity, Zap, TrendingDown, Globe, Clock, Database, Download, Shield, Target, AlertTriangle, MonitorPlay, ListFilter, SlidersHorizontal, BarChart } from "lucide-react";

export const metadata = {
    title: "Documentation | Coinpree Algo Terminal",
    description: "Learn how each page, UI feature, and algorithm works in the Coinpree trading signal platform.",
};

export default function DocsPage() {
    return (
        <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8 space-y-10">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-black tracking-tight text-foreground uppercase mb-2">
                    📚 Complete User Manual
                </h1>
                <p className="text-sm text-muted-foreground font-bold tracking-wider uppercase">
                    Every Feature, Algorithm, and Metric Explained
                </p>
            </div>

            {/* Table of Contents */}
            <nav className="p-5 rounded-xl bg-card border border-border">
                <h2 className="text-sm font-black text-foreground uppercase tracking-wider mb-3">Quick Navigation</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {[
                        { label: "User Interface Overview", href: "#ui-overview", icon: "🖥️" },
                        { label: "Table Columns Explained", href: "#columns", icon: "📊" },
                        { label: "Signal Scoring System", href: "#scoring", icon: "🎯" },
                        { label: "Exchange Futures Scanner", href: "#exchange-futures", icon: "📈" },
                        { label: "Market Overview Scanner", href: "#market-overview", icon: "🌐" },
                        { label: "Advanced Signals", href: "#advanced-signals", icon: "⚡" },
                        { label: "Short Reversal", href: "#short-reversal", icon: "📉" },
                        { label: "Data & Timestamps", href: "#data-timings", icon: "⏱️" },
                    ].map((item) => (
                        <a
                            key={item.href}
                            href={item.href}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                            <span>{item.icon}</span>
                            {item.label}
                        </a>
                    ))}
                </div>
            </nav>

            <div className="space-y-10">

                {/* ═══ UI OVERVIEW ═══ */}
                <section id="ui-overview" className="scroll-mt-24">
                    <div className="p-6 rounded-xl bg-card border border-border space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-indigo-500/10 rounded-lg">
                                <MonitorPlay className="w-5 h-5 text-indigo-500" />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-foreground uppercase tracking-tight">User Interface Overview</h2>
                                <p className="text-xs text-muted-foreground font-semibold uppercase">Top Bar Features & Controls</p>
                            </div>
                        </div>

                        <div className="space-y-4 text-sm text-foreground/80 leading-relaxed">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="bg-muted/50 border border-border/50 rounded-lg p-4">
                                    <h3 className="font-bold text-foreground mb-1 flex items-center gap-2"><span className="text-xl">📈</span> KPI Cards (Top Metrics)</h3>
                                    <ul className="space-y-2 text-xs">
                                        <li><strong>BULLISH / BEARISH:</strong> Shows the total count of Buy and Sell signals currently active on the selected timeframe.</li>
                                        <li><strong>AVG SCORE:</strong> The average quality score (0-100) of all currently displayed signals. A higher average means the market overall is producing stronger setups.</li>
                                        <li><strong>TOP GAINER:</strong> Highlights the coin with the highest 24-hour price increase among the active signals.</li>
                                    </ul>
                                </div>

                                <div className="bg-muted/50 border border-border/50 rounded-lg p-4">
                                    <h3 className="font-bold text-foreground mb-1 flex items-center gap-2"><span className="text-xl">⏱️</span> Timeframe Selector</h3>
                                    <p className="text-xs mb-2">Switch between <strong>5M, 15M, 30M, 1H, 4H, 1D</strong>.</p>
                                    <ul className="space-y-1 text-xs list-disc list-inside">
                                        <li>Lower timeframes (5M-15M) produce more signals but with more noise (scalping).</li>
                                        <li>Higher timeframes (4H-1D) produce fewer, highly reliable signals (swing trading).</li>
                                        <li>Changing the timeframe forces a fresh API scan for that specific interval.</li>
                                    </ul>
                                </div>

                                <div className="bg-muted/50 border border-border/50 rounded-lg p-4">
                                    <h3 className="font-bold text-foreground mb-1 flex items-center gap-2"><span className="text-xl">🟢</span> Live Auto-Refresh</h3>
                                    <p className="text-xs">
                                        The green dots indicates the terminal is actively connected. It automatically silently refreshes the data in the background every <strong>60 seconds</strong> to catch new crossovers as they happen.
                                    </p>
                                </div>

                                <div className="bg-muted/50 border border-border/50 rounded-lg p-4">
                                    <h3 className="font-bold text-foreground mb-1 flex items-center gap-2"><span className="text-xl">🔍</span> Search & Filters</h3>
                                    <p className="text-xs">
                                        The Search bar instantly filters the currently visible signals by Coin Name or Symbol (e.g., typing "BTC" or "Bitcoin"). It works client-side and is extremely fast.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ═══ TABLE COLUMNS ═══ */}
                <section id="columns" className="scroll-mt-24">
                    <div className="p-6 rounded-xl bg-card border border-border space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-blue-500/10 rounded-lg">
                                <ListFilter className="w-5 h-5 text-blue-500" />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-foreground uppercase tracking-tight">Table Columns Explained</h2>
                                <p className="text-xs text-muted-foreground font-semibold uppercase">Understanding the Data Feed</p>
                            </div>
                        </div>

                        <div className="space-y-3 text-sm text-foreground/80 leading-relaxed">
                            <p>Every row in the terminal represents a detected trading setup. Here is exactly what each column means:</p>

                            <div className="overflow-x-auto">
                                <table className="w-full text-xs border border-border rounded-lg">
                                    <thead>
                                        <tr className="bg-muted">
                                            <th className="text-left p-3 font-bold uppercase whitespace-nowrap">Column</th>
                                            <th className="text-left p-3 font-bold uppercase">Meaning & Details</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        <tr>
                                            <td className="p-3 font-bold whitespace-nowrap">#</td>
                                            <td className="p-3">The rank of the signal. By default, signals are sorted by newest first (Time detected).</td>
                                        </tr>
                                        <tr>
                                            <td className="p-3 font-bold whitespace-nowrap">COIN</td>
                                            <td className="p-3">The coin logo, Symbol (e.g., BTC), Full Name (Bitcoin), and its global Market Cap Rank (e.g., #1). Hovering over the row reveals quick links to view the chart directly on TradingView, Binance, or CoinGecko.</td>
                                        </tr>
                                        <tr>
                                            <td className="p-3 font-bold whitespace-nowrap">SIGNAL & TIMING</td>
                                            <td className="p-3">
                                                <ul className="list-disc list-inside space-y-1">
                                                    <li><strong>Badge:</strong> BUY (Bullish crossover) or SELL (Bearish crossover).</li>
                                                    <li><strong>Name:</strong> "Strong Uptrend" or "Strong Downtrend".</li>
                                                    <li><strong>Relative Time:</strong> "Just now" (0 bars ago) means the crossover happened on the current live candle. "X bars ago" means it happened on a previously closed candle.</li>
                                                    <li><strong>Absolute Time:</strong> The exact date and time (e.g., Feb 24, 6:30 AM) when the candlestick opened where the crossover occurred. This will perfectly match your TradingView chart.</li>
                                                </ul>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="p-3 font-bold whitespace-nowrap">SCORE</td>
                                            <td className="p-3">A 0-100 rating of the signal's quality. Only signals ≥ 60 are shown. (See Scoring section below).</td>
                                        </tr>
                                        <tr>
                                            <td className="p-3 font-bold whitespace-nowrap">PRICE</td>
                                            <td className="p-3">The precise, real-time live price of the asset at the moment of the last scan.</td>
                                        </tr>
                                        <tr>
                                            <td className="p-3 font-bold whitespace-nowrap">1H / 24H</td>
                                            <td className="p-3">The percentage change in price over the last 1 Hour and 24 Hours. Green = up, Red = down.</td>
                                        </tr>
                                        <tr>
                                            <td className="p-3 font-bold whitespace-nowrap">VOLUME</td>
                                            <td className="p-3">24-hour trading volume formatted in Millions (M) or Billions (B). We filter out low-volume coins (under $100M) automatically to prevent false breakouts.</td>
                                        </tr>
                                        <tr>
                                            <td className="p-3 font-bold whitespace-nowrap">MARKET CAP</td>
                                            <td className="p-3">Total total market capitalization, usually formatted in Billions (B).</td>
                                        </tr>
                                        <tr>
                                            <td className="p-3 font-bold whitespace-nowrap">VOLATILITY</td>
                                            <td className="p-3">A custom 0-10 score measuring how erratic the coin's price action is. High volatility (&gt;7) means wider stop losses are needed. Hover over the number to view the exact ATR (Average True Range) and volatility breakdown.</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ═══ SCORING SYSTEM ═══ */}
                <section id="scoring" className="scroll-mt-24">
                    <div className="p-6 rounded-xl bg-card border border-border space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-emerald-500/10 rounded-lg">
                                <Target className="w-5 h-5 text-emerald-500" />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-foreground uppercase tracking-tight">Signal Scoring System</h2>
                                <p className="text-xs text-muted-foreground font-semibold uppercase">How the 0-100 Rating is Calculated</p>
                            </div>
                        </div>

                        <div className="text-sm text-foreground/80 leading-relaxed space-y-3">
                            <p>
                                The scanner doesn't just display crossovers; it grades them. Every signal starts at <strong>50 points</strong> and gains/loses points based on technical confluences. <strong>Signals below 60 are considered weak and are hidden entirely.</strong>
                            </p>

                            <div className="bg-muted/50 border border-border/50 rounded-lg p-4">
                                <ul className="space-y-2 text-xs">
                                    <li className="flex justify-between border-b border-border/50 pb-1"><span><strong>Base Score</strong></span> <span>50 points</span></li>
                                    <li className="flex justify-between border-b border-border/50 pb-1"><span><strong>Freshness:</strong> Just formed (0 bars ago)</span> <span className="text-green-500">+20 points</span></li>
                                    <li className="flex justify-between border-b border-border/50 pb-1"><span><strong>Freshness:</strong> 1 bar ago</span> <span className="text-green-500">+15 points</span></li>
                                    <li className="flex justify-between border-b border-border/50 pb-1"><span><strong>Trend Alignment:</strong> 24h price trend matches signal</span> <span className="text-green-500">+10 points</span></li>
                                    <li className="flex justify-between border-b border-border/50 pb-1"><span><strong>Trend Divergence:</strong> 24h price trend opposes signal</span> <span className="text-red-500">-5 points</span></li>
                                    <li className="flex justify-between border-b border-border/50 pb-1"><span><strong>Crossover Strength:</strong> Gap distance between EMAs</span> <span className="text-green-500">+3 to +10 points</span></li>
                                    <li className="flex justify-between border-b border-border/50 pb-1"><span><strong>Volume Bonus:</strong> Exceptionally high volume</span> <span className="text-green-500">+5 points</span></li>
                                    <li className="flex justify-between border-b border-border/50 pb-1"><span><strong>Futures Liquidity:</strong> Listed on Major Futures markets</span> <span className="text-green-500">+3 points</span></li>
                                    <li className="flex justify-between"><span><strong>High Volatility Penalty:</strong> Market is too choppy</span> <span className="text-red-500">-3 to -5 points</span></li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ═══ THE SCANNERS ═══ */}
                <section id="exchange-futures" className="scroll-mt-24">
                    <div className="p-6 rounded-xl bg-card border border-border space-y-6">

                        {/* Exchange Futures */}
                        <div className="space-y-4">
                            <div className="flex items-center gap-3 border-b border-border pb-3">
                                <div className="p-2.5 bg-primary/10 rounded-lg">
                                    <Activity className="w-5 h-5 text-primary" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-foreground uppercase tracking-tight">Scanner: Exchange Futures</h2>
                                    <p className="text-xs text-muted-foreground font-semibold uppercase">Data Source: CoinGecko Pro API</p>
                                </div>
                            </div>
                            <div className="text-sm text-foreground/80 leading-relaxed space-y-2">
                                <p><strong>How it works:</strong> This scanner pulls top coins by volume via CoinGecko, fetches their OHLC (Open-High-Low-Close) candle data, filters the list to <strong>ensure the coin has an active USDT Perpetual Futures contract on Binance</strong>, and then runs the core algorithm.</p>
                                <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
                                    <strong className="text-foreground text-xs block mb-1">🎯 Core Algorithm (Triple EMA Crossover):</strong>
                                    <ul className="text-xs list-disc list-inside">
                                        <li><strong>BUY Signal:</strong> <code>EMA(7) &gt; EMA(25) &gt; EMA(99)</code>. All three moving averages align upwards.</li>
                                        <li><strong>SELL Signal:</strong> <code>EMA(7) &lt; EMA(25) &lt; EMA(99)</code>. All three moving averages align downwards.</li>
                                        <li>The scanner only alerts on the <strong>first candlestick</strong> where this alignment becomes true (the crossover trigger), preventing redundant alerts during ongoing trends.</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* Market Overview */}
                        <div id="market-overview" className="space-y-4 pt-4">
                            <div className="flex items-center gap-3 border-b border-border pb-3">
                                <div className="p-2.5 bg-blue-500/10 rounded-lg">
                                    <Globe className="w-5 h-5 text-blue-500" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-foreground uppercase tracking-tight">Scanner: Market Overview</h2>
                                    <p className="text-xs text-muted-foreground font-semibold uppercase">Data Source: Binance Futures API (100% Live, No DB)</p>
                                </div>
                            </div>
                            <div className="text-sm text-foreground/80 leading-relaxed space-y-2">
                                <p><strong>How it works:</strong> This scanner totally bypasses external aggregators and connects directly to the <strong>Binance Futures fAPI</strong>. It evaluates every USDT perpetual contract with over $10M daily volume.</p>
                                <p>It applies the exact same <strong>Triple EMA (7,25,99)</strong> algorithm as Exchange Futures, but utilizes pure Binance Kline/Candlestick data for absolute precision that matches your trading view perfectly.</p>
                            </div>
                        </div>

                        {/* Advanced Signals */}
                        <div id="advanced-signals" className="space-y-4 pt-4">
                            <div className="flex items-center gap-3 border-b border-border pb-3">
                                <div className="p-2.5 bg-yellow-500/10 rounded-lg">
                                    <Zap className="w-5 h-5 text-yellow-500" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-foreground uppercase tracking-tight">Scanner: Advanced Signals</h2>
                                    <p className="text-xs text-muted-foreground font-semibold uppercase">SMC Premium Entry & Institutional Flow</p>
                                </div>
                            </div>
                            <div className="text-sm text-foreground/80 leading-relaxed space-y-3">
                                <p>The Advanced Signals scanner represents our most sophisticated trading logic, designed to mirror the execution strategies used by institutional traders. It combines multiple confluences including <strong>Market Structure Breaks</strong> and <strong>Institutional Order Blocks</strong> for high-probability setups.</p>

                                <div className="bg-muted/50 p-4 rounded-lg space-y-3">
                                    <h3 className="font-bold text-xs uppercase text-foreground border-b border-border/50 pb-1">🧩 SMC Perfect Entry Formula</h3>
                                    <ul className="text-xs list-disc list-inside space-y-2">
                                        <li><strong>HTF Trend Bias:</strong> The 200 EMA serves as the master trend filter (HTF Bias). A setup is ONLY valid if it aligns with the macro trend: Price &gt; 200 EMA for longs, or &lt; 200 EMA for shorts.</li>
                                        <li><strong>Market Structure Break (BOS):</strong> The engine tracks structural shifts. A signal is only generated after a confirmed <strong>Break of Structure</strong>, indicating a transition from consolidation/reversal into a fresh trending leg.</li>
                                        <li><strong>Order Block (OB) Pullback:</strong> After the impulse move (BOS), the scanner waits for the price to retrace and "tap" into a high-volume <strong>Institutional Order Block</strong>. This is where big money sits.</li>
                                        <li><strong>Liquidity Sweep (Turtle Soup):</strong> Within the OB zone, the engine looks for a <em>Liquidity Hunt rejection wick</em>. This proves market participants were trapped and the real move is about to begin.</li>
                                        <li><strong>EMA Alignment Trigger:</strong> Finally, a fast 9/21 EMA crossover confirms the momentum has officially shifted back into the trend direction, triggering the precise entry alert.</li>
                                    </ul>
                                </div>

                                <div className="bg-muted/50 p-4 rounded-lg space-y-3 mt-3">
                                    <h3 className="font-bold text-xs uppercase text-foreground border-b border-border/50 pb-1">🛡️ Premium Trade Management</h3>
                                    <p className="text-xs">All SMC entries include automated risk management parameters calculated dynamically based on current market volatility (ATR).</p>
                                    <ul className="text-xs list-disc list-inside space-y-1 mt-2">
                                        <li><strong>Entry:</strong> The exact closing price where the EMA alignment occurs after the zone tap.</li>
                                        <li><strong>Dynamic Stop Loss:</strong> Placed safely below/above the validated Order Block wick, with a volatility buffer for protection.</li>
                                        <li><strong>Target Management:</strong> Automatically calculated at a strict <strong>2:1 Reward-to-Risk ratio</strong> (or higher).</li>
                                        <li><strong>Filtering:</strong> Any setup with a poor Risk-to-Reward ratio or low-volume impulse is discarded to prevent overtrading.</li>
                                    </ul>
                                </div>
                                <div className="bg-yellow-500/5 border border-yellow-500/20 p-3 rounded-lg mt-3">
                                    <p className="text-xs text-yellow-600 dark:text-yellow-400"><strong>Supported Exchanges:</strong> Binance Futures, Bybit Linear, Bitget, and Coinbase Spot/Intl. Use the dropdown in the UI to scan your preferred exchange data.</p>
                                </div>
                            </div>
                        </div>

                        {/* Short Reversal */}
                        <div id="short-reversal" className="space-y-4 pt-4">
                            <div className="flex items-center gap-3 border-b border-border pb-3">
                                <div className="p-2.5 bg-red-500/10 rounded-lg">
                                    <TrendingDown className="w-5 h-5 text-red-500" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-foreground uppercase tracking-tight">Scanner: Bear/Short Reversal</h2>
                                    <p className="text-xs text-muted-foreground font-semibold uppercase">Liquidity Hunts & "Turtle Soup" Tops</p>
                                </div>
                            </div>
                            <div className="text-sm text-foreground/80 leading-relaxed space-y-3">
                                <p>This specialized scanner looks exclusively for <strong>Exhaustion Tops</strong> over the last 30 hours of price action. It detects the famous <em>"Turtle Soup" (Liquidity Sweep)</em> trading pattern where market makers trap retail breakout traders.</p>

                                <div className="bg-muted/50 p-4 rounded-lg space-y-3">
                                    <h3 className="font-bold text-xs uppercase text-foreground border-b border-border/50 pb-1">🕵️ How The Trap Works</h3>
                                    <ol className="text-xs list-decimal list-inside space-y-2">
                                        <li><strong>The Bait:</strong> The algorithm first identifies a major "Swing High" (a structural ceiling) within the last 10-30 candles.</li>
                                        <li><strong>The Sweep (Liquidity Grab):</strong> It watches the live price aggressively push <em>above</em> that ceiling. Retail traders see this as a "breakout" and buy. Simultaneously, this triggers the stop-losses of early shorters. Market makers absorb all this liquidity.</li>
                                        <li><strong>The Rejection (The Setup):</strong> The candle fails to hold the highs and immediately <strong>closes back down below the original Swing High</strong>. The breakout was fake.</li>
                                        <li><strong>The Confirmation:</strong> The engine checks if the volume on this trap candle was at least 80% of the normal moving average, proving significant exchange of hands.</li>
                                    </ol>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                                    <div className="bg-muted/50 p-4 rounded-lg border-l-4 border-red-500">
                                        <h4 className="font-bold text-xs uppercase text-foreground mb-2">🔴 Bearish Pinbar (Confirmed)</h4>
                                        <p className="text-xs">The trigger candle swept the high liquidity but closed <strong>lower than its open</strong> (red candle). This is a highly confirmed exhaustion showing sellers took complete control by candle close.</p>
                                    </div>
                                    <div className="bg-muted/50 p-4 rounded-lg border-l-4 border-yellow-500">
                                        <h4 className="font-bold text-xs uppercase text-foreground mb-2">🟡 Bullish Rejection (Potential)</h4>
                                        <p className="text-xs">The trigger candle swept the high liquidity and closed below the sweep, but still closed <strong>higher than its open</strong> (green candle). This is a warning sign of an impending top, but requires more caution.</p>
                                    </div>
                                </div>

                                <div className="bg-red-500/5 border border-red-500/20 p-3 rounded-lg mt-3">
                                    <p className="text-xs text-red-600 dark:text-red-400"><strong>How to Trade It:</strong> Enter <em>SHORT</em> when the price breaks the low of the sweep forming candle. Place your Stop Loss exactly above the wick of the sweep. Target a 2:1 Reward to Risk.</p>
                                </div>
                            </div>
                        </div>

                    </div>
                </section>

                {/* ═══ DATA & TIMINGS ═══ */}
                <section id="data-timings" className="scroll-mt-24">
                    <div className="p-6 rounded-xl bg-card border border-border space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-cyan-500/10 rounded-lg">
                                <Clock className="w-5 h-5 text-cyan-500" />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-foreground uppercase tracking-tight">Data Integrity & Timestamps</h2>
                                <p className="text-xs text-muted-foreground font-semibold uppercase">Why times look the way they do</p>
                            </div>
                        </div>

                        <div className="text-sm text-foreground/80 leading-relaxed space-y-3">
                            <p><strong>Are the signals delayed?</strong></p>
                            <p>No. When you are on a live page, it polls the exchanges every 60 seconds. However, technical analysis requires <em>closed candles</em> to confirm crossovers.</p>

                            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                                <h3 className="font-bold text-xs uppercase text-foreground">Understanding the Timestamp</h3>
                                <p className="text-xs">The time displayed in the "SIGNAL & TIMING" column is the <strong>Candle Open Time</strong> where the crossover occurred. This is critical because it means the time shown on Coinpree will precisely match the x-axis time on your TradingView chart.</p>
                                <p className="text-xs">For example: If you are on the 1H timeframe, and an EMA crossover happens during the 10:00 AM to 11:00 AM period, the signal time will display as <strong>10:00 AM</strong> (the open time of that candlestick).</p>
                            </div>

                            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                                <h3 className="font-bold text-xs uppercase text-foreground">Export Data & History</h3>
                                <p className="text-xs">Every time a signal is detected, a permanent record is silently written into the terminal's SQLite Database. Click the <strong>Export</strong> button to download a CSV file of the current session, or query a specific date range from the database for backtesting purposes.</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Disclaimer */}
                <section>
                    <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 text-center">
                        <div className="flex items-center justify-center gap-2 mb-2">
                            <AlertTriangle className="w-4 h-4 text-red-500" />
                            <span className="text-xs font-black text-red-500 uppercase tracking-wider">Risk Warning</span>
                        </div>
                        <p className="text-xs text-foreground/60">
                            Trading cryptocurrencies carries an extremely high level of risk. The Coinpree Algo Terminal provides systemic mathematical calculations based on historical data. These signals do not constitute financial advice. Use robust risk management practices and never risk more capital than you can afford to lose.
                        </p>
                    </div>
                </section>

            </div>
        </div>
    );
}
