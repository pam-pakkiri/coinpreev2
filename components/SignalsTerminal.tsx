"use client";

import * as React from "react";
import Link from "next/link";
import { useState, useEffect, useRef, memo, useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Search,
  ArrowUpRight,
  Trophy,
  AlertTriangle,
  Calculator,
  RefreshCw,
  HelpCircle,
  Bell,
  BellOff,
  Download,
  Lock,
} from "lucide-react";
import { useAlertSystem } from "@/lib/hooks/useAlertSystem";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { Skeleton } from "@/components/ui/skeleton";
import { getBinanceFuturesSignalsAction, getSignalHistoryAction } from "@/app/actions";

// --- DATA TYPE ---
export interface SignalData {
  coinId: string;
  symbol: string;
  signalType: "BUY" | "SELL" | "NEUTRAL";
  signalName: string;
  timeframe?: string;
  score: number;
  price: number;
  currentPrice: number;
  change1h: number;
  change24h: number;
  change7d: number;
  volume24h?: number;
  marketCap?: number;
  timestamp: number;
  crossoverTimestamp?: number;
  candlesAgo?: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  volatility: number;
  volatilityTooltip?: string;
  formula: string;
  ema7?: number;
  ema25?: number;
  ema99?: number;
  ema7Prev?: number;
  ema25Prev?: number;
  ema99Prev?: number;
  crossoverStrength?: number;
  fullData?: {
    name: string;
    image: string;
  };
  name?: string;
  image?: string;
  // Tracking Metadata
  firstSeen?: number;
  lastUpdate?: number;
}

const FormatPercent = ({ val }: { val: number }) => {
  const v = val || 0;
  const isUp = v >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center font-bold text-[13px] tabular-nums",
        isUp ? "text-[#0ecb81]" : "text-[#f6465d]",
      )}
    >
      {isUp ? "▲" : "▼"} {Math.abs(v).toFixed(2)}%
    </span>
  );
};

const HeaderTooltip = ({ title, content, align = "left" }: { title: string, content: string, align?: "left" | "right" | "center" }) => (
  <div className={cn("flex items-center gap-1.5", align === "right" && "justify-end", align === "center" && "justify-center")}>
    <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{title}</span>
    <TooltipProvider delayDuration={0}>
      <Tooltip>
        <TooltipTrigger asChild>
          <HelpCircle size={12} className="text-muted-foreground/50 hover:text-primary cursor-help" />
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-[200px] text-xs font-medium z-50 p-3 bg-popover text-popover-foreground shadow-xl border-border">
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  </div>
);

// Shared clock — one interval for all rows instead of one per row
function useSharedClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);
  return now;
}

