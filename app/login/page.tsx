"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Zap, TrendingUp, ShieldCheck, Activity, BarChart2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// ── Chart geometry ──────────────────────────────────────
const CW = 480, CH = 200, PX = 20, PY = 15;
const N = 20;
const SLOT = (CW - PX * 2) / N; // 22px per candle slot
const BW = 11;                   // candle body width

const P_MIN = 100, P_MAX = 168;
const py = (p: number) => PY + ((P_MAX - p) / (P_MAX - P_MIN)) * (CH - PY * 2);
const cx = (i: number) => PX + SLOT * i + SLOT / 2;

const closes = [158,152,145,138,130,122,115,110,107,108,112,118,124,130,136,141,146,150,154,158];
const opens  = [164,158,152,145,138,130,122,115,110,107,108,112,118,124,130,136,141,146,150,154];
const highs  = [166,160,153,148,142,135,127,122,115,114,117,121,127,133,139,144,149,153,157,162];
const lows   = [154,146,140,133,125,118,110,105,103,104,107,113,119,125,131,136,141,145,149,154];
const ema7v  = [156,148,139,130,121,113,107,103,101,102,106,112,118,125,131,136,140,144,148,152];
const ema99v = [155,153,150,146,142,137,132,127,122,118,115,113,112,112,113,115,117,119,122,125];

const mkPath = (vals: number[]) =>
  vals.map((v, i) => `${i === 0 ? "M" : "L"}${cx(i).toFixed(1)},${py(v).toFixed(1)}`).join(" ");

const ema7Path  = mkPath(ema7v);
const ema99Path = mkPath(ema99v);

