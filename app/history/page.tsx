"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Database,
  TrendingUp,
  TrendingDown,
  Activity,
  Search,
  RefreshCw,
  Download,
  Filter,
  ChevronLeft,
  ChevronRight,
  BarChart2,
  Clock,
  Coins,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getSignalHistoryAction, getSignalHistoryStats } from "@/app/actions";
import ExcelJS from "exceljs";

// ─── Types ───────────────────────────────────────────────────────────────────
interface DBRow {
  id: number;
  coin_id: string;
  symbol: string;
  name: string;
  image: string;
  signal_type: "BUY" | "SELL";
  signal_name: string;
  timeframe: string;
  score: number;
  price: number;
  current_price: number;
  change_1h: number;
  change_24h: number;
  change_7d: number;
  volume_24h: number;
  market_cap: number;
  ema7: number;
  ema25: number;
  ema99: number;
  crossover_strength: number;
  volatility: number;
  entry_price: number;
  stop_loss: number;
  take_profit: number;
  formula: string;
  candles_ago: number;
  crossover_timestamp: number;
  detected_at: number;
  source: string;
  scan_minute: number;
}

interface Stats {
  total: number;
  buy: number;
  sell: number;
  uniqueCoins: number;
  last24h: number;
  avgScore: number;
  sources: string[];
  timeframes: string[];
}

const ITEMS_PER_PAGE = 50;

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  icon: Icon,
  label,
  value,
  color,
  loading,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  color: string;
  loading: boolean;
}) {
  return (
    <div className={cn("gecko-card p-4 border-l-4", color)}>
      <div className="flex items-center justify-between mb-3">
        <Icon size={18} className="text-muted-foreground" />
      </div>
      {loading ? (
        <>
          <Skeleton className="h-8 w-16 rounded-md mb-2" />
          <Skeleton className="h-3 w-28 rounded" />
        </>
      ) : (
        <>
          <p className="text-2xl font-black text-foreground tabular-nums">{value}</p>
          <p className="text-[11px] font-bold text-muted-foreground uppercase mt-1">{label}</p>
        </>
      )}
    </div>
  );
}