// --- ROW COMPONENT ---
const SignalRow = memo(
  ({
    coin,
    index,
    isNew = false,
    firstSeen,
  }: {
    coin: SignalData;
    index: number;
    isNew?: boolean;
    firstSeen?: number;
  }) => {
    const isBuy = coin.signalType === "BUY";
    const isSell = coin.signalType === "SELL";
    const displayPrice = coin.entryPrice || coin.currentPrice || coin.price || 0;

    const currentTime = useSharedClock();

    // Smart time display
    const crossoverTimestamp = coin.crossoverTimestamp || coin.timestamp || 0;
    const timeSinceCrossover = currentTime - crossoverTimestamp;
    const isFresh = timeSinceCrossover < 5 * 60 * 1000; // 5 minutes

    // Format relative time (e.g., "2m ago", "3h ago", "1d ago")
    const relativeTime = (() => {
      const mins = Math.floor(timeSinceCrossover / 60000);
      if (mins < 1) return "Just now";
      if (mins < 60) return `${mins}m ago`;
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return `${hrs}h ago`;
      const days = Math.floor(hrs / 24);
      return `${days}d ago`;
    })();

    // Format: "Mar 19, 09:29 AM"
    const crossoverDateTime = new Date(crossoverTimestamp).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    const coinName = coin.name || coin.fullData?.name || coin.symbol;
    const coinImage = coin.image || coin.fullData?.image || "";

    return (
      <TableRow
        className={cn(
          "gecko-table-row group",
          isNew && "animate-pulse bg-primary/5"
        )}
      >
        <TableCell className="w-10 text-center text-muted-foreground text-[11px] font-bold">
          {index + 1}
        </TableCell>
        <TableCell className="min-w-[280px] py-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-muted flex-shrink-0 flex items-center justify-center overflow-hidden border border-border group-hover:border-primary/50 transition-colors">
              {coinImage ? (
                <img
                  src={coinImage}
                  alt={coin.symbol}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[10px] font-bold text-muted-foreground">
                  {coin.symbol.slice(0, 2)}
                </span>
              )}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[14px] text-foreground group-hover:text-primary transition-colors">
                  {coin.symbol}
                </span>
                <Badge
                  variant="outline"
                  className="text-[9px] px-1 py-0 h-4 font-bold border-border/50"
                >
                  #{index + 1}
                </Badge>
              </div>
              <span className="text-[11px] text-muted-foreground font-medium">
                {coinName}
              </span>
            </div>
          </div>
        </TableCell>

        <TableCell>
          <div className="flex flex-col gap-1.5 items-start text-left">
            <Badge
              className={cn(
                "font-bold text-[10px] px-2 py-0.5 uppercase tracking-wide w-fit border-0 shadow-sm",
                isBuy
                  ? "bg-[#0ecb81]/15 text-[#0ecb81]"
                  : isSell
                    ? "bg-[#f6465d]/15 text-[#f6465d]"
                    : "bg-muted text-muted-foreground border-border",
              )}
            >
              {isBuy ? "BUY" : isSell ? "SELL" : "NEUTRAL"}
            </Badge>

            <span className="text-[11px] text-muted-foreground font-medium">
              {crossoverDateTime}
            </span>
          </div>
        </TableCell>

        <TableCell>
          <div className="flex items-center gap-1.5">
            <div
              className={cn(
                "w-12 h-12 rounded-lg flex items-center justify-center font-bold text-lg border-2",
                coin.score >= 70
                  ? "bg-[#0ecb81]/5 text-[#0ecb81] border-[#0ecb81]/20"
                  : coin.score >= 50
                    ? "bg-orange-500/5 text-orange-500 border-orange-500/20"
                    : "bg-[#f6465d]/5 text-[#f6465d] border-[#f6465d]/20",
              )}
            >
              {coin.score}
            </div>
            <div className="flex flex-col text-[10px]">
              <span className="text-muted-foreground font-medium">SIGNAL</span>
              <span className="text-muted-foreground font-medium">SCORE</span>
            </div>
          </div>
        </TableCell>

        <TableCell className="text-right">
          <div className="flex flex-col items-end gap-0.5">
            <span className="text-[14px] font-bold text-foreground tabular-nums" suppressHydrationWarning>
              ${coin.entryPrice
                ? (coin.entryPrice < 1 ? coin.entryPrice.toFixed(6) : coin.entryPrice.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","))
                : (displayPrice < 1 ? displayPrice.toFixed(6) : displayPrice.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","))
              }
            </span>
            <div className="flex items-center gap-0.5 text-muted-foreground/50">
              <Lock size={9} />
              <span className="text-[9px] font-black uppercase tracking-widest">Locked</span>
            </div>
          </div>
        </TableCell>

        <TableCell className="text-right">
          <FormatPercent val={coin.change1h} />
        </TableCell>

        <TableCell className="text-right">
          <FormatPercent val={coin.change24h} />
        </TableCell>

        <TableCell className="text-right">
          <span className="text-[13px] font-bold text-foreground tabular-nums">
            ${coin.volume24h ? (coin.volume24h / 1e6).toFixed(2) : "0.00"}M
          </span>
        </TableCell>

        <TableCell className="text-right">
          <span className="text-[13px] font-bold text-foreground tabular-nums">
            ${coin.marketCap ? (coin.marketCap / 1e9).toFixed(2) : "0.00"}B
          </span>
        </TableCell>

        <TableCell className="text-right">
          <TooltipProvider delayDuration={0}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={cn(
                    "inline-flex items-center justify-center w-10 h-8 rounded-md font-bold text-sm cursor-help select-none transition-colors border",
                    coin.volatility >= 8
                      ? "bg-red-500/10 text-red-500 border-red-500/20"
                      : coin.volatility >= 6
                        ? "bg-orange-500/10 text-orange-500 border-orange-500/20"
                        : coin.volatility >= 4
                          ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
                          : "bg-green-500/10 text-green-500 border-green-500/20",
                  )}
                >
                  {coin.volatility.toFixed(1)}
                </div>
              </TooltipTrigger>
              <TooltipContent className="bg-popover text-popover-foreground border-border p-3 shadow-xl max-w-[250px] z-50">
                <div className="text-xs font-mono whitespace-pre-wrap leading-relaxed text-left">
                  {coin.volatilityTooltip || "No volatility data"}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </TableCell>
      </TableRow >
    );
  },
);

SignalRow.displayName = "SignalRow";

