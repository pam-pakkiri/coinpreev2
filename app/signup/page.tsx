"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function SignupPage() {
    const router = useRouter();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            router.push("/login");
        }, 1500);
    };

    return (
        <div className="min-h-screen bg-[#050709] flex items-center justify-center p-6 relative overflow-hidden">
            {/* Background effects */}
            <div
                className="absolute inset-0 opacity-[0.025]"
                style={{
                    backgroundImage:
                        "linear-gradient(#0ecb81 1px,transparent 1px),linear-gradient(90deg,#0ecb81 1px,transparent 1px)",
                    backgroundSize: "48px 48px",
                }}
            />
            <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-[#0ecb81]/4 blur-[130px] pointer-events-none" />
            <div className="absolute bottom-[-10%] left-[-5%] w-[400px] h-[400px] rounded-full bg-blue-500/4 blur-[110px] pointer-events-none" />

            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative z-10 w-full max-w-[400px]"
            >
                {/* Logo */}
                <div className="flex items-center gap-2 mb-8 justify-center">
                    <div className="w-8 h-8 rounded-lg bg-[#0ecb81]/10 border border-[#0ecb81]/30 flex items-center justify-center">
                        <Zap className="w-4 h-4 text-[#0ecb81]" />
                    </div>
                    <span className="text-white font-black text-lg tracking-tight">
                        COIN<span className="text-[#0ecb81]">PREE</span>
                    </span>
                    <span className="text-[9px] font-bold text-[#0ecb81]/60 border border-[#0ecb81]/20 rounded px-1.5 py-0.5 uppercase tracking-widest">v2.0</span>
                </div>

                <div className="mb-8 text-center">
                    <h2 className="text-[26px] font-black text-white tracking-tight">Request Access</h2>
                    <p className="text-[13px] text-[#4a5568] mt-1">Create your terminal account</p>
                </div>

                <AnimatePresence mode="wait">
                    {isLoading ? (
                        <motion.div
                            key="loading"
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex flex-col items-center py-14 space-y-4"
                        >
                            <div className="w-8 h-8 border-2 border-[#1a2030] border-t-[#0ecb81] rounded-full animate-spin" />
                            <p className="text-[11px] font-bold text-[#4a5568] uppercase tracking-widest">Initializing account…</p>
                        </motion.div>
                    ) : (
                        <motion.form
                            key="form"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onSubmit={handleSignup}
                            className="space-y-4"
                        >
                            {/* Name */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-[#6b7280] uppercase tracking-[0.1em]">Full Name</label>
                                <input
                                    type="text"
                                    placeholder="Enter your full name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                    className="w-full h-11 px-4 bg-[#0d1117] border border-[#1e2832] rounded-xl text-white text-[13px] placeholder:text-[#2a3540] focus:outline-none focus:border-[#0ecb81]/50 transition-all"
                                />
                            </div>

                            {/* Email */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-[#6b7280] uppercase tracking-[0.1em]">Email Address</label>
                                <input
                                    type="email"
                                    placeholder="Enter your email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    className="w-full h-11 px-4 bg-[#0d1117] border border-[#1e2832] rounded-xl text-white text-[13px] placeholder:text-[#2a3540] focus:outline-none focus:border-[#0ecb81]/50 transition-all"
                                />
                            </div>

                            {/* Password */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-[#6b7280] uppercase tracking-[0.1em]">Password</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        placeholder="Create a password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        className="w-full h-11 px-4 pr-11 bg-[#0d1117] border border-[#1e2832] rounded-xl text-white text-[13px] placeholder:text-[#2a3540] focus:outline-none focus:border-[#0ecb81]/50 transition-all"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#2a3540] hover:text-[#6b7280] transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full h-11 bg-[#0ecb81] hover:bg-[#0bb572] active:scale-[0.98] text-[#050709] font-black text-[13px] rounded-xl transition-all mt-2 tracking-wide"
                            >
                                Create Account
                            </button>

                            <div className="flex items-center gap-3 py-1">
                                <div className="flex-1 h-px bg-[#1a2030]" />
                                <span className="text-[10px] font-bold text-[#2a3540] uppercase tracking-widest">or</span>
                                <div className="flex-1 h-px bg-[#1a2030]" />
                            </div>

                            <button
                                type="button"
                                className="w-full h-11 bg-transparent border border-[#1e2832] hover:border-[#2d3748] hover:bg-white/3 text-white rounded-xl text-[13px] font-semibold flex items-center justify-center gap-2.5 transition-all"
                            >
                                <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-4 h-4" alt="Google" />
                                Continue with Google
                            </button>

                            <p className="text-center text-[11px] text-[#2a3540] pt-1">
                                Already have access?{" "}
                                <a href="/login" className="text-[#0ecb81] hover:underline font-semibold">
                                    Sign in
                                </a>
                            </p>
                        </motion.form>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
}
