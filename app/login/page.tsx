"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Zap, TrendingUp, ShieldCheck, Activity, BarChart2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// ── Chart geometry ──────────────────────────────────────
const CW = 700, CH = 220, PX = 24, PY = 20;
const N = 20;
const SLOT = (CW - PX * 2) / N;
const BW = 14;

const P_MIN = 98, P_MAX = 170;
const py = (p: number) => PY + ((P_MAX - p) / (P_MAX - P_MIN)) * (CH - PY * 2);
const cx = (i: number) => PX + SLOT * i + SLOT / 2;

const closes = [158,152,145,138,130,122,115,110,107,108,112,118,124,130,136,141,146,150,154,158];
const opens  = [164,158,152,145,138,130,122,115,110,107,108,112,118,124,130,136,141,146,150,154];
const highs  = [166,160,153,148,142,135,127,122,115,114,117,121,127,133,139,144,149,153,157,162];
const lows   = [154,146,140,133,125,118,110,105,103,104,107,113,119,125,131,136,141,145,149,154];
const ema7v  = [156,148,139,130,121,113,107,103,101,102,106,112,118,125,131,136,140,144,148,152];
const ema99v = [155,153,150,146,142,137,132,127,122,118,115,113,112,112,113,115,117,119,122,125];

// Smooth bezier path helper
const mkSmooth = (vals: number[]) => {
  let d = `M${cx(0).toFixed(1)},${py(vals[0]).toFixed(1)}`;
  for (let i = 1; i < vals.length; i++) {
    const x0 = cx(i - 1), y0 = py(vals[i - 1]);
    const x1 = cx(i),     y1 = py(vals[i]);
    const cpx = (x0 + x1) / 2;
    d += ` C${cpx.toFixed(1)},${y0.toFixed(1)} ${cpx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }
  return d;
};

const ema7Path  = mkSmooth(ema7v);
const ema99Path = mkSmooth(ema99v);

// Crossover at index 11
const CROSS_X = cx(11);
const CROSS_Y = py(112);

// ── Ticker strip data ───────────────────────────────────
const TICKERS = [
  { sym: "BTC", p: "84,312", chg: "+2.41%", up: true },
  { sym: "ETH", p: "2,187",  chg: "+1.87%", up: true },
  { sym: "SOL", p: "138.4",  chg: "-0.62%", up: false },
  { sym: "BNB", p: "602.1",  chg: "+0.93%", up: true },
  { sym: "XRP", p: "0.5812", chg: "+3.21%", up: true },
  { sym: "ADA", p: "0.4423", chg: "-1.14%", up: false },
  { sym: "DOGE",p: "0.1782", chg: "+4.55%", up: true },
  { sym: "AVAX", p: "28.73", chg: "+1.22%", up: true },
];

const features = [
  { icon: TrendingUp,  label: "EMA 7×99 Crossover Scanner", sub: "500+ futures pairs",        color: "#0ecb81" },
  { icon: Activity,    label: "Multi-Timeframe Analysis",   sub: "15m · 30m · 1h · 4h · 1d", color: "#00b4d8" },
  { icon: ShieldCheck, label: "Real-Time Signal Alerts",    sub: "Per-page audio + push",     color: "#7c3aed" },
  { icon: BarChart2,   label: "Advanced Algo Terminal",     sub: "Multi-exchange live data",   color: "#f6a723" },
];


// ── Particle type ───────────────────────────────────────
interface Particle { id: number; x: number; y: number; size: number; dur: number; delay: number; }

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername]   = useState("");
  const [password, setPassword]   = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress]   = useState(0);
  const [error, setError]         = useState("");
  const [showPass, setShowPass]   = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [mounted, setMounted]     = useState(false);

  const VALID_USER = "admin123";
  const VALID_PASS = "redsand@2026";

  useEffect(() => {
    setMounted(true);
    if (localStorage.getItem("coinpree_auth") === "true") {
      router.push("/futures");
    }
    // Generate particles client-side only
    setParticles(
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 2.5 + 1,
        dur: Math.random() * 8 + 6,
        delay: Math.random() * 5,
      }))
    );
  }, [router]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (username === VALID_USER && password === VALID_PASS) {
      setIsLoading(true);
      let cur = 0;
      const iv = setInterval(() => {
        cur += Math.floor(Math.random() * 18) + 6;
        if (cur > 100) cur = 100;
        setProgress(cur);
        if (cur === 100) {
          clearInterval(iv);
          localStorage.setItem("coinpree_auth", "true");
          setTimeout(() => router.push("/futures"), 400);
        }
      }, 55);
    } else {
      setError("Invalid credentials. Access denied.");
    }
  };

  return (
    <div className="min-h-screen bg-[#050709] flex overflow-hidden">

      {/* ════════════════════════════════════════
          LEFT PANEL
      ════════════════════════════════════════ */}
      <div className="hidden lg:flex flex-col justify-between w-[54%] relative px-14 py-11 overflow-hidden select-none">

        {/* ── Grid background ── */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: "linear-gradient(#0ecb81 1px,transparent 1px),linear-gradient(90deg,#0ecb81 1px,transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* ── Glow blobs (CSS animated) ── */}
        <div className="absolute top-[-8%] left-[-4%] w-[520px] h-[520px] rounded-full bg-[#0ecb81]/6 blur-[130px] pointer-events-none animate-[blob1_9s_ease-in-out_infinite]" />
        <div className="absolute bottom-[-12%] right-[-8%] w-[420px] h-[420px] rounded-full bg-[#00b4d8]/5 blur-[110px] pointer-events-none animate-[blob2_11s_ease-in-out_infinite]" />
        <div className="absolute top-[40%] right-[10%] w-[260px] h-[260px] rounded-full bg-[#7c3aed]/4 blur-[90px] pointer-events-none animate-[blob3_13s_ease-in-out_infinite]" />

        {/* ── Floating particles ── */}
        {mounted && particles.map(p => (
          <div
            key={p.id}
            className="absolute rounded-full bg-[#0ecb81]/30 pointer-events-none"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.size,
              animation: `float ${p.dur}s ease-in-out ${p.delay}s infinite alternate`,
            }}
          />
        ))}

        {/* ── Logo ── */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-3 relative z-10"
        >
          <div className="w-10 h-10 rounded-xl bg-black border border-[#0ecb81]/30 flex items-center justify-center shadow-[0_0_16px_rgba(14,203,129,0.18)]">
            <Zap className="w-5 h-5 text-[#0ecb81]" />
          </div>
          <div>
            <span className="text-white font-black text-xl tracking-tight">
              COIN<span className="text-[#0ecb81]">PREE</span>
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[9px] font-bold text-white/40 uppercase tracking-[0.18em]">Algo Terminal</span>
              <span className="text-[8px] font-black text-[#0ecb81] border border-[#0ecb81]/30 rounded-full px-1.5 py-[1px] uppercase tracking-widest bg-[#0ecb81]/8">v2.0</span>
            </div>
          </div>
        </motion.div>

        {/* ── Headline + chart ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18, duration: 0.6 }}
          className="relative z-10 space-y-5"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-[#0ecb81]/10 border border-[#0ecb81]/25 rounded-full px-3.5 py-1.5">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0ecb81] opacity-60" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#0ecb81]" />
            </span>
            <span className="text-[10px] font-bold text-[#0ecb81] uppercase tracking-[0.15em]">Live — EMA Crossover Detection</span>
          </div>

          <h1 className="text-[42px] font-black text-white leading-[1.08] tracking-tight">
            Trade Smarter<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0ecb81] via-[#00d4aa] to-[#00b4d8]">
              With Precision
            </span>
          </h1>

          {/* ── EMA Crossover Chart ── */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="relative rounded-2xl border border-[#1e2d3a] bg-[#080c10]/90 backdrop-blur-sm overflow-hidden shadow-[0_0_40px_rgba(14,203,129,0.06)]"
          >
            {/* Chart header */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-[#1a2830]">
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-black text-white">BTCUSDT</span>
                <span className="text-[10px] font-bold text-white/30 uppercase">· 1H</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-[2px] bg-[#0ecb81] rounded inline-block shadow-[0_0_4px_#0ecb81]" />
                  <span className="text-[9px] text-[#0ecb81] font-black tracking-wide">EMA 7</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-[2px] bg-[#f6a723] rounded inline-block" />
                  <span className="text-[9px] text-[#f6a723] font-black tracking-wide">EMA 99</span>
                </div>
              </div>
            </div>

            {/* SVG Chart — fixed aspect ratio so circles stay round */}
            <div className="w-full" style={{ aspectRatio: `${CW}/${CH}` }}>
            <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full h-full">
              <defs>
                <linearGradient id="ema7fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor="#0ecb81" stopOpacity="0.20" />
                  <stop offset="75%"  stopColor="#0ecb81" stopOpacity="0.04" />
                  <stop offset="100%" stopColor="#0ecb81" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor="#0ecb81" stopOpacity="0" />
                  <stop offset="45%"  stopColor="#0ecb81" stopOpacity="0.6" />
                  <stop offset="55%"  stopColor="#0ecb81" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#0ecb81" stopOpacity="0" />
                </linearGradient>
                <filter id="lineGlow" x="-10%" y="-80%" width="120%" height="260%">
                  <feGaussianBlur stdDeviation="2" result="b" />
                  <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
                <filter id="dotGlow" x="-150%" y="-150%" width="400%" height="400%">
                  <feGaussianBlur stdDeviation="4" result="b" />
                  <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
                <clipPath id="chartClip">
                  <rect x={PX} y={PY} width={CW - PX * 2} height={CH - PY * 2} />
                </clipPath>
              </defs>

              {/* Grid */}
              {[0.25, 0.5, 0.75].map(t => (
                <line key={t}
                  x1={PX} y1={PY + t * (CH - PY * 2)} x2={CW - PX} y2={PY + t * (CH - PY * 2)}
                  stroke="#fff" strokeOpacity="0.05" strokeWidth="1" strokeDasharray="5,8" />
              ))}
              {[0.25, 0.5, 0.75].map(t => (
                <line key={t}
                  x1={PX + t * (CW - PX * 2)} y1={PY} x2={PX + t * (CW - PX * 2)} y2={CH - PY}
                  stroke="#fff" strokeOpacity="0.03" strokeWidth="1" />
              ))}

              {/* EMA7 area fill */}
              <g clipPath="url(#chartClip)">
                <motion.path
                  d={`${ema7Path} L${cx(N-1).toFixed(1)},${(CH-PY).toFixed(1)} L${cx(0).toFixed(1)},${(CH-PY).toFixed(1)} Z`}
                  fill="url(#ema7fill)"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  transition={{ delay: 1.4, duration: 1 }}
                />
              </g>

              {/* Candles */}
              <g clipPath="url(#chartClip)">
                {closes.map((c, i) => {
                  const bull = c >= opens[i];
                  const col  = bull ? "#0ecb81" : "#f6465d";
                  const bTop = py(Math.max(c, opens[i]));
                  const bBot = py(Math.min(c, opens[i]));
                  const bH   = Math.max(bBot - bTop, 2);
                  const midY = (bTop + bBot) / 2;
                  return (
                    <motion.g key={i}
                      initial={{ opacity: 0, scaleY: 0 }}
                      animate={{ opacity: 1, scaleY: 1 }}
                      transition={{ delay: 0.2 + i * 0.04, duration: 0.3, ease: "backOut" }}
                      style={{ transformOrigin: `${cx(i)}px ${midY}px` }}
                    >
                      <line x1={cx(i)} y1={py(highs[i])} x2={cx(i)} y2={py(lows[i])}
                        stroke={col} strokeWidth="1.5" strokeOpacity="0.45" />
                      <rect x={cx(i) - BW/2} y={bTop} width={BW} height={bH}
                        fill={col} fillOpacity={bull ? 0.9 : 0.75} rx="2" />
                    </motion.g>
                  );
                })}
              </g>

              {/* EMA 99 */}
              <g clipPath="url(#chartClip)">
                <motion.path d={ema99Path} fill="none"
                  stroke="#f6a723" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.9"
                  initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 2, ease: "easeInOut", delay: 0.4 }} />
              </g>

              {/* EMA 7 glow + line */}
              <g clipPath="url(#chartClip)">
                {/* soft glow layer */}
                <motion.path d={ema7Path} fill="none"
                  stroke="#0ecb81" strokeWidth="6" strokeLinecap="round" strokeOpacity="0.12"
                  initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 2, ease: "easeInOut", delay: 0.6 }} />
                {/* sharp line */}
                <motion.path d={ema7Path} fill="none"
                  stroke="#0ecb81" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 2, ease: "easeInOut", delay: 0.6 }} />
              </g>

              {/* Crossover */}
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.3, duration: 0.4 }}>
                {/* vertical dash */}
                <line x1={CROSS_X} y1={PY} x2={CROSS_X} y2={CH - PY}
                  stroke="#0ecb81" strokeWidth="1" strokeDasharray="5,5" strokeOpacity="0.3" />
                {/* outer pulse — pure CSS animation so it works */}
                <circle cx={CROSS_X} cy={CROSS_Y} r="18" fill="#0ecb81" fillOpacity="0.06"
                  className="animate-ping" style={{ animationDuration: "2.5s" }} />
                {/* mid ring */}
                <circle cx={CROSS_X} cy={CROSS_Y} r="10"
                  fill="#0ecb81" fillOpacity="0.10" stroke="#0ecb81" strokeWidth="1.5" strokeOpacity="0.4" />
                {/* core */}
                <circle cx={CROSS_X} cy={CROSS_Y} r="5" fill="#0ecb81" />

                {/* BUY label */}
                <motion.g
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 2.7, duration: 0.35, type: "spring", stiffness: 220 }}
                >
                  <rect x={CROSS_X - 30} y={CROSS_Y - 40} width="60" height="20" rx="6" fill="#0ecb81" />
                  <text x={CROSS_X} y={CROSS_Y - 25.5}
                    textAnchor="middle" fill="#041a0e" fontSize="10" fontWeight="900" letterSpacing="0.5">
                    ⚡ BUY
                  </text>
                </motion.g>
              </motion.g>

              {/* Scan line */}
              <motion.rect y={PY} width="1" height={CH - PY * 2} fill="url(#scanGrad)"
                initial={{ x: PX }} animate={{ x: CW - PX }}
                transition={{ duration: 4, ease: "linear", repeat: Infinity, repeatDelay: 5, delay: 2 }}
                opacity="0.55" />
            </svg>
            </div>

            {/* Chart footer stats */}
            <div className="flex items-center gap-4 px-4 py-2.5 border-t border-[#1e2d3a] bg-[#0a0f14]/60">
              <div className="flex items-center gap-1.5">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0ecb81] opacity-60" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#0ecb81]" />
                </span>
                <span className="text-[9px] font-black text-[#0ecb81] uppercase tracking-wider">Golden Cross Detected</span>
              </div>
              <span className="text-[9px] text-white/30 font-mono">candlesAgo: 0</span>
              <div className="ml-auto flex items-center gap-1.5">
                <span className="text-[9px] text-white/30 font-mono">score:</span>
                <span className="text-[10px] font-black text-[#0ecb81]">94</span>
              </div>
            </div>
          </motion.div>

          {/* ── Feature cards ── */}
          <div className="grid grid-cols-2 gap-2.5">
            {features.map(({ icon: Icon, label, sub, color }, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.08 }}
                className="group relative bg-[#0d1117]/80 border border-[#1e2832] rounded-xl p-3.5 hover:border-[#1e2832]/80 transition-all hover:bg-[#0d1117] overflow-hidden"
                style={{ "--c": color } as React.CSSProperties}
              >
                {/* Corner glow on hover */}
                <div className="absolute top-0 right-0 w-16 h-16 rounded-full blur-2xl opacity-0 group-hover:opacity-20 transition-opacity pointer-events-none"
                  style={{ background: color, transform: "translate(30%, -30%)" }} />
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border"
                    style={{ background: `${color}14`, borderColor: `${color}30` }}>
                    <Icon className="w-4 h-4" style={{ color }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[12px] font-black text-white leading-tight">{label}</p>
                    <p className="text-[10px] text-white/40 mt-0.5 leading-tight">{sub}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* ── Ticker strip ── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.0 }}
          className="relative z-10 overflow-hidden rounded-xl border border-[#1e2d3a] bg-[#080c10]/70"
        >
          <div className="flex gap-0 animate-[ticker_22s_linear_infinite]" style={{ width: "max-content" }}>
            {[...TICKERS, ...TICKERS].map((t, i) => (
              <div key={i} className="flex items-center gap-2 px-5 py-2 border-r border-[#1e2d3a]">
                <span className="text-[10px] font-black text-white/70">{t.sym}</span>
                <span className="text-[10px] font-mono text-white/50">${t.p}</span>
                <span className={`text-[10px] font-black ${t.up ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>{t.chg}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* ════════════════════════════════════════
          RIGHT PANEL — Login form
      ════════════════════════════════════════ */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 relative min-h-screen lg:min-h-0">
        {/* Glow behind form */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full bg-[#0ecb81]/4 blur-[150px] pointer-events-none" />
        {/* Mobile-only grid bg */}
        <div className="absolute inset-0 lg:hidden opacity-[0.025]" style={{ backgroundImage: "linear-gradient(#0ecb81 1px,transparent 1px),linear-gradient(90deg,#0ecb81 1px,transparent 1px)", backgroundSize: "40px 40px" }} />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="relative z-10 w-full max-w-[400px]"
        >
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-2 mb-8 justify-center">
            <div className="w-9 h-9 rounded-xl bg-black border border-[#0ecb81]/30 flex items-center justify-center shadow-[0_0_14px_rgba(14,203,129,0.2)]">
              <Zap className="w-4 h-4 text-[#0ecb81]" />
            </div>
            <span className="text-white font-black text-lg tracking-tight">COIN<span className="text-[#0ecb81]">PREE</span></span>
            <span className="text-[9px] font-bold text-[#0ecb81]/70 border border-[#0ecb81]/25 rounded-full px-1.5 py-0.5 uppercase tracking-widest bg-[#0ecb81]/8">v2.0</span>
          </div>

          {/* Form card */}
          <div className="relative bg-[#080c10]/80 border border-[#1e2d3a] rounded-2xl p-6 sm:p-8 backdrop-blur-sm shadow-[0_0_60px_rgba(0,0,0,0.4)]">
            {/* Top glow line */}
            <div className="absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-[#0ecb81]/30 to-transparent rounded-full" />

          {/* Heading */}
          <div className="mb-6">
            <h2 className="text-[26px] font-black text-white tracking-tight">Welcome back</h2>
            <p className="text-[13px] text-white/40 mt-1 font-medium">Sign in to access your terminal</p>
          </div>

          {/* ── Form / Loading ── */}
          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center py-14 space-y-7"
              >
                {/* Circular progress with glow */}
                <div className="relative w-[88px] h-[88px]">
                  {/* Glow */}
                  <div className="absolute inset-0 rounded-full bg-[#0ecb81]/10 blur-xl" />
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 88 88">
                    <circle cx="44" cy="44" r="38" fill="none" stroke="#111a22" strokeWidth="5" />
                    <motion.circle
                      cx="44" cy="44" r="38"
                      fill="none" stroke="#0ecb81" strokeWidth="5" strokeLinecap="round"
                      strokeDasharray="238.8"
                      initial={{ strokeDashoffset: 238.8 }}
                      animate={{ strokeDashoffset: 238.8 - (238.8 * progress) / 100 }}
                      transition={{ duration: 0.1 }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[18px] font-black text-white leading-none">{progress}</span>
                    <span className="text-[8px] text-[#0ecb81] font-bold">%</span>
                  </div>
                </div>

                <div className="text-center space-y-1.5">
                  <p className="text-[12px] font-bold text-white tracking-[0.2em] uppercase">Authenticating</p>
                  <p className="text-[10px] text-[#3a4a5a] uppercase tracking-widest">Establishing Secure Session…</p>
                </div>

                {/* Segmented progress bar */}
                <div className="w-full space-y-1.5">
                  <div className="w-full h-1 bg-[#111a22] rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-[#0ecb81] to-[#00b4d8]"
                      initial={{ width: "0%" }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.1 }}
                    />
                  </div>
                  <div className="flex justify-between">
                    {["Auth", "Keys", "Data", "Ready"].map((s, i) => (
                      <span key={i} className={`text-[8px] font-bold uppercase tracking-wider transition-colors ${progress >= (i + 1) * 25 ? "text-[#0ecb81]" : "text-[#1a2830]"}`}>{s}</span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onSubmit={handleLogin}
                className="space-y-4"
              >
                {/* Operator ID */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-white/50 uppercase tracking-[0.12em]">Operator ID</label>
                  <input
                    type="text"
                    placeholder="Enter your operator ID"
                    value={username}
                    onChange={e => { setUsername(e.target.value); setError(""); }}
                    required
                    className="w-full h-11 px-4 bg-[#0a0f14] border border-[#1e2d3a] rounded-xl text-white text-[13px] placeholder:text-white/20 focus:outline-none focus:border-[#0ecb81]/50 focus:shadow-[0_0_0_3px_rgba(14,203,129,0.08)] transition-all"
                  />
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-white/50 uppercase tracking-[0.12em]">Password</label>
                  <div className="relative">
                    <input
                      type={showPass ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={e => { setPassword(e.target.value); setError(""); }}
                      required
                      className="w-full h-11 px-4 pr-11 bg-[#0a0f14] border border-[#1e2d3a] rounded-xl text-white text-[13px] placeholder:text-white/20 focus:outline-none focus:border-[#0ecb81]/50 focus:shadow-[0_0_0_3px_rgba(14,203,129,0.08)] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/60 transition-colors"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Error */}
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center gap-2 bg-red-500/8 border border-red-500/20 rounded-xl px-3 py-2.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                      <span className="text-[12px] font-semibold text-red-400">{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit */}
                <div className="relative mt-2">
                  <button
                    type="submit"
                    className="relative w-full h-12 bg-gradient-to-r from-[#0ecb81] to-[#00b4d8] hover:opacity-90 active:scale-[0.98] text-[#050709] font-black text-[13px] rounded-xl transition-all tracking-wide overflow-hidden group shadow-[0_0_24px_rgba(14,203,129,0.25)]"
                  >
                    <span className="absolute inset-0 -skew-x-12 translate-x-[-150%] group-hover:translate-x-[200%] transition-transform duration-700 bg-white/20 w-1/2" />
                    Access Terminal
                  </button>
                </div>

                {/* Divider */}
                <div className="flex items-center gap-3 py-0.5">
                  <div className="flex-1 h-px bg-[#1e2d3a]" />
                  <span className="text-[9px] font-bold text-white/20 uppercase tracking-widest">or</span>
                  <div className="flex-1 h-px bg-[#1e2d3a]" />
                </div>

                {/* Google */}
                <button
                  type="button"
                  className="w-full h-11 bg-transparent border border-[#1e2d3a] hover:border-[#2a3d4f] hover:bg-[#0d1117] text-white/70 hover:text-white rounded-xl text-[13px] font-semibold flex items-center justify-center gap-2.5 transition-all"
                >
                  <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-4 h-4" alt="Google" />
                  Continue with Google
                </button>

                <p className="text-center text-[11px] text-white/25 pt-0.5">
                  No account?{" "}
                  <a href="/signup" className="text-[#0ecb81] hover:underline font-semibold">Request access</a>
                </p>
              </motion.form>
            )}
          </AnimatePresence>
          </div>{/* end form card */}
        </motion.div>
      </div>

      {/* ── Global CSS keyframes ── */}
      <style jsx global>{`
        @keyframes blob1 {
          0%,100% { transform: translate(0,0) scale(1); }
          50%      { transform: translate(30px,20px) scale(1.08); }
        }
        @keyframes blob2 {
          0%,100% { transform: translate(0,0) scale(1); }
          50%      { transform: translate(-25px,-30px) scale(1.06); }
        }
        @keyframes blob3 {
          0%,100% { transform: translate(0,0) scale(1); }
          50%      { transform: translate(20px,25px) scale(1.1); }
        }
        @keyframes float {
          0%   { transform: translateY(0px) translateX(0px); opacity: 0.3; }
          100% { transform: translateY(-18px) translateX(8px); opacity: 0.8; }
        }
        @keyframes ticker {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
