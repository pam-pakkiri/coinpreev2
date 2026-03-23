"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Database, TrendingUp, TrendingDown, Activity, Search,
  RefreshCw, Download, Filter, ChevronLeft, ChevronRight,
  BarChart2, Clock, Coins, X, FileSpreadsheet, FileText, SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { getSignalHistoryAction, getSignalHistoryStats } from "@/app/actions";

interface DBRow {
  id: number; coin_id: string; symbol: string; name: string; image: string;
  signal_type: "BUY" | "SELL"; signal_name: string; timeframe: string;
  score: number; price: number; current_price: number;
  change_1h: number; change_24h: number; change_7d: number;
  volume_24h: number; market_cap: number;
  ema7: number; ema25: number; ema99: number;
  crossover_strength: number; volatility: number;
  entry_price: number; stop_loss: number; take_profit: number;
  formula: string; candles_ago: number;
  crossover_timestamp: number; detected_at: number;
  source: string; scan_minute: number;
}

interface Stats {
  total: number; buy: number; sell: number; uniqueCoins: number;
  last24h: number; avgScore: number; sources: string[]; timeframes: string[];
}

const ITEMS_PER_PAGE = 50;

function fmt(n: number) {
  if (!n) return "$0";
  return n < 1 ? `$${n.toFixed(6)}` : `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function fmtDate(ts: number) {
  return new Date(ts).toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
  });
}

const inputCls = "w-full h-9 px-3 text-[12px] bg-background/60 border border-white/[0.08] rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-[#0ecb81]/40 focus:border-[#0ecb81]/40 transition-all";
const selectCls = inputCls + " font-semibold cursor-pointer";

// ─── Export Modal ──────────────────────────────────────────────────────────────
function ExportModal({
  open, onClose, stats,
}: { open: boolean; onClose: () => void; stats: Stats | null }) {
  const today = new Date().toISOString().split("T")[0];
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];

  const [from, setFrom] = useState(weekAgo);
  const [to, setTo] = useState(today);
  const [sigType, setSigType] = useState("ALL");
  const [tf, setTf] = useState("ALL");
  const [fmt2, setFmt2] = useState<"xlsx" | "csv">("xlsx");
  const [exporting, setExporting] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    getSignalHistoryAction(from, to, sigType !== "ALL" ? sigType : undefined, tf !== "ALL" ? tf : undefined)
      .then((d: any) => setPreview(d?.length ?? 0));
  }, [open, from, to, sigType, tf]);

  const doExport = useCallback(async () => {
    setExporting(true);
    try {
      const data = await getSignalHistoryAction(
        from, to,
        sigType !== "ALL" ? sigType : undefined,
        tf !== "ALL" ? tf : undefined,
      ) as DBRow[];

      if (!data?.length) { setExporting(false); return; }

      // Only export the important columns
      const rows = data.map((r, i) => ({
        "#": i + 1,
        "Signal Time": fmtDate(r.crossover_timestamp || r.detected_at),
        "Symbol": r.symbol,
        "Name": r.name || r.symbol,
        "Signal": r.signal_type,
        "Timeframe": r.timeframe?.toUpperCase(),
        "Score": r.score,
        "Crossover Price": r.entry_price || r.current_price || r.price,
        "Stop Loss": r.stop_loss,
        "Take Profit": r.take_profit,
        "1H %": r.change_1h ? `${r.change_1h >= 0 ? "+" : ""}${r.change_1h.toFixed(2)}%` : "0%",
        "24H %": r.change_24h ? `${r.change_24h >= 0 ? "+" : ""}${r.change_24h.toFixed(2)}%` : "0%",
        "Volume (24H)": r.volume_24h ? `$${(r.volume_24h / 1e6).toFixed(2)}M` : "$0",
        "Volatility": r.volatility?.toFixed(1) ?? "0",
      }));

      if (fmt2 === "csv") {
        const headers = Object.keys(rows[0]);
        const csv = [headers.join(","), ...rows.map(r => headers.map(h => {
          const v = String((r as any)[h] ?? "");
          return v.includes(",") ? `"${v}"` : v;
        }).join(","))].join("\n");
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url;
        a.download = `coinpree_signals_${from}_to_${to}.csv`;
        a.click(); URL.revokeObjectURL(url);
      } else {
        const ExcelJS = (await import("exceljs")).default;
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet("Signal History");
        const headers = Object.keys(rows[0]);
        ws.columns = headers.map(h => ({ header: h, key: h, width: h === "Name" || h === "Signal Time" ? 24 : 14 }));
        // Style header row
        const headerRow = ws.getRow(1);
        headerRow.font = { bold: true, color: { argb: "FF0ECB81" } };
        headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0A1628" } };
        headerRow.height = 20;
        rows.forEach(r => ws.addRow(r));
        const buf = await wb.xlsx.writeBuffer();
        const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url;
        a.download = `coinpree_signals_${from}_to_${to}.xlsx`;
        a.click(); URL.revokeObjectURL(url);
      }
    } catch (e) { console.error(e); }
    finally { setExporting(false); onClose(); }
  }, [from, to, sigType, tf, fmt2]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Modal — sits below the 64px header with breathing room */}
      <div className="relative w-full max-w-lg mx-auto mt-20 mb-8 px-4">
      <div className="bg-background border border-white/[0.15] rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.10]">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#0ecb81]/15 rounded-lg border border-[#0ecb81]/30">
              <FileSpreadsheet size={16} className="text-[#0ecb81]" />
            </div>
            <div>
              <h2 className="text-[15px] font-black text-foreground uppercase tracking-tight">Export Signals</h2>
              <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider">Filter & download your data</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/[0.08] transition-all">
            <X size={16} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Date range */}
          <div>
            <label className="text-[11px] font-black text-foreground/70 uppercase tracking-widest mb-2 block">Date Range</label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">From</label>
                <input type="date" value={from} onChange={e => setFrom(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">To</label>
                <input type="date" value={to} onChange={e => setTo(e.target.value)} className={inputCls} />
              </div>
            </div>
          </div>

          {/* Filters */}
          <div>
            <label className="text-[11px] font-black text-foreground/70 uppercase tracking-widest mb-2 block">Filters</label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Signal Type</label>
                <select value={sigType} onChange={e => setSigType(e.target.value)} className={selectCls}>
                  <option value="ALL">All Signals</option>
                  <option value="BUY">BUY Only</option>
                  <option value="SELL">SELL Only</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Timeframe</label>
                <select value={tf} onChange={e => setTf(e.target.value)} className={selectCls}>
                  <option value="ALL">All Timeframes</option>
                  {["15m", "30m", "1h", "4h", "1d"].map(t => (
                    <option key={t} value={t}>{t.toUpperCase()}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Format */}
          <div>
            <label className="text-[11px] font-black text-foreground/70 uppercase tracking-widest mb-2 block">File Format</label>
            <div className="grid grid-cols-2 gap-3">
              {([
                { id: "xlsx", label: "Excel (.xlsx)", icon: FileSpreadsheet, desc: "Styled spreadsheet" },
                { id: "csv", label: "CSV (.csv)", icon: FileText, desc: "Plain text, any tool" },
              ] as const).map(opt => (
                <button key={opt.id} onClick={() => setFmt2(opt.id)}
                  className={cn(
                    "flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all",
                    fmt2 === opt.id
                      ? "border-[#0ecb81]/50 bg-[#0ecb81]/10 text-[#0ecb81]"
                      : "border-white/[0.12] bg-white/[0.04] text-foreground/70 hover:border-white/[0.20] hover:text-foreground"
                  )}>
                  <opt.icon size={18} />
                  <div>
                    <div className="text-[12px] font-black">{opt.label}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">{opt.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Preview count */}
          {preview !== null && (
            <div className="flex items-center gap-2 text-[12px] font-bold">
              <div className="w-1.5 h-1.5 rounded-full bg-[#0ecb81]" />
              <span className="text-foreground/80">{preview.toLocaleString()} records match your filters</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/[0.10] bg-white/[0.02]">
          <button onClick={onClose} className="h-9 px-4 text-[11px] font-bold text-muted-foreground hover:text-foreground rounded-lg hover:bg-white/[0.06] transition-all uppercase tracking-wider">
            Cancel
          </button>
          <button
            onClick={doExport}
            disabled={exporting || preview === 0}
            className={cn(
              "h-9 px-5 flex items-center gap-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all",
              preview === 0
                ? "bg-white/[0.06] text-muted-foreground/50 cursor-not-allowed"
                : "bg-gradient-to-r from-[#0ecb81] to-[#00b4d8] text-black shadow-[0_0_16px_rgba(14,203,129,0.25)] hover:shadow-[0_0_22px_rgba(14,203,129,0.4)] hover:scale-105"
            )}
          >
            {exporting ? <RefreshCw size={13} className="animate-spin" /> : <Download size={13} />}
            {exporting ? "Exporting..." : `Export ${preview !== null ? preview.toLocaleString() : ""} Records`}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function HistoryPage() {
  const today = new Date().toISOString().split("T")[0];
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];

  const [stats, setStats] = useState<Stats | null>(null);
  const [rows, setRows] = useState<DBRow[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);

  const [fromDate, setFromDate] = useState(weekAgo);
  const [toDate, setToDate] = useState(today);
  const [signalType, setSignalType] = useState("ALL");
  const [timeframe, setTimeframe] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    getSignalHistoryStats().then(s => { setStats(s as Stats); setStatsLoading(false); });
  }, []);

  const fetchRows = useCallback(async () => {
    setTableLoading(true); setPage(1);
    try {
      const data = await getSignalHistoryAction(
        fromDate, toDate,
        signalType !== "ALL" ? signalType : undefined,
        timeframe !== "ALL" ? timeframe : undefined,
      );
      setRows(data as DBRow[]);
    } catch (e) { console.error(e); }
    finally { setTableLoading(false); }
  }, [fromDate, toDate, signalType, timeframe]);

  useEffect(() => { fetchRows(); }, [fetchRows]);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter(r => r.symbol?.toLowerCase().includes(q) || r.name?.toLowerCase().includes(q));
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const statCards = [
    { icon: Database, label: "Total Signals", desc: "All signals ever stored", value: stats?.total.toLocaleString() ?? "—", color: "text-primary", border: "border-primary/30 bg-primary/5" },
    { icon: TrendingUp, label: "Buy Signals", desc: "EMA7 crossed above EMA99", value: stats?.buy.toLocaleString() ?? "—", color: "text-[#0ecb81]", border: "border-[#0ecb81]/30 bg-[#0ecb81]/5" },
    { icon: TrendingDown, label: "Sell Signals", desc: "EMA7 crossed below EMA99", value: stats?.sell.toLocaleString() ?? "—", color: "text-[#f6465d]", border: "border-[#f6465d]/30 bg-[#f6465d]/5" },
    { icon: Coins, label: "Unique Coins", desc: "Distinct assets detected", value: stats?.uniqueCoins.toLocaleString() ?? "—", color: "text-orange-400", border: "border-orange-400/30 bg-orange-400/5" },
    { icon: Clock, label: "Last 24H", desc: "New signals in past 24 hours", value: stats?.last24h.toLocaleString() ?? "—", color: "text-blue-400", border: "border-blue-400/30 bg-blue-400/5" },
    { icon: BarChart2, label: "Avg Score", desc: "Mean confidence across all signals", value: stats?.avgScore ?? "—", color: "text-violet-400", border: "border-violet-400/30 bg-violet-400/5" },
  ];

  return (
    <>
      <ExportModal open={exportOpen} onClose={() => setExportOpen(false)} stats={stats} />

      <div className="space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground tracking-tight uppercase">Signal History</h1>
            <p className="text-[11px] text-muted-foreground/60 font-semibold uppercase tracking-widest mt-0.5">
              All detected crossovers stored in database
            </p>
          </div>
          <button
            onClick={() => setExportOpen(true)}
            className="flex items-center gap-2 h-9 px-4 rounded-xl bg-[#0ecb81]/10 border border-[#0ecb81]/25 text-[#0ecb81] text-[11px] font-black uppercase tracking-wider hover:bg-[#0ecb81]/15 hover:shadow-[0_0_12px_rgba(14,203,129,0.2)] transition-all"
          >
            <Download size={13} />
            Export
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {statCards.map(({ icon: Icon, label, desc, value, color, border }) => (
            <div key={label} className={cn("rounded-xl border p-3.5 flex flex-col gap-2", border)}>
              {statsLoading ? (
                <><Skeleton className="h-6 w-12 rounded" /><Skeleton className="h-3 w-14 rounded" /><Skeleton className="h-2.5 w-20 rounded" /></>
              ) : (
                <>
                  <div className={cn("text-2xl font-black tabular-nums leading-none", color)}>{value}</div>
                  <div>
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <Icon size={10} className={cn("shrink-0", color)} />
                      <span className="text-[10px] font-black uppercase tracking-widest text-foreground/80">{label}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-medium leading-snug">{desc}</p>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="rounded-xl border border-white/[0.12] bg-background/60 backdrop-blur-sm p-4">
          <div className="flex items-center gap-2 mb-3">
            <SlidersHorizontal size={12} className="text-muted-foreground" />
            <span className="text-[11px] font-black text-foreground/70 uppercase tracking-widest">Filters</span>
            <span className="ml-auto text-[11px] font-bold text-muted-foreground">{filtered.length.toLocaleString()} results</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-foreground/60 uppercase tracking-widest">From</label>
              <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className={inputCls} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-foreground/60 uppercase tracking-widest">To</label>
              <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} className={inputCls} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-foreground/60 uppercase tracking-widest">Signal</label>
              <select value={signalType} onChange={e => setSignalType(e.target.value)} className={selectCls}>
                <option value="ALL">All Types</option>
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-foreground/60 uppercase tracking-widest">Timeframe</label>
              <select value={timeframe} onChange={e => setTimeframe(e.target.value)} className={selectCls}>
                <option value="ALL">All TFs</option>
                {["15m", "30m", "1h", "4h", "1d"].map(tf => (
                  <option key={tf} value={tf}>{tf.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-foreground/60 uppercase tracking-widest">Search</label>
              <div className="relative">
                <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
                  placeholder="Symbol or name..." className={cn(inputCls, "pl-8")} />
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-white/[0.12] bg-background/60 backdrop-blur-sm overflow-hidden">
          {tableLoading ? (
            <div className="p-4 space-y-1">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 py-3 border-b border-white/[0.06] last:border-0">
                  <Skeleton className="h-4 w-6 rounded shrink-0" />
                  <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                  <div className="flex flex-col gap-1.5 flex-1">
                    <Skeleton className="h-3.5 w-20 rounded" /><Skeleton className="h-3 w-14 rounded" />
                  </div>
                  <Skeleton className="h-5 w-12 rounded-full" />
                  <Skeleton className="h-3.5 w-16 rounded ml-auto" />
                  <Skeleton className="h-3.5 w-16 rounded hidden sm:block" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
              <Database size={36} />
              <p className="text-sm font-bold uppercase tracking-wider">No signals found</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/[0.10] bg-white/[0.04]">
                      {["#", "Date / Time", "Asset", "Signal", "TF", "Score", "Crossover Price", "24H %", "Volume"].map((h, i) => (
                        <th key={h} className={cn(
                          "px-4 py-3 text-[10px] font-black uppercase tracking-widest text-foreground/60",
                          i === 0 ? "text-center w-10" : i >= 6 ? "text-right" : "text-left",
                          i >= 7 ? "hidden md:table-cell" : "",
                          i === 8 ? "hidden lg:table-cell" : "",
                        )}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paginated.map((row, idx) => {
                      const isBuy = row.signal_type === "BUY";
                      const rowNum = (page - 1) * ITEMS_PER_PAGE + idx + 1;
                      const crossTime = row.crossover_timestamp || row.detected_at;
                      const dt = new Date(crossTime);
                      return (
                        <tr key={row.id} className="border-b border-white/[0.06] last:border-0 hover:bg-white/[0.04] transition-colors">
                          <td className="px-4 py-3 text-center text-[11px] text-muted-foreground font-bold">{rowNum}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-0.5">
                              <span className="text-[12px] font-bold text-foreground tabular-nums">
                                {dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" })}
                              </span>
                              <span className="text-[11px] text-muted-foreground font-semibold tabular-nums">
                                {dt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              {row.image ? (
                                <img src={row.image} alt={row.symbol} className="w-7 h-7 rounded-full bg-muted shrink-0" />
                              ) : (
                                <div className="w-7 h-7 rounded-full bg-white/[0.08] border border-white/[0.12] flex items-center justify-center shrink-0">
                                  <span className="text-[9px] font-black text-muted-foreground">{row.symbol?.slice(0, 2)}</span>
                                </div>
                              )}
                              <div>
                                <div className="text-[13px] font-black text-foreground">{row.symbol}</div>
                                <div className="text-[10px] text-muted-foreground font-medium truncate max-w-[90px]">{row.name}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={cn(
                              "inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider",
                              isBuy ? "bg-[#0ecb81]/20 text-[#0ecb81]" : "bg-[#f6465d]/20 text-[#f6465d]"
                            )}>
                              {row.signal_type}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-[11px] font-black text-foreground/80 uppercase bg-white/[0.08] border border-white/[0.12] rounded px-2 py-0.5">
                              {row.timeframe}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={cn(
                              "text-[14px] font-black tabular-nums",
                              row.score >= 80 ? "text-[#0ecb81]" : row.score >= 65 ? "text-orange-400" : "text-foreground/70"
                            )}>
                              {row.score}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className="text-[13px] font-bold text-foreground tabular-nums">{fmt(row.entry_price || row.current_price || row.price)}</span>
                          </td>
                          <td className="px-4 py-3 text-right hidden md:table-cell">
                            <span className={cn("text-[13px] font-bold tabular-nums", (row.change_24h ?? 0) >= 0 ? "text-[#0ecb81]" : "text-[#f6465d]")}>
                              {(row.change_24h ?? 0) >= 0 ? "▲" : "▼"} {Math.abs(row.change_24h ?? 0).toFixed(2)}%
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right hidden lg:table-cell">
                            <span className="text-[12px] font-bold text-muted-foreground tabular-nums">
                              ${(row.volume_24h / 1e6).toFixed(1)}M
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between px-5 py-3 border-t border-white/[0.10]">
                <span className="text-[11px] font-bold text-muted-foreground">
                  {((page - 1) * ITEMS_PER_PAGE + 1).toLocaleString()}–{Math.min(page * ITEMS_PER_PAGE, filtered.length).toLocaleString()} of {filtered.length.toLocaleString()}
                </span>
                <div className="flex items-center gap-1">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="h-8 w-8 flex items-center justify-center rounded-lg border border-white/[0.12] text-muted-foreground hover:text-foreground hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed transition-all">
                    <ChevronLeft size={14} />
                  </button>
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let p = i + 1;
                    if (totalPages > 5 && page > 3) { p = page - 3 + i; if (p > totalPages) p = totalPages - (4 - i); }
                    return (
                      <button key={p} onClick={() => setPage(p)}
                        className={cn(
                          "h-8 w-8 flex items-center justify-center rounded-lg text-[11px] font-black transition-all",
                          page === p
                            ? "bg-[#0ecb81]/20 text-[#0ecb81] border border-[#0ecb81]/40"
                            : "text-muted-foreground hover:text-foreground hover:bg-white/[0.06]"
                        )}>
                        {p}
                      </button>
                    );
                  })}
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                    className="h-8 w-8 flex items-center justify-center rounded-lg border border-white/[0.12] text-muted-foreground hover:text-foreground hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed transition-all">
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