// Crossover at i=11→12: ema7 crosses above ema99
const CROSS_X = 276;
const CROSS_Y = 153;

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
  { icon: TrendingUp,  label: "EMA 7×99 Crossover Scanner", sub: "500+ futures pairs" },
  { icon: Activity,    label: "Multi-Timeframe Analysis",   sub: "15m · 30m · 1h · 4h · 1d" },
  { icon: ShieldCheck, label: "Real-Time Signal Alerts",    sub: "Per-page audio + push" },
  { icon: BarChart2,   label: "Advanced Algo Terminal",     sub: "Multi-exchange live data" },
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
      router.push("/exchange-futures");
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
          setTimeout(() => router.push("/exchange-futures"), 400);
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
          <div className="w-9 h-9 rounded-lg bg-[#0ecb81]/10 border border-[#0ecb81]/25 flex items-center justify-center">
            <Zap className="w-5 h-5 text-[#0ecb81]" />
          </div>
          <span className="text-white font-black text-xl tracking-tight">
            COIN<span className="text-[#0ecb81]">PREE</span>
          </span>
          <span className="ml-1 text-[9px] font-bold text-[#0ecb81]/60 border border-[#0ecb81]/20 rounded px-1.5 py-0.5 uppercase tracking-widest">
            Algo Terminal
          </span>
        </motion.div>

        {/* ── Headline + chart ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18, duration: 0.6 }}
          className="relative z-10 space-y-5"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-[#0ecb81]/8 border border-[#0ecb81]/18 rounded-full px-3 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0ecb81] animate-pulse" />
            <span className="text-[10px] font-bold text-[#0ecb81] uppercase tracking-[0.15em]">Live — EMA Crossover Detection</span>
          </div>

          <h1 className="text-[40px] font-black text-white leading-[1.1] tracking-tight">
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
            className="relative rounded-xl border border-[#1a2830] bg-[#080c10]/80 backdrop-blur-sm overflow-hidden"
          >
            {/* Chart header */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-[#1a2830]">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-white/60">BTCUSDT</span>
                <span className="text-[10px] font-bold text-[#2a3a4a] uppercase">· 1H</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#0ecb81] rounded inline-block" />
                  <span className="text-[9px] text-[#0ecb81] font-bold">EMA 7</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#f6a723] rounded inline-block" />
                  <span className="text-[9px] text-[#f6a723] font-bold">EMA 99</span>
                </div>
              </div>
            </div>

            {/* SVG Chart */}
            <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full h-[160px]" preserveAspectRatio="none">
              <defs>
                {/* EMA7 gradient fill */}
                <linearGradient id="ema7fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0ecb81" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#0ecb81" stopOpacity="0" />
                </linearGradient>
                {/* Scan line gradient */}
                <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0ecb81" stopOpacity="0" />
                  <stop offset="50%" stopColor="#0ecb81" stopOpacity="0.5" />
                  <stop offset="100%" stopColor="#0ecb81" stopOpacity="0" />
                </linearGradient>
                <clipPath id="chartClip">
                  <rect x={PX} y={PY} width={CW - PX * 2} height={CH - PY * 2} />
                </clipPath>
              </defs>

              {/* Grid lines */}
              {[0.25, 0.5, 0.75].map(t => (
                <line key={t}
                  x1={PX} y1={PY + t * (CH - PY * 2)}
                  x2={CW - PX} y2={PY + t * (CH - PY * 2)}
                  stroke="#1a2830" strokeWidth="0.5" strokeDasharray="3,3"
                />
              ))}

              {/* Candlesticks */}
              <g clipPath="url(#chartClip)">
                {closes.map((c, i) => {
                  const isBull = c >= opens[i];
                  const col = isBull ? "#0ecb81" : "#f6465d";
                  const bodyTop = py(Math.max(c, opens[i]));
                  const bodyBot = py(Math.min(c, opens[i]));
                  const bodyH = Math.max(bodyBot - bodyTop, 1);
                  return (
                    <motion.g
                      key={i}
                      initial={{ scaleY: 0, opacity: 0 }}
                      animate={{ scaleY: 1, opacity: 1 }}
                      transition={{ delay: 0.5 + i * 0.04, duration: 0.3 }}
                      style={{ transformOrigin: `${cx(i)}px ${py(closes[i])}px` }}
                    >
                      {/* Wick */}
                      <line x1={cx(i)} y1={py(highs[i])} x2={cx(i)} y2={py(lows[i])}
                        stroke={col} strokeWidth="1" opacity="0.7" />
                      {/* Body */}
                      <rect x={cx(i) - BW / 2} y={bodyTop} width={BW} height={bodyH}
                        fill={isBull ? col : col} opacity={isBull ? "0.8" : "0.7"} rx="1" />
                    </motion.g>
                  );
                })}
              </g>

              {/* EMA 99 area + line */}
              <g clipPath="url(#chartClip)">
                <motion.path
                  d={ema99Path}
                  fill="none"
                  stroke="#f6a723"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.8 }}
                  transition={{ duration: 1.8, ease: "easeInOut", delay: 0.6 }}
                />
              </g>

              {/* EMA 7 fill area */}
              <g clipPath="url(#chartClip)">
                <motion.path
                  d={`${ema7Path} L${cx(N - 1)},${CH} L${cx(0)},${CH} Z`}
                  fill="url(#ema7fill)"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 1.5, delay: 1.2 }}
                />
                {/* EMA 7 line */}
                <motion.path
                  d={ema7Path}
                  fill="none"
                  stroke="#0ecb81"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 1.8, ease: "easeInOut", delay: 0.8 }}
                />
              </g>

              {/* ── Crossover signal indicator ── */}
              <motion.g
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 2.4, duration: 0.4, type: "spring" }}
                style={{ transformOrigin: `${CROSS_X}px ${CROSS_Y}px` }}
              >
                {/* Vertical dashed marker */}
                <line x1={CROSS_X} y1={PY} x2={CROSS_X} y2={CH - PY}
                  stroke="#0ecb81" strokeWidth="0.8" strokeDasharray="3,3" opacity="0.4" />

                {/* Outer pulse ring (CSS animated) */}
                <circle cx={CROSS_X} cy={CROSS_Y} r="14"
                  fill="none" stroke="#0ecb81" strokeWidth="1" opacity="0.2"
                  className="animate-[ping_2s_ease-out_infinite]"
                />
                {/* Mid ring */}
                <circle cx={CROSS_X} cy={CROSS_Y} r="8"
                  fill="none" stroke="#0ecb81" strokeWidth="1" opacity="0.4" />
                {/* Core dot */}
                <circle cx={CROSS_X} cy={CROSS_Y} r="4"
                  fill="#0ecb81" opacity="0.9" />

                {/* BUY badge */}
                <motion.g
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 2.7, duration: 0.3 }}
                >
                  <rect x={CROSS_X - 22} y={CROSS_Y - 32} width="44" height="16"
                    fill="#0ecb81" rx="4" />
                  <text x={CROSS_X} y={CROSS_Y - 21}
                    fill="#050709" fontSize="8" fontWeight="900"
                    textAnchor="middle" fontFamily="monospace">
                    ⚡ BUY
                  </text>
                </motion.g>
              </motion.g>

              {/* ── Animated scan line ── */}
              <motion.rect
                x={PX} y={PY} width="2" height={CH - PY * 2}
                fill="url(#scanGrad)"
                initial={{ x: PX }}
                animate={{ x: CW - PX - 2 }}
                transition={{ duration: 4, ease: "linear", repeat: Infinity, repeatDelay: 3, delay: 1 }}
                opacity="0.6"
              />
            </svg>

            {/* Chart footer stats */}
            <div className="flex items-center gap-4 px-4 py-2 border-t border-[#1a2830]">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0ecb81] animate-pulse" />
                <span className="text-[9px] font-bold text-[#0ecb81] uppercase tracking-wider">Golden Cross Detected</span>
              </div>
              <span className="text-[9px] text-[#2a3a4a] font-mono">candlesAgo: 0</span>
              <span className="text-[9px] text-[#2a3a4a] font-mono ml-auto">score: 94</span>
            </div>
          </motion.div>

          {/* ── Feature list ── */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            {features.map(({ icon: Icon, label, sub }, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.07 }}
                className="flex items-center gap-2.5 group"
              >
                <div className="w-7 h-7 rounded-lg bg-[#0d1117] border border-[#1e2832] flex items-center justify-center flex-shrink-0 group-hover:border-[#0ecb81]/30 transition-colors">
                  <Icon className="w-3.5 h-3.5 text-[#0ecb81]" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-white/70 leading-tight">{label}</p>
                  <p className="text-[9px] text-[#2a3a4a]">{sub}</p>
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
          className="relative z-10 overflow-hidden rounded-lg border border-[#1a2830] bg-[#080c10]/60"
        >
          <div className="flex gap-0 animate-[ticker_22s_linear_infinite]" style={{ width: "max-content" }}>
            {[...TICKERS, ...TICKERS].map((t, i) => (
              <div key={i} className="flex items-center gap-1.5 px-4 py-1.5 border-r border-[#1a2830]">
                <span className="text-[10px] font-black text-white/50">{t.sym}</span>
                <span className="text-[10px] font-mono text-white/40">${t.p}</span>
                <span className={`text-[10px] font-bold ${t.up ? "text-[#0ecb81]" : "text-[#f6465d]"}`}>{t.chg}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* ════════════════════════════════════════
          RIGHT PANEL — Login form
      ════════════════════════════════════════ */}
      <div className="flex-1 flex items-center justify-center p-6 relative">
        {/* Glow behind form */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full bg-[#0ecb81]/4 blur-[150px] pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="relative z-10 w-full max-w-[400px]"
        >
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-2 mb-8 justify-center">
            <div className="w-8 h-8 rounded-lg bg-[#0ecb81]/10 border border-[#0ecb81]/30 flex items-center justify-center">
              <Zap className="w-4 h-4 text-[#0ecb81]" />
            </div>
            <span className="text-white font-black text-lg tracking-tight">COIN<span className="text-[#0ecb81]">PREE</span></span>
          </div>

          {/* Heading */}
          <div className="mb-7">
            <h2 className="text-[28px] font-black text-white tracking-tight">Welcome back</h2>
            <p className="text-[13px] text-[#3a4a5a] mt-1">Sign in to access your terminal</p>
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
                  <label className="text-[10px] font-bold text-[#4a5a6a] uppercase tracking-[0.12em]">Operator ID</label>
                  <div className="relative group">
                    <input
                      type="text"
                      placeholder="Enter your operator ID"
                      value={username}
                      onChange={e => { setUsername(e.target.value); setError(""); }}
                      required
                      className="w-full h-11 px-4 bg-[#080c10] border border-[#1a2830] rounded-xl text-white text-[13px] placeholder:text-[#1e2a36] focus:outline-none focus:border-[#0ecb81]/40 focus:shadow-[0_0_0_3px_rgba(14,203,129,0.06)] transition-all"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-[#4a5a6a] uppercase tracking-[0.12em]">Password</label>
                  <div className="relative">
                    <input
                      type={showPass ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={e => { setPassword(e.target.value); setError(""); }}
                      required
                      className="w-full h-11 px-4 pr-11 bg-[#080c10] border border-[#1a2830] rounded-xl text-white text-[13px] placeholder:text-[#1e2a36] focus:outline-none focus:border-[#0ecb81]/40 focus:shadow-[0_0_0_3px_rgba(14,203,129,0.06)] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#1e2a36] hover:text-[#4a5a6a] transition-colors"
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
                      className="flex items-center gap-2 bg-red-500/6 border border-red-500/12 rounded-xl px-3 py-2.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                      <span className="text-[12px] font-semibold text-red-400">{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit — shimmer button */}
                <div className="relative mt-2">
                  <button
                    type="submit"
                    className="relative w-full h-11 bg-[#0ecb81] hover:bg-[#0bb572] active:scale-[0.98] text-[#050709] font-black text-[13px] rounded-xl transition-all tracking-wide overflow-hidden group"
                  >
                    {/* Shimmer sweep */}
                    <span className="absolute inset-0 -skew-x-12 translate-x-[-150%] group-hover:translate-x-[200%] transition-transform duration-700 bg-white/20 w-1/2" />
                    Access Terminal
                  </button>
                </div>

                {/* Divider */}
                <div className="flex items-center gap-3 py-0.5">
                  <div className="flex-1 h-px bg-[#111a22]" />
                  <span className="text-[9px] font-bold text-[#1e2a36] uppercase tracking-widest">or</span>
                  <div className="flex-1 h-px bg-[#111a22]" />
                </div>

                {/* Google */}
                <button
                  type="button"
                  className="w-full h-11 bg-transparent border border-[#1a2830] hover:border-[#243040] hover:bg-[#0d1117] text-white rounded-xl text-[13px] font-semibold flex items-center justify-center gap-2.5 transition-all"
                >
                  <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-4 h-4" alt="Google" />
                  Continue with Google
                </button>

                <p className="text-center text-[11px] text-[#1e2a36] pt-0.5">
                  No account?{" "}
                  <a href="/signup" className="text-[#0ecb81] hover:underline font-semibold">Request access</a>
                </p>
              </motion.form>
            )}
          </AnimatePresence>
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