// ─── Price formatter ──────────────────────────────────────────────────────────
function fmt(n: number) {
  if (!n) return "$0";
  return n < 1 ? `$${n.toFixed(6)}` : `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function HistoryPage() {
  const today = new Date().toISOString().split("T")[0];
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];

  const [stats, setStats] = useState<Stats | null>(null);
  const [rows, setRows] = useState<DBRow[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(true);

  // Filters
  const [fromDate, setFromDate] = useState(weekAgo);
  const [toDate, setToDate] = useState(today);
  const [signalType, setSignalType] = useState("ALL");
  const [timeframe, setTimeframe] = useState("ALL");
  const [source, setSource] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Export — dedicated filters independent of table view
  const [exporting, setExporting] = useState(false);
  const [expFrom, setExpFrom] = useState(weekAgo);
  const [expTo, setExpTo] = useState(today);
  const [expType, setExpType] = useState("ALL");
  const [expSource, setExpSource] = useState("ALL");
  const [expTimeframe, setExpTimeframe] = useState("ALL");

  // Load stats once on mount
  useEffect(() => {
    getSignalHistoryStats().then((s) => {
      setStats(s as Stats);
      setStatsLoading(false);
    });
  }, []);

  // Load rows when filters change
  const fetchRows = useCallback(async () => {
    setTableLoading(true);
    setPage(1);
    try {
      const data = await getSignalHistoryAction(
        fromDate,
        toDate,
        signalType !== "ALL" ? signalType : undefined,
        timeframe !== "ALL" ? timeframe : undefined,
        source !== "ALL" ? source : undefined
      );
      setRows(data as DBRow[]);
    } catch (e) {
      console.error(e);
    } finally {
      setTableLoading(false);
    }
  }, [fromDate, toDate, signalType, timeframe, source]);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  // Client-side search filter
  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter(
      (r) =>
        r.symbol?.toLowerCase().includes(q) ||
        r.name?.toLowerCase().includes(q) ||
        r.signal_name?.toLowerCase().includes(q)
    );
  }, [rows, search]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // Export to Excel using export-specific filters (independent of table view)
  const exportExcel = useCallback(async () => {
    setExporting(true);
    try {
      const data = await getSignalHistoryAction(
        expFrom, expTo,
        expType !== "ALL" ? expType : undefined,
        expTimeframe !== "ALL" ? expTimeframe : undefined,
        expSource !== "ALL" ? expSource : undefined,
      ) as DBRow[];

      if (!data || data.length === 0) {
        setExporting(false);
        return;
      }

      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet("Signal History");
      ws.columns = [
        { header: "#", key: "num", width: 6 },
        { header: "Date", key: "date", width: 20 },
        { header: "Symbol", key: "symbol", width: 12 },
        { header: "Name", key: "name", width: 20 },
        { header: "Signal", key: "signal_type", width: 8 },
        { header: "Timeframe", key: "timeframe", width: 10 },
        { header: "Score", key: "score", width: 8 },
        { header: "Price", key: "price", width: 14 },
        { header: "Entry", key: "entry_price", width: 14 },
        { header: "Stop Loss", key: "stop_loss", width: 14 },
        { header: "Take Profit", key: "take_profit", width: 14 },
        { header: "1H %", key: "change_1h", width: 10 },
        { header: "24H %", key: "change_24h", width: 10 },
        { header: "Volume 24H", key: "volume_24h", width: 16 },
        { header: "Market Cap", key: "market_cap", width: 16 },
        { header: "EMA 7", key: "ema7", width: 12 },
        { header: "EMA 99", key: "ema99", width: 12 },
        { header: "Strength %", key: "crossover_strength", width: 12 },
        { header: "Volatility", key: "volatility", width: 12 },
        { header: "Source", key: "source", width: 18 },
        { header: "Signal Name", key: "signal_name", width: 30 },
      ];

      data.forEach((r, i) => {
        ws.addRow({
          num: i + 1,
          date: new Date(r.detected_at).toLocaleString(),
          symbol: r.symbol,
          name: r.name,
          signal_type: r.signal_type,
          timeframe: r.timeframe,
          score: r.score,
          price: r.current_price || r.price,
          entry_price: r.entry_price,
          stop_loss: r.stop_loss,
          take_profit: r.take_profit,
          change_1h: r.change_1h,
          change_24h: r.change_24h,
          volume_24h: r.volume_24h,
          market_cap: r.market_cap,
          ema7: r.ema7,
          ema99: r.ema99,
          crossover_strength: r.crossover_strength,
          volatility: r.volatility,
          source: sourceLabel(r.source),
          signal_name: r.signal_name,
        });
      });

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `coinpree_signals_${expFrom}_to_${expTo}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
    } finally {
      setExporting(false);
    }
  }, [expFrom, expTo, expType, expSource, expTimeframe]);

  const SOURCE_LABELS: Record<string, string> = {
    market_overview: "Market Overview",
    exchange_futures: "Exchange Futures",
    advanced: "Advanced Signals",
  };
  const sourceLabel = (s: string) => SOURCE_LABELS[s] ?? s?.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  // known sources (exclude bear_watch)
  const knownSources = Object.keys(SOURCE_LABELS);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-primary/10 rounded-xl border border-primary/20">
            <Database size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground tracking-tight uppercase">Signal History</h1>
            <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider mt-0.5">
              All signals logged to the database
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => document.getElementById("export-section")?.scrollIntoView({ behavior: "smooth" })}
          className="h-9 gap-2 font-bold text-[11px] shrink-0"
        >
          <Download size={13} />
          Export
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard icon={Database} label="Total Signals" value={stats?.total.toLocaleString() ?? 0} color="border-l-primary" loading={statsLoading} />
        <StatCard icon={TrendingUp} label="Buy Signals" value={stats?.buy.toLocaleString() ?? 0} color="border-l-[#0ecb81]" loading={statsLoading} />
        <StatCard icon={TrendingDown} label="Sell Signals" value={stats?.sell.toLocaleString() ?? 0} color="border-l-[#f6465d]" loading={statsLoading} />
        <StatCard icon={Coins} label="Unique Coins" value={stats?.uniqueCoins.toLocaleString() ?? 0} color="border-l-orange-500" loading={statsLoading} />
        <StatCard icon={Clock} label="Last 24H" value={stats?.last24h.toLocaleString() ?? 0} color="border-l-blue-500" loading={statsLoading} />
        <StatCard icon={BarChart2} label="Avg Score" value={stats?.avgScore ?? 0} color="border-l-violet-500" loading={statsLoading} />
      </div>

      {/* Filters */}
      <div className="gecko-card p-4 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <Filter size={13} className="text-muted-foreground" />
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Filters</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* From Date */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase">From</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full h-9 px-3 text-[12px] font-mono bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          {/* To Date */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase">To</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full h-9 px-3 text-[12px] font-mono bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          {/* Signal Type */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase">Signal</label>
            <select
              value={signalType}
              onChange={(e) => setSignalType(e.target.value)}
              className="w-full h-9 px-3 text-[12px] font-bold bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="ALL">All Types</option>
              <option value="BUY">BUY</option>
              <option value="SELL">SELL</option>
            </select>
          </div>
          {/* Timeframe */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase">Timeframe</label>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="w-full h-9 px-3 text-[12px] font-bold bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="ALL">All TFs</option>
              {(stats?.timeframes ?? ["15m","30m","1h","4h","1d"]).map((tf) => (
                <option key={tf} value={tf}>{tf.toUpperCase()}</option>
              ))}
            </select>
          </div>
          {/* Source */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase">Source</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full h-9 px-3 text-[12px] font-bold bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="ALL">All Sources</option>
              {knownSources.map((s) => (
                <option key={s} value={s}>{SOURCE_LABELS[s]}</option>
              ))}
            </select>
          </div>
          {/* Search */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase">Search</label>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Symbol / name..."
                className="w-full h-9 pl-8 pr-3 text-[12px] bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 placeholder:text-muted-foreground/50"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Export Section */}
      <div id="export-section" className="gecko-card p-4 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <Download size={13} className="text-muted-foreground" />
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Export to Excel</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase">From</label>
            <input type="date" value={expFrom} onChange={(e) => setExpFrom(e.target.value)}
              className="w-full h-9 px-3 text-[12px] font-mono bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase">To</label>
            <input type="date" value={expTo} onChange={(e) => setExpTo(e.target.value)}
              className="w-full h-9 px-3 text-[12px] font-mono bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase">Signal</label>
            <select value={expType} onChange={(e) => setExpType(e.target.value)}
              className="w-full h-9 px-3 text-[12px] font-bold bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
              <option value="ALL">All Types</option>
              <option value="BUY">BUY</option>
              <option value="SELL">SELL</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase">Timeframe</label>
            <select value={expTimeframe} onChange={(e) => setExpTimeframe(e.target.value)}
              className="w-full h-9 px-3 text-[12px] font-bold bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
              <option value="ALL">All TFs</option>
              {(stats?.timeframes ?? ["15m","30m","1h","4h","1d"]).map((tf) => (
                <option key={tf} value={tf}>{tf.toUpperCase()}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase">Source</label>
            <select value={expSource} onChange={(e) => setExpSource(e.target.value)}
              className="w-full h-9 px-3 text-[12px] font-bold bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
              <option value="ALL">All Sources</option>
              {knownSources.map((s) => (
                <option key={s} value={s}>{SOURCE_LABELS[s]}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-center justify-between pt-1">
          <p className="text-[10px] text-muted-foreground font-medium">
            Exports all matching DB records — independent of the table filters above.
          </p>
          <Button
            onClick={exportExcel}
            disabled={exporting}
            className="h-9 gap-2 font-bold text-[11px] bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {exporting ? <RefreshCw size={13} className="animate-spin" /> : <Download size={13} />}
            {exporting ? "Exporting..." : "Download Excel"}
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="gecko-card overflow-hidden">
        {tableLoading ? (
          <div className="p-4 space-y-1">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 py-3 border-b border-border/30 last:border-0">
                <Skeleton className="h-4 w-6 rounded shrink-0" />
                <Skeleton className="h-7 w-7 rounded-full shrink-0" />
                <div className="flex flex-col gap-1.5 flex-1">
                  <Skeleton className="h-3.5 w-20 rounded" />
                  <Skeleton className="h-3 w-14 rounded" />
                </div>
                <Skeleton className="h-5 w-10 rounded-full" />
                <Skeleton className="h-5 w-8 rounded" />
                <Skeleton className="h-3.5 w-16 rounded ml-auto" />
                <Skeleton className="h-3.5 w-16 rounded hidden sm:block" />
                <Skeleton className="h-3.5 w-16 rounded hidden md:block" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 opacity-40">
            <Database size={40} />
            <p className="text-sm font-bold">No signals found for the selected filters</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50 sticky top-0 z-10 backdrop-blur-md">
                  <TableRow className="border-border/40 hover:bg-transparent h-10">
                    <TableHead className="pl-5 w-10 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">#</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground w-[160px]">Date / Time</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground w-[180px]">Asset</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Signal</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground w-[70px]">TF</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground w-[60px] text-center">Score</TableHead>
                    <TableHead className="text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Price</TableHead>
                    <TableHead className="text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground hidden lg:table-cell">Entry</TableHead>
                    <TableHead className="text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground hidden xl:table-cell">SL</TableHead>
                    <TableHead className="text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground hidden xl:table-cell">TP</TableHead>
                    <TableHead className="text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground hidden md:table-cell">24H %</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground hidden lg:table-cell pr-5">Source</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((row, idx) => {
                    const isBuy = row.signal_type === "BUY";
                    const rowNum = (page - 1) * ITEMS_PER_PAGE + idx + 1;
                    const dt = new Date(row.detected_at);
                    return (
                      <TableRow key={row.id} className="border-border/30 hover:bg-muted/30 transition-colors">
                        <TableCell className="pl-5 text-[11px] text-muted-foreground font-bold">{rowNum}</TableCell>
                        <TableCell className="py-2.5">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[11px] font-bold text-foreground tabular-nums">
                              {dt.toLocaleDateString([], { month: "short", day: "numeric", year: "2-digit" })}
                            </span>
                            <span className="text-[10px] text-muted-foreground tabular-nums">
                              {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-2.5">
                          <div className="flex items-center gap-2.5">
                            {row.image ? (
                              <img src={row.image} alt={row.symbol} className="w-7 h-7 rounded-full bg-muted border border-border/50 shrink-0" />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-muted border border-border/50 flex items-center justify-center shrink-0">
                                <span className="text-[9px] font-bold text-muted-foreground">{row.symbol?.slice(0, 2)}</span>
                              </div>
                            )}
                            <div className="flex flex-col gap-0">
                              <span className="text-[13px] font-bold text-foreground">{row.symbol}</span>
                              <span className="text-[10px] text-muted-foreground truncate max-w-[100px]">{row.name}</span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-2.5">
                          <Badge
                            className={cn(
                              "text-[10px] font-extrabold px-2 py-0.5 border-0",
                              isBuy ? "bg-[#0ecb81]/15 text-[#0ecb81]" : "bg-[#f6465d]/15 text-[#f6465d]"
                            )}
                          >
                            {row.signal_type}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-2.5">
                          <span className="text-[11px] font-bold text-muted-foreground uppercase">{row.timeframe}</span>
                        </TableCell>
                        <TableCell className="py-2.5 text-center">
                          <span className={cn(
                            "text-[12px] font-black tabular-nums",
                            row.score >= 70 ? "text-[#0ecb81]" : row.score >= 50 ? "text-orange-500" : "text-[#f6465d]"
                          )}>
                            {row.score}
                          </span>
                        </TableCell>
                        <TableCell className="py-2.5 text-right">
                          <span className="text-[12px] font-bold text-foreground tabular-nums">{fmt(row.current_price || row.price)}</span>
                        </TableCell>
                        <TableCell className="py-2.5 text-right hidden lg:table-cell">
                          <span className="text-[12px] font-bold text-foreground tabular-nums">{fmt(row.entry_price)}</span>
                        </TableCell>
                        <TableCell className="py-2.5 text-right hidden xl:table-cell">
                          <span className="text-[12px] font-medium text-[#f6465d] tabular-nums">{fmt(row.stop_loss)}</span>
                        </TableCell>
                        <TableCell className="py-2.5 text-right hidden xl:table-cell">
                          <span className="text-[12px] font-medium text-[#0ecb81] tabular-nums">{fmt(row.take_profit)}</span>
                        </TableCell>
                        <TableCell className="py-2.5 text-right hidden md:table-cell">
                          <span className={cn(
                            "text-[12px] font-bold tabular-nums",
                            (row.change_24h ?? 0) >= 0 ? "text-[#0ecb81]" : "text-[#f6465d]"
                          )}>
                            {(row.change_24h ?? 0) >= 0 ? "▲" : "▼"} {Math.abs(row.change_24h ?? 0).toFixed(2)}%
                          </span>
                        </TableCell>
                        <TableCell className="py-2.5 hidden lg:table-cell pr-5">
                          <span className="text-[10px] font-bold text-muted-foreground">{sourceLabel(row.source)}</span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-5 py-3 border-t border-border/40">
              <span className="text-[11px] font-bold text-muted-foreground">
                {((page - 1) * ITEMS_PER_PAGE + 1).toLocaleString()}–{Math.min(page * ITEMS_PER_PAGE, filtered.length).toLocaleString()} of {filtered.length.toLocaleString()}
              </span>
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="sm" className="h-8 w-8 p-0" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                  <ChevronLeft size={14} />
                </Button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let p = i + 1;
                  if (totalPages > 5 && page > 3) {
                    p = page - 3 + i;
                    if (p > totalPages) p = totalPages - (4 - i);
                  }
                  return (
                    <Button
                      key={p}
                      variant={page === p ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setPage(p)}
                      className={cn("h-8 w-8 p-0 text-[11px] font-bold", page === p && "bg-primary text-white")}
                    >
                      {p}
                    </Button>
                  );
                })}
                <Button variant="outline" size="sm" className="h-8 w-8 p-0" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