const BentoHeader = ({ signals, loading }: { signals: SignalData[]; loading: boolean }) => {
  const buySignals = signals.filter((s) => s.signalType === "BUY").length;
  const sellSignals = signals.filter((s) => s.signalType === "SELL").length;
  const avgScore =
    signals.length > 0
      ? Math.round(
        signals.reduce((sum, s) => sum + s.score, 0) / signals.length,
      )
      : 0;
  const topGainer =
    signals.length > 0
      ? signals.reduce(
        (max, s) => (s.change24h > max.change24h ? s : max),
        signals[0],
      )
      : null;

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { color: "border-l-[#0ecb81]" },
          { color: "border-l-[#f6465d]" },
          { color: "border-l-primary" },
          { color: "border-l-orange-500" },
        ].map((c, i) => (
          <div key={i} className={`gecko-card p-4 border-l-4 ${c.color}`}>
            <div className="flex items-center justify-between mb-3">
              <Skeleton className="h-5 w-5 rounded-md" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-9 w-16 rounded-md mb-2" />
            <Skeleton className="h-3 w-32 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="gecko-card p-4 border-l-4 border-l-[#0ecb81] bg-[#0ecb81]/5">
        <div className="flex items-center justify-between mb-2">
          <TrendingUp className="text-[#0ecb81]" size={20} />
          <Badge className="bg-[#0ecb81]/20 text-[#0ecb81] text-[10px] font-bold">
            BULLISH
          </Badge>
        </div>
        <div className="space-y-1">
          <p className="text-3xl font-black text-[#0ecb81]">{buySignals}</p>
          <p className="text-[11px] font-bold text-muted-foreground uppercase">
            Buy Signals Detected
          </p>
        </div>
      </div>

      <div className="gecko-card p-4 border-l-4 border-l-[#f6465d] bg-[#f6465d]/5">
        <div className="flex items-center justify-between mb-2">
          <TrendingDown className="text-[#f6465d]" size={20} />
          <Badge className="bg-[#f6465d]/20 text-[#f6465d] text-[10px] font-bold">
            BEARISH
          </Badge>
        </div>
        <div className="space-y-1">
          <p className="text-3xl font-black text-[#f6465d]">{sellSignals}</p>
          <p className="text-[11px] font-bold text-muted-foreground uppercase">
            Sell Signals Detected
          </p>
        </div>
      </div>

      <div className="gecko-card p-4 border-l-4 border-l-primary bg-primary/5">
        <div className="flex items-center justify-between mb-2">
          <Calculator className="text-primary" size={20} />
          <Badge className="bg-primary/20 text-primary text-[10px] font-bold">
            AVG SCORE
          </Badge>
        </div>
        <div className="space-y-1">
          <p className="text-3xl font-black text-primary">{avgScore}</p>
          <p className="text-[11px] font-bold text-muted-foreground uppercase">
            Average Signal Score
          </p>
        </div>
      </div>

      <div className="gecko-card p-4 border-l-4 border-l-orange-500 bg-orange-500/5">
        <div className="flex items-center justify-between mb-2">
          <Trophy className="text-orange-500" size={20} />
          <Badge className="bg-orange-500/20 text-orange-500 text-[10px] font-bold">
            TOP
          </Badge>
        </div>
        <div className="space-y-1">
          {topGainer ? (
            <>
              <p className="text-xl font-black text-orange-500">
                {topGainer.symbol}
              </p>
              <p className="text-[11px] font-bold text-muted-foreground uppercase">
                +{topGainer.change24h.toFixed(2)}% (24h)
              </p>
            </>
          ) : (
            <>
              <p className="text-xl font-black text-orange-500">N/A</p>
              <p className="text-[11px] font-bold text-muted-foreground uppercase">
                No Data
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

function SignalsTerminal({
  title,
  description,
  fetchAction,
  initialData = [],
  alertKey = "default",
}: {
  title: string;
  description: string;
  fetchAction?: (timeframe?: string) => Promise<SignalData[]>;
  initialData?: SignalData[];
  alertKey?: string;
}) {
  const [signals, setSignals] = useState<SignalData[]>(initialData);
  const signalsRef = useRef<SignalData[]>(initialData);
  const [loading, setLoading] = useState(initialData.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [newSignalIds, setNewSignalIds] = useState<Set<string>>(new Set());
  const [signalHistory, setSignalHistory] = useState<Map<string, number>>(new Map());
  const { enabled: alertsEnabled, toggleAlerts, triggerAlert } = useAlertSystem(alertKey);

  // Timeframe
  const [timeframe, setTimeframe] = useState("1h");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  // Export dialog state
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [exportFrom, setExportFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 1);
    return d.toISOString().split("T")[0];
  });
  const [exportTo, setExportTo] = useState(() => new Date().toISOString().split("T")[0]);
  const [exportType, setExportType] = useState("ALL");
  const [exportTf, setExportTf] = useState("ALL");
  const [exportLoading, setExportLoading] = useState(false);

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Daily reset at 5:30 AM IST
  useEffect(() => {
    const checkAndResetHistory = () => {
      try {
        const lastReset = localStorage.getItem('coinpree_last_reset');

        // Get current time in IST
        const now = new Date();
        const istDate = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));

        // Calculate reset time for TODAY (5:30 AM IST)
        const todayReset = new Date(istDate);
        todayReset.setHours(5, 30, 0, 0);

        // If current time is BEFORE 5:30 AM, the reset time was yesterday 5:30 AM
        // behave as if the "trading day" started yesterday at 5:30
        if (istDate < todayReset) {
          todayReset.setDate(todayReset.getDate() - 1);
        }

        // Check if we need to reset
        if (lastReset) {
          const lastResetTimestamp = parseInt(lastReset);
          // Convert last reset timestamp to IST Date for comparison
          const lastResetDate = new Date(lastResetTimestamp);
          const lastResetDateIST = new Date(lastResetDate.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));

          // If the last reset was BEFORE the current trading day's start time, we must reset
          if (lastResetDateIST < todayReset) {
            console.log('🔄 Daily reset at 5:30 AM IST - Clearing signal lists');
            localStorage.removeItem('coinpree_signal_history');
            ["15m","30m","1h","4h","1d"].forEach(tf =>
              localStorage.removeItem(`coinpree_signals_${tf}`)
            );
            localStorage.setItem('coinpree_last_reset', now.getTime().toString());
            setSignalHistory(new Map());
            signalsRef.current = [];
            setSignals([]);
          }
        } else {
          // First time - set last reset to now
          localStorage.setItem('coinpree_last_reset', now.getTime().toString());
        }
      } catch (error) {
        console.warn('Error checking reset:', error);
      }
    };

    // Load existing history from localStorage
    // Load existing history and signal list from localStorage
    try {
      const storedHistory = localStorage.getItem('coinpree_signal_history');
      if (storedHistory) {
        setSignalHistory(new Map(Object.entries(JSON.parse(storedHistory))));
      }
    } catch (error) {
      console.warn('Error loading signal data:', error);
    }

    // Check reset on mount
    checkAndResetHistory();

    // Check every minute for reset
    const interval = setInterval(checkAndResetHistory, 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async (isInitialLoad = false) => {
    try {
      if (isInitialLoad) {
        setLoading(true);
      } else {
        if (document.hidden && !alertsEnabled) return;
        setRefreshing(true);
      }

      const action = fetchAction || getBinanceFuturesSignalsAction;
      // @ts-ignore - Dynamic dispatch
      const newData = await action(timeframe);

      if (!Array.isArray(newData)) {
        console.warn("Invalid data received:", newData);
        return;
      }

      const now = Date.now();

      // Dedup key = coinId + signalType + timeframe (NO timestamp).
      // One slot per coin per direction per timeframe.
      // - Same direction (BUY→BUY): latest crossover REPLACES the old entry.
      // - Different direction (BUY→SELL): separate slot — both shown simultaneously.
      const existingMap = new Map<string, SignalData>();
      signalsRef.current.forEach(s => {
        if (s.timeframe !== timeframe) return;
        const key = `${s.coinId}-${s.signalType}-${timeframe}`;
        existingMap.set(key, s);
      });

      const newIds = new Set<string>();

      for (const s of newData) {
        const crossTime = s.crossoverTimestamp || s.timestamp || now;
        const key = `${s.coinId}-${s.signalType}-${s.timeframe || timeframe}`;
        const existing = existingMap.get(key);

        if (!existing) {
          // Brand new coin+direction combo — add it
          newIds.add(key);
          existingMap.set(key, {
            ...s,
            timeframe: s.timeframe || timeframe,
            crossoverTimestamp: crossTime,
            firstSeen: now,
            lastUpdate: now,
          });
        } else if (crossTime !== (existing.crossoverTimestamp || existing.timestamp || 0)) {
          // Same direction but a newer crossover candle — replace with fresh data
          newIds.add(key);
          existingMap.set(key, {
            ...s,
            timeframe: s.timeframe || timeframe,
            crossoverTimestamp: crossTime,
            firstSeen: now,
            lastUpdate: now,
          });
        }
        // Exact same crossover already recorded — keep original, no update
      }

      // Sort newest crossover first
      let allSignals = Array.from(existingMap.values());
      allSignals.sort((a, b) => (b.crossoverTimestamp || b.timestamp || 0) - (a.crossoverTimestamp || a.timestamp || 0));

      // Cap to last 200 signals for performance
      if (allSignals.length > 200) allSignals = allSignals.slice(0, 200);

      signalsRef.current = allSignals; // keep ref in sync so next poll has fresh data
      setSignals(allSignals);
      try { localStorage.setItem(`coinpree_signals_${timeframe}`, JSON.stringify(allSignals)); } catch { }

      // Flash and alert only for genuinely new crossover events
      if (newIds.size > 0) {
        setNewSignalIds(newIds);
        setTimeout(() => setNewSignalIds(new Set()), 5000);

        if (!isInitialLoad) {
          const firstNew = allSignals.find(s => {
            return newIds.has(`${s.coinId}-${s.signalType}-${s.timeframe || timeframe}`);
          });
          if (firstNew) {
            const tf = (firstNew.timeframe || timeframe).toUpperCase();
            const price = firstNew.currentPrice.toFixed(firstNew.currentPrice < 1 ? 6 : 2);
            console.log(`🔔 New signal: ${firstNew.symbol} ${firstNew.signalType} on ${tf}`);
            triggerAlert(
              `${firstNew.signalType === "BUY" ? "🟢" : "🔴"} ${firstNew.symbol} — ${firstNew.signalType}`,
              `Timeframe: ${tf}  |  Price: $${price}`,
              title,
              tf,
              firstNew.symbol,
              firstNew.signalType as "BUY" | "SELL",
            );
          }
        }
      }

      setLastUpdate(new Date());
    } catch (err) {
      console.warn("Error fetching signals:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Single effect owns the full lifecycle per timeframe:
  // 1. Load TF-specific cache and update ref immediately (no stale-closure contamination)
  // 2. Fetch fresh data from server using that cache as baseline
  // 3. Poll every 15s; each poll uses the ref which always reflects latest committed state
  useEffect(() => {
    setCurrentPage(1);

    // Load this timeframe's cached signals and stamp the ref synchronously
    // so fetchData (called right below) sees them — not signals from the previous TF
    let cachedSignals: SignalData[] = [];
    try {
      const stored = localStorage.getItem(`coinpree_signals_${timeframe}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        cachedSignals = Array.isArray(parsed) ? parsed : [];
      }
    } catch { /* ignore */ }

    signalsRef.current = cachedSignals;
    setSignals(cachedSignals);

    fetchData(true); // fetches fresh data; existingMap is built from signalsRef.current (cachedSignals)
    const interval = setInterval(() => fetchData(false), 15000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeframe]); // fetchData intentionally omitted — it reads timeframe via closure correctly

  const formatSignalsForExcel = (data: SignalData[]) => {
    return data.map((s, i) => ({
      "#": i + 1,
      "Symbol": s.symbol,
      "Name": s.name || s.fullData?.name || s.symbol,
      "Signal": s.signalType,
      "Signal Name": (s.signalName || "").replace(/[🟢🔴]/g, "").trim(),
      "Score": s.score,
      "Price (USD)": s.currentPrice,
      "1H %": (s.change1h || 0).toFixed(2),
      "24H %": (s.change24h || 0).toFixed(2),
      "7D %": (s.change7d || 0).toFixed(2),
      "Volume 24H": Math.round(s.volume24h || 0),
      "Market Cap": Math.round(s.marketCap || 0),
      "EMA 7": s.ema7 || "",
      "EMA 25": s.ema25 || "",
      "EMA 99": s.ema99 || "",
      "Strength %": s.crossoverStrength || "",
      "Volatility": s.volatility || "",
      "Timeframe": s.timeframe || timeframe,
      "Detected At": new Date(s.crossoverTimestamp || s.timestamp).toLocaleString(),
      "Entry Price": s.entryPrice,
      "Stop Loss": s.stopLoss,
      "Take Profit": s.takeProfit,
      "Formula": s.formula || ""
    }));
  };

  const colWidths = [5, 10, 20, 10, 25, 8, 12, 10, 10, 10, 15, 15, 12, 12, 12, 12, 10, 10, 25, 12, 12, 12, 40];

  const exportToExcel = async (data: SignalData[], fileName: string) => {
    try {
      const ExcelJS = (await import("exceljs")).default;
      const wb = new ExcelJS.Workbook();

      const addSheet = (sheetData: Record<string, unknown>[], sheetName: string) => {
        const ws = wb.addWorksheet(sheetName);
        if (sheetData.length > 0) {
          const headers = Object.keys(sheetData[0]);
          ws.columns = headers.map((key, i) => ({ header: key, key, width: colWidths[i] ?? 10 }));
          sheetData.forEach(row => ws.addRow(row));
        }
      };

      const timeframes = ["15m", "30m", "1h", "4h", "1d"];
      let hasData = false;

      const groupedData = new Map<string, SignalData[]>();
      data.forEach(s => {
        const tf = s.timeframe || "session";
        if (!groupedData.has(tf)) groupedData.set(tf, []);
        groupedData.get(tf)!.push(s);
      });

      if (exportTf === "ALL" && groupedData.size > 1) {
        timeframes.forEach(tf => {
          const tfData = data.filter(s => s.timeframe === tf);
          if (tfData.length > 0) {
            addSheet(formatSignalsForExcel(tfData), tf.toUpperCase());
            hasData = true;
          }
        });
      } else {
        const sheetName = exportTf === "ALL" ? "ALL SIGNALS" : exportTf.toUpperCase();
        addSheet(formatSignalsForExcel(data), sheetName);
        hasData = true;
      }

      if (!hasData) {
        alert("No data available to export.");
        return;
      }

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${fileName}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Excel generation error:", err);
      alert("Failed to generate Excel file.");
    }
  };

  const exportCurrentSession = async () => {
    if (signals.length === 0) return;
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    await exportToExcel(signals, `coinpree_session_${timeframe}_${dateStr}`);
  };

  const exportFromDB = async () => {
    setExportLoading(true);
    try {
      const data: any[] = await getSignalHistoryAction(
        exportFrom,
        exportTo,
        exportType !== "ALL" ? exportType : undefined,
        exportTf !== "ALL" ? exportTf : undefined
      );

      if (data.length === 0) {
        alert("No signals found for the selected date range.");
        return;
      }

      const mappedSignals: SignalData[] = data.map(r => ({
        coinId: r.coin_id,
        symbol: r.symbol,
        name: r.name,
        signalType: r.signal_type,
        signalName: r.signal_name,
        timeframe: r.timeframe,
        score: r.score,
        price: r.price,
        currentPrice: r.current_price,
        change1h: r.change_1h,
        change24h: r.change_24h,
        change7d: r.change_7d,
        volume24h: r.volume_24h,
        marketCap: r.market_cap,
        timestamp: r.detected_at,
        crossoverTimestamp: r.detected_at,
        candlesAgo: r.candles_ago,
        entryPrice: r.entry_price,
        stopLoss: r.stop_loss,
        takeProfit: r.take_profit,
        volatility: r.volatility,
        formula: r.formula,
        ema7: r.ema7,
        ema25: r.ema25,
        ema99: r.ema99,
        crossoverStrength: r.crossover_strength
      }));

      const dateStr = `${exportFrom}_to_${exportTo}`;
      await exportToExcel(mappedSignals, `coinpree_history_${dateStr}`);
      setShowExportDialog(false);
    } catch (err) {
      console.error("Export error:", err);
      alert("Failed to export. Please try again.");
    } finally {
      setExportLoading(false);
    }
  };

  // 1. Filter by current timeframe first (for stats and overview)
  const timeframeSignals = useMemo(() => {
    return signals.filter((s) => (s.timeframe || "1h") === timeframe);
  }, [signals, timeframe]);

  // 2. Filter by search query (for the table)
  const filteredSignals = useMemo(() => {
    return timeframeSignals.filter((s) => {
      return (
        s.symbol?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.fullData?.name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [timeframeSignals, searchQuery]);

  // Calculate pagination derived state
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredSignals
    ? filteredSignals.slice(indexOfFirstItem, indexOfLastItem)
    : [];
  const totalPages = filteredSignals
    ? Math.ceil(filteredSignals.length / itemsPerPage)
    : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-0">
          <div>
            <h1 className="text-lg md:text-3xl font-black text-foreground tracking-tighter uppercase leading-tight">
              {title}
            </h1>
            <p className="text-[10px] md:text-[12px] font-bold text-muted-foreground uppercase opacity-80">
              {description}
            </p>
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 no-scrollbar">
            <div className="flex bg-muted rounded-lg p-1 border border-border shrink-0">
              {["15m", "30m", "1h", "4h", "1d"].map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={cn(
                    "px-3 py-1 text-[11px] font-bold rounded-md transition-all whitespace-nowrap",
                    timeframe === tf
                      ? "bg-background text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tf.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {refreshing ? (
                <>
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[11px] text-muted-foreground font-medium hidden sm:inline">
                    Updating...
                  </span>
                </>
              ) : (
                <>
                  <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[11px] text-muted-foreground font-medium hidden sm:inline">
                    Live
                  </span>
                </>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchData()}
              disabled={loading || refreshing}
              className="h-8 w-8 p-0"
              title="Refresh signals"
            >
              <RefreshCw
                size={14}
                className={cn(refreshing && "animate-spin")}
              />
            </Button>
            <Button
              variant={alertsEnabled ? "default" : "outline"}
              size="sm"
              onClick={toggleAlerts}
              className={cn(
                "h-8 gap-2 shrink-0 font-bold text-[11px]",
                alertsEnabled ? "bg-primary/20 text-primary border-primary/50" : "",
              )}
            >
              {alertsEnabled ? (
                <Bell size={14} className="fill-current" />
              ) : (
                <BellOff size={14} />
              )}
              <span className="hidden sm:inline">ALERTS</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowExportDialog(true)}
              className="h-8 gap-2 shrink-0 font-bold text-[11px]"
              title="Export signals as Excel"
            >
              <Download size={14} />
              <span className="hidden sm:inline">EXPORT</span>
            </Button>
          </div>
        </div>

        {/* Mobile Stats Grid (4 Columns as requested) */}
        {loading ? (
          <div className="grid grid-cols-2 gap-3 md:hidden">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-4 h-28 flex flex-col justify-between">
                <Skeleton className="h-4 w-4 rounded" />
                <div className="space-y-2">
                  <Skeleton className="h-8 w-16 rounded-md" />
                  <Skeleton className="h-3 w-24 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : (
        <div className="grid grid-cols-2 gap-3 md:hidden">
          {/* Buy Signals */}
          <div className="bg-card border border-border rounded-xl p-4 flex flex-col justify-between h-28 relative overflow-hidden">
            <div className="absolute top-2 right-2 opacity-10">
              <TrendingUp size={40} className="text-[#0ecb81]" />
            </div>
            <div className="flex items-start">
              <TrendingUp size={16} className="text-[#0ecb81]" />
            </div>
            <div>
              <span className="text-3xl font-black text-[#0ecb81] tabular-nums tracking-tight">
                {timeframeSignals.filter((s) => s.signalType === "BUY").length}
              </span>
              <p className="text-[10px] font-bold text-muted-foreground uppercase leading-none mt-1">
                Buy Signals Detected
              </p>
            </div>
          </div>

          {/* Bullish Sentiment / Placeholder */}
          <div className="bg-card border border-border rounded-xl p-4 flex flex-col justify-between h-28 relative overflow-hidden">
            <div className="absolute top-2 right-2">
              <Badge className="bg-[#0ecb81]/20 text-[#0ecb81] hover:bg-[#0ecb81]/20 border-0 font-bold text-[9px] px-2">BULLISH</Badge>
            </div>
            <div className="mt-auto">
              {/* Placeholder content or stats */}
              <span className="text-[10px] font-bold text-muted-foreground uppercase leading-none block">
                Market Sentiment
              </span>
            </div>
          </div>

          {/* Sell Signals */}
          <div className="bg-card border border-border rounded-xl p-4 flex flex-col justify-between h-28 relative overflow-hidden">
            <div className="absolute top-2 right-2 opacity-10">
              <TrendingDown size={40} className="text-[#f6465d]" />
            </div>
            <div className="flex items-start">
              <TrendingDown size={16} className="text-[#f6465d]" />
            </div>
            <div>
              <span className="text-3xl font-black text-[#f6465d] tabular-nums tracking-tight">
                {timeframeSignals.filter((s) => s.signalType === "SELL").length}
              </span>
              <p className="text-[10px] font-bold text-muted-foreground uppercase leading-none mt-1">
                Sell Signals Detected
              </p>
            </div>
          </div>

          {/* Bearish Sentiment / Placeholder */}
          <div className="bg-card border border-border rounded-xl p-4 flex flex-col justify-between h-28 relative overflow-hidden">
            <div className="absolute top-2 right-2">
              <Badge className="bg-[#f6465d]/20 text-[#f6465d] hover:bg-[#f6465d]/20 border-0 font-bold text-[9px] px-2">BEARISH</Badge>
            </div>
            <div className="mt-auto">
              {/* Placeholder content or stats */}
              <span className="text-[10px] font-bold text-muted-foreground uppercase leading-none block">
                Market Sentiment
              </span>
            </div>
          </div>

          {/* Avg Score */}
          <div className="bg-card border border-border rounded-xl p-4 flex flex-col justify-between h-28 relative overflow-hidden">
            <div className="absolute top-2 right-2">
              <Calculator size={40} className="text-primary opacity-10" />
            </div>
            <div className="flex items-start">
              <Calculator size={16} className="text-primary" />
            </div>
            <div>
              <span className="text-3xl font-black text-primary tabular-nums tracking-tight">
                {timeframeSignals.length > 0
                  ? Math.round(
                    timeframeSignals.reduce((acc, curr) => acc + curr.score, 0) /
                    timeframeSignals.length
                  )
                  : 0}
              </span>
              <p className="text-[10px] font-bold text-muted-foreground uppercase leading-none mt-1">
                Avg Signal Score
              </p>
            </div>
          </div>

          {/* Top Performer */}
          <div className="bg-card border border-border rounded-xl p-4 flex flex-col justify-between h-28 relative overflow-hidden">
            <div className="absolute top-2 right-2">
              <Trophy size={40} className="text-orange-500 opacity-10" />
            </div>
            <div className="flex items-start">
              <Trophy size={16} className="text-orange-500" />
            </div>
            <div>
              {timeframeSignals.length > 0 ? (
                <>
                  <span className="text-3xl font-black text-orange-500 tabular-nums tracking-tight uppercase">
                    {timeframeSignals[0].symbol.slice(0, 3)}
                  </span>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase leading-none mt-1">
                    {(timeframeSignals[0].change24h > 0 ? "+" : "") +
                      timeframeSignals[0].change24h.toFixed(2)}
                    %
                  </p>
                </>
              ) : (
                <span className="text-xl font-bold text-muted-foreground">--</span>
              )}
            </div>
          </div>
        </div>
        )}
      </div>

      <div className="hidden md:block">
        <BentoHeader signals={timeframeSignals} loading={loading} />
      </div>

      <div className="gecko-card flex flex-col md:flex-row items-center justify-between p-3 gap-4">
        <div className="flex items-center gap-2">
          <div className="flex bg-muted/60 p-1 rounded-lg border border-border">
            {["15m", "1h", "4h", "1d"].map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                disabled={loading || refreshing}
                className={cn(
                  "px-4 py-1.5 rounded-md text-[11px] font-bold transition-all",
                  timeframe === tf
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                  (loading || refreshing) && "opacity-50 cursor-not-allowed",
                )}
              >
                {tf.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full md:w-auto md:min-w-[300px]">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            size={14}
          />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by symbol or name..."
            className="h-9 w-full pl-9 pr-4 rounded-lg border border-border bg-background text-[13px] font-medium outline-none focus:border-primary/50 transition-all placeholder:text-muted-foreground"
          />
        </div>

        <div className="flex items-center gap-2 text-[11px] font-bold text-muted-foreground">
          <Activity size={14} />
          <span>{filteredSignals.length} Signals</span>
        </div>
      </div>

      <div className="gecko-card overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-1">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-2 py-3 border-b border-border/30 last:border-0">
                <Skeleton className="h-4 w-6 rounded shrink-0" />
                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                  <Skeleton className="h-3.5 w-24 rounded" />
                  <Skeleton className="h-3 w-16 rounded" />
                </div>
                <Skeleton className="h-5 w-12 rounded-full hidden sm:block" />
                <Skeleton className="h-8 w-12 rounded-md hidden sm:block" />
                <div className="flex flex-col gap-1.5 items-end ml-auto">
                  <Skeleton className="h-3.5 w-20 rounded" />
                  <Skeleton className="h-3 w-14 rounded" />
                </div>
                <Skeleton className="h-3.5 w-16 rounded hidden md:block" />
                <Skeleton className="h-3.5 w-16 rounded hidden lg:block" />
                <Skeleton className="h-6 w-10 rounded hidden lg:block" />
              </div>
            ))}
          </div>
        ) : filteredSignals.length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-4">
              <AlertTriangle className="text-muted-foreground" size={40} />
              <p className="text-sm font-bold text-muted-foreground">
                {searchQuery
                  ? "No signals match your search"
                  : "No signals detected"}
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Mobile View: Cards */}
            <div className="md:hidden space-y-3">
              {currentItems.map((coin, idx) => {
                const crossTime = coin.crossoverTimestamp || coin.timestamp || 0;
                const signalKey = `${coin.coinId}-${coin.signalType}-${coin.timeframe || timeframe}-${crossTime}-${idx}`;
                const isNew = newSignalIds.has(`${coin.coinId}-${coin.signalType}-${coin.timeframe || timeframe}-${crossTime}`);

                return (
                  <div
                    key={signalKey}
                    className={cn(
                      "gecko-card p-4 flex flex-col gap-3",
                      isNew && "animate-pulse border-primary/50 bg-primary/5"
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-muted flex-shrink-0 flex items-center justify-center overflow-hidden border border-border">
                          {coin.image || coin.fullData?.image ? (
                            <img
                              src={coin.image || coin.fullData?.image}
                              alt={coin.symbol}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-[12px] font-bold text-muted-foreground">{coin.symbol.slice(0, 2)}</span>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-base text-foreground">{coin.symbol}</span>
                            <Badge variant="outline" className="text-[10px] h-5 px-1.5 font-bold border-border/50">#{coin.score}</Badge>
                          </div>
                          <span className="text-[11px] text-muted-foreground font-medium">{coin.name || coin.fullData?.name}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="text-[15px] font-bold text-foreground" suppressHydrationWarning>
                            ${coin.entryPrice
                              ? (coin.entryPrice < 1 ? coin.entryPrice.toFixed(6) : coin.entryPrice.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","))
                              : (coin.currentPrice < 1 ? coin.currentPrice.toFixed(6) : coin.currentPrice.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","))
                            }
                          </span>
                          <div className="flex items-center gap-0.5 text-muted-foreground/50">
                            <Lock size={9} />
                            <span className="text-[9px] font-bold uppercase tracking-widest">Locked</span>
                          </div>
                        </div>
                        <FormatPercent val={coin.change24h} />
                      </div>
                    </div>

                    <div className="bg-muted/30 rounded-lg p-3 grid grid-cols-2 gap-4 border border-border/50">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-muted-foreground font-bold uppercase">Signal Type</span>
                        <Badge
                          className={cn(
                            "w-fit font-bold text-[10px] px-2 py-0.5",
                            coin.signalType === "BUY" ? "bg-[#0ecb81]/20 text-[#0ecb81]" : "bg-[#f6465d]/20 text-[#f6465d]"
                          )}
                        >
                          {coin.signalType}
                        </Badge>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-muted-foreground font-bold uppercase">Detection Time</span>
                        <span className="text-[11px] font-bold tabular-nums">
                          {new Date(coin.crossoverTimestamp || coin.timestamp).toLocaleString("en-US", { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop View: Table */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 border-border/50">
                    <TableHead className="w-10 text-center text-[11px] font-bold uppercase tracking-widest text-muted-foreground">#</TableHead>
                    <TableHead className="w-[180px] text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Coin</TableHead>
                    <TableHead>
                      <HeaderTooltip title="Signal & Timing" content="Type of crossover (Golden/Death) and when it was first detected." />
                    </TableHead>
                    <TableHead>
                      <HeaderTooltip title="Score" content="Algo score (0-100) based on trend strength, RSI, and volatility." />
                    </TableHead>
                    <TableHead className="text-right">
                      <HeaderTooltip title="Crossover Price" content="Exact candle close price at the moment of EMA crossover detection." align="right" />
                    </TableHead>
                    <TableHead className="text-right">
                      <HeaderTooltip title="1H" content="Price change in the last 1 hour." align="right" />
                    </TableHead>
                    <TableHead className="text-right">
                      <HeaderTooltip title="24H" content="Price change in the last 24 hours." align="right" />
                    </TableHead>
                    <TableHead className="text-right">
                      <HeaderTooltip title="Volume" content="24-hour trading volume in USD." align="right" />
                    </TableHead>
                    <TableHead className="text-right">
                      <HeaderTooltip title="Market Cap" content="Total market capitalization." align="right" />
                    </TableHead>
                    <TableHead className="text-right">
                      <HeaderTooltip title="Volatility" content="Volatility score (0-10) based on ATR and price range." align="right" />
                    </TableHead>

                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentItems.map((coin, idx) => {
                    const detectMinute = Math.floor((coin.lastUpdate || coin.timestamp || 0) / 60000) * 60000;
                    const signalKey = `${coin.coinId}-${coin.signalType}-${coin.timeframe || timeframe}-${detectMinute}-${idx}`;
                    const isNew = newSignalIds.has(`${coin.coinId}-${coin.signalType}-${coin.timeframe || timeframe}-${detectMinute}-${coin.lastUpdate}`);

                    return (
                      <SignalRow
                        key={signalKey}
                        coin={coin}
                        index={indexOfFirstItem + idx}
                        isNew={isNew}
                        firstSeen={signalHistory.get(`${coin.coinId}-${coin.signalType}`)}
                      />
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center justify-between p-4 border-t border-border">
              <div className="text-[11px] font-bold text-muted-foreground">
                Showing {indexOfFirstItem + 1}-
                {Math.min(indexOfLastItem, filteredSignals.length)} of{" "}
                {filteredSignals.length} signals
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="h-8 w-8 p-0"
                >
                  &lt;
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let p = i + 1;
                    if (totalPages > 5 && currentPage > 3) {
                      p = currentPage - 3 + i;
                      if (p > totalPages) p = totalPages - (4 - i);
                    }
                    return (
                      <Button
                        key={p}
                        variant={currentPage === p ? "default" : "ghost"}
                        size="sm"
                        onClick={() => setCurrentPage(p)}
                        className={cn(
                          "h-8 w-8 p-0 text-[11px] font-bold",
                          currentPage === p ? "bg-primary text-white" : "",
                        )}
                      >
                        {p}
                      </Button>
                    );
                  })}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                  }
                  disabled={currentPage === totalPages}
                  className="h-8 w-8 p-0"
                >
                  &gt;
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ═══ Export Dialog ═══ */}
      {showExportDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowExportDialog(false)}>
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Download size={18} className="text-primary" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">Export Signals</h3>
                  <p className="text-[11px] text-muted-foreground">Download signal history as Excel (.xlsx)</p>
                </div>
              </div>
              <button onClick={() => setShowExportDialog(false)} className="text-muted-foreground hover:text-foreground text-xl font-bold w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted transition-colors">&times;</button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {/* Date Range */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-muted-foreground uppercase">From Date</label>
                  <input
                    type="date"
                    value={exportFrom}
                    onChange={(e) => setExportFrom(e.target.value)}
                    className="w-full h-9 px-3 text-[12px] font-mono bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-muted-foreground uppercase">To Date</label>
                  <input
                    type="date"
                    value={exportTo}
                    onChange={(e) => setExportTo(e.target.value)}
                    className="w-full h-9 px-3 text-[12px] font-mono bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              {/* Filters */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-muted-foreground uppercase">Signal Type</label>
                  <select
                    value={exportType}
                    onChange={(e) => setExportType(e.target.value)}
                    className="w-full h-9 px-3 text-[12px] font-bold bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="ALL">All Signals</option>
                    <option value="BUY">BUY Only</option>
                    <option value="SELL">SELL Only</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-muted-foreground uppercase">Timeframe</label>
                  <select
                    value={exportTf}
                    onChange={(e) => setExportTf(e.target.value)}
                    className="w-full h-9 px-3 text-[12px] font-bold bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="ALL">All Timeframes</option>
                    <option value="15m">15M</option>
                    <option value="30m">30M</option>
                    <option value="1h">1H</option>
                    <option value="4h">4H</option>
                    <option value="1d">1D</option>
                  </select>
                </div>
              </div>

              {/* Info */}
              <div className="bg-muted/50 border border-border/50 rounded-lg p-3">
                <p className="text-[11px] text-muted-foreground leading-relaxed mt-1">
                  <span className="font-bold text-foreground">📂 Separate Sheets:</span> If "All Timeframes" is selected, signals will be grouped into different sheets (5M, 1H, 4H, etc.) for better clarity.
                </p>
                <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Current session</span>
                    <button
                      onClick={exportCurrentSession}
                      className="text-primary hover:text-primary/80 font-bold text-[11px] flex items-center gap-1 mt-0.5"
                    >
                      Export Live Session <ArrowUpRight size={12} />
                    </button>
                  </div>
                  <Button
                    onClick={exportFromDB}
                    disabled={exportLoading}
                    className="h-9 px-6 bg-primary text-white font-bold text-[11px] uppercase tracking-wider rounded-xl hover:bg-primary/90 transition-all"
                  >
                    {exportLoading ? <RefreshCw size={14} className="animate-spin mr-2" /> : <Download size={14} className="mr-2" />}
                    Start Export
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SignalsTerminal;
