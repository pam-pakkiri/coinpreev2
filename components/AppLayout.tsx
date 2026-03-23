"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import {
  Sun,
  Moon,
  Activity,
  LogOut,
  Globe,
  Lock,
  BookOpen,
  BarChart2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getMarketSnapshot } from "@/app/actions";
import { cn } from "@/lib/utils";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [snapshot, setSnapshot] = React.useState<any>(null);
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem("coinpree_auth");
    setIsLoggedIn(false);
    router.push("/login");
  };

  React.useEffect(() => {
    setMounted(true);
    setIsLoggedIn(!!localStorage.getItem("coinpree_auth"));
  }, [pathname]);

  React.useEffect(() => {
    const fetchSnapshot = async () => {
      const data = await getMarketSnapshot();
      if (data) setSnapshot(data);
    };
    fetchSnapshot();
    const interval = setInterval(fetchSnapshot, 30000);
    return () => clearInterval(interval);
  }, []);

  if (pathname === "/login" || pathname === "/signup") {
    return (
      <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden font-sans">
        <main className="flex-1 w-full h-full">{children}</main>
      </div>
    );
  }

  const navLinks = [
    { name: "Market", href: "/futures", icon: BarChart2 },
    { name: "History", href: "/history", icon: BookOpen },
  ];

  return (
    <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden font-sans relative">
      {/* Ambient Background */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] mix-blend-overlay" />
      </div>

      {/* ── TOP BAR ── */}
      <header className="h-[64px] border-b border-white/[0.06] bg-background/70 backdrop-blur-2xl flex items-center px-5 z-50 shrink-0 sticky top-0 relative">
        {/* Bottom glow line */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#0ecb81]/30 to-transparent" />

        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <div className="relative w-11 h-11 rounded-xl bg-black flex items-center justify-center border border-[#0ecb81]/25 shadow-[0_0_14px_rgba(14,203,129,0.14)] group-hover:shadow-[0_0_22px_rgba(14,203,129,0.28)] transition-all">
            <img src="/coinpree.png" alt="Coinpree" className="w-7 h-7 object-contain brightness-0 invert" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-black text-foreground text-[19px] tracking-tight leading-none group-hover:text-[#0ecb81] transition-colors">
              Coinpree
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-bold text-muted-foreground/50 uppercase tracking-[0.2em]">
                Algo Terminal
              </span>
              <span className="text-[8px] font-black uppercase tracking-widest px-1.5 py-[2px] rounded-full bg-[#0ecb81]/10 border border-[#0ecb81]/30 text-[#0ecb81] shadow-[0_0_8px_rgba(14,203,129,0.2)]">
                v2.0
              </span>
            </div>
          </div>
        </Link>

        {/* Divider */}
        <div className="h-7 w-px bg-white/[0.07] mx-5 hidden md:block shrink-0" />

        {/* Nav */}
        {isLoggedIn && (
          <nav className="hidden md:flex items-center gap-1 mr-5">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              const Icon = link.icon;
              return (
                <Link key={link.href} href={link.href}>
                  <div className={cn(
                    "relative flex items-center gap-2 h-9 px-4 rounded-lg text-[11px] font-black uppercase tracking-widest transition-all cursor-pointer",
                    active
                      ? "text-[#0ecb81] bg-[#0ecb81]/8"
                      : "text-muted-foreground/60 hover:text-foreground hover:bg-white/[0.04]"
                  )}>
                    <Icon size={13} />
                    {link.name}
                    {active && (
                      <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-gradient-to-r from-[#0ecb81]/60 to-[#00b4d8]/60" />
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>
        )}

        {/* Live indicator */}
        {snapshot && (
          <div className="hidden lg:flex items-center gap-1.5">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0ecb81] opacity-60" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#0ecb81]" />
            </span>
            <span className="text-[10px] font-bold text-[#0ecb81] uppercase tracking-widest">Live</span>
          </div>
        )}

        <div className="flex-1" />

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            className="h-9 w-9 flex items-center justify-center rounded-xl text-muted-foreground/60 hover:text-foreground hover:bg-white/[0.05] transition-all"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            suppressHydrationWarning
          >
            {mounted ? (theme === "dark" ? <Sun size={16} /> : <Moon size={16} />) : <Sun size={16} />}
          </button>

          {isLoggedIn ? (
            <button
              className="h-9 w-9 flex items-center justify-center rounded-xl text-muted-foreground/50 hover:text-red-400 hover:bg-red-500/8 transition-all"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          ) : (
            <Link href="/login">
              <div className="h-9 px-5 flex items-center rounded-xl bg-gradient-to-r from-[#0ecb81] to-[#00b4d8] text-[11px] font-black uppercase tracking-widest text-black shadow-[0_0_16px_rgba(14,203,129,0.25)] hover:shadow-[0_0_22px_rgba(14,203,129,0.4)] hover:scale-105 transition-all cursor-pointer">
                Log In
              </div>
            </Link>
          )}
        </div>
      </header>

      {/* Main */}
      <div className="flex flex-1 relative z-10 overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto p-6 md:p-10 pb-24 md:pb-10 space-y-10 scroll-smooth">
            <div className="max-w-[1400px] mx-auto">{children}</div>
          </main>

          <footer className="bg-background/40 backdrop-blur-md border-t border-white/[0.05] py-4 px-8 text-[10px] text-muted-foreground/40 flex items-center justify-between shrink-0 hidden md:flex font-bold uppercase tracking-widest">
            <div className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-[#0ecb81]/60" />
              © 2026 Coinpree Algo Terminal v2.0
            </div>
            <div className="flex items-center gap-6">
              <Link href="/disclaimer" className="hover:text-primary transition-colors">Disclaimer</Link>
              <Link href="/docs" className="hover:text-primary transition-colors">Docs</Link>
              <Link href="/terms" className="hover:text-primary transition-colors">Terms</Link>
              <Link href="/privacy" className="hover:text-primary transition-colors">Privacy</Link>
            </div>
          </footer>
        </div>
      </div>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-background/85 backdrop-blur-xl border-t border-white/[0.06] flex items-center justify-around z-50 px-4">
        <Link href="/" className="flex flex-col items-center gap-1 w-full h-full justify-center">
          <div className={cn("p-1.5 rounded-lg transition-colors", pathname === "/" ? "bg-[#0ecb81]/10 text-[#0ecb81]" : "text-muted-foreground/50")}>
            <Globe size={19} />
          </div>
          <span className={cn("text-[9px] font-black uppercase tracking-wider", pathname === "/" ? "text-[#0ecb81]" : "text-muted-foreground/50")}>Home</span>
        </Link>

        {isLoggedIn ? (
          <>
            <Link href="/futures" className="flex flex-col items-center gap-1 w-full h-full justify-center">
              <div className={cn("p-1.5 rounded-lg transition-colors", pathname === "/futures" ? "bg-[#0ecb81]/10 text-[#0ecb81]" : "text-muted-foreground/50")}>
                <Activity size={19} />
              </div>
              <span className={cn("text-[9px] font-black uppercase tracking-wider", pathname === "/futures" ? "text-[#0ecb81]" : "text-muted-foreground/50")}>Market</span>
            </Link>

            <Link href="/history" className="flex flex-col items-center gap-1 w-full h-full justify-center">
              <div className={cn("p-1.5 rounded-lg transition-colors", pathname === "/history" ? "bg-[#0ecb81]/10 text-[#0ecb81]" : "text-muted-foreground/50")}>
                <BookOpen size={19} />
              </div>
              <span className={cn("text-[9px] font-black uppercase tracking-wider", pathname === "/history" ? "text-[#0ecb81]" : "text-muted-foreground/50")}>History</span>
            </Link>
          </>
        ) : (
          <Link href="/login" className="flex flex-col items-center gap-1 w-full h-full justify-center">
            <div className={cn("p-1.5 rounded-lg transition-colors", pathname === "/login" ? "bg-[#0ecb81]/10 text-[#0ecb81]" : "text-muted-foreground/50")}>
              <Lock size={19} />
            </div>
            <span className={cn("text-[9px] font-black uppercase tracking-wider", pathname === "/login" ? "text-[#0ecb81]" : "text-muted-foreground/50")}>Login</span>
          </Link>
        )}
      </div>
    </div>
  );
}
