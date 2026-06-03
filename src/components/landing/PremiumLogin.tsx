"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Bot, 
  ArrowLeft,
  BrainCircuit,
  ShieldCheck,
  Mail,
  Lock
} from "lucide-react";

interface PremiumLoginProps {
  onBack: () => void;
  onLogin: () => void;
}

export default function PremiumLogin({ onBack, onLogin }: PremiumLoginProps) {
  const [showGoogleMock, setShowGoogleMock] = useState(false);
  const [mockEmail, setMockEmail] = useState("");

  const handleGoogleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mockEmail.includes("@")) {
      onLogin();
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-gradient-to-br from-[#f8fbff] via-[#f3f7fd] to-[#ffffff] overflow-hidden text-slate-900 font-sans selection:bg-violet-200 flex items-center justify-center">
      
      {/* ── Background Atmosphere ── */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden flex items-center justify-center">
        {/* Soft radial glow centered behind auth card */}
        <div className="absolute w-[800px] h-[800px] bg-violet-400/5 rounded-full blur-[120px] mix-blend-multiply animate-pulse" />
        <div className="absolute w-[600px] h-[600px] bg-indigo-300/10 rounded-full blur-[100px] mix-blend-multiply" />
        
        {/* Floating background particles */}
        <motion.div 
          className="absolute top-[15%] left-[25%] w-32 h-32 rounded-full bg-white blur-xl opacity-60"
          animate={{ y: [0, -30, 0], opacity: [0.4, 0.6, 0.4] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute bottom-[20%] right-[25%] w-40 h-40 rounded-full bg-white blur-xl opacity-50"
          animate={{ y: [0, 40, 0], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        />
      </div>

      {/* ── Main Authentication Card ── */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-20 w-full max-w-[520px] px-4"
      >
        <button 
          onClick={onBack} 
          className="absolute -top-12 left-4 flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors bg-white/40 hover:bg-white/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/50 shadow-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </button>

        <div className="w-full rounded-[2rem] border border-white/80 bg-white/70 p-8 shadow-[0_40px_100px_rgba(40,52,83,0.1),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl">
          
          <div className="flex flex-col items-center mb-6">
            <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-violet-200 mb-3">
              <div className="w-4 h-4 bg-white rounded-full" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight text-center">Sign in to ShopAssist</h2>
            <p className="mt-1 text-[11px] font-semibold text-violet-600 uppercase tracking-widest">Emotion-Aware Support</p>
          </div>

          <button 
            onClick={() => setShowGoogleMock(true)}
            className="h-11 w-full rounded-xl border border-white/60 bg-white/50 text-sm font-semibold text-slate-700 shadow-sm hover:bg-white hover:shadow-md hover:border-slate-200 transition-all flex items-center justify-center gap-2 mb-5"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-slate-200/60" />
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Or continue with email</div>
            <div className="flex-1 h-px bg-slate-200/60" />
          </div>

          <div className="space-y-3 mb-6">
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                className="h-11 w-full rounded-xl border border-white/60 bg-white/40 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 shadow-inner focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500/30 focus:bg-white/80 transition-all"
                placeholder="email@example.com"
                type="email"
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                className="h-11 w-full rounded-xl border border-white/60 bg-white/40 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 shadow-inner focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500/30 focus:bg-white/80 transition-all"
                placeholder="Password"
                type="password"
              />
            </div>
          </div>

          <button
            className="h-12 w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-sm font-bold text-white shadow-[0_8px_20px_rgb(124,106,247,0.3)] hover:shadow-[0_12px_25px_rgb(124,106,247,0.4)] hover:-translate-y-0.5 transition-all"
            onClick={onLogin}
          >
            Sign in to ShopAssist
          </button>
          
          <div className="mt-6 text-center">
            <a href="#" className="text-xs font-semibold text-slate-500 hover:text-violet-600 transition-colors">Forgot your password?</a>
          </div>
        </div>
      </motion.div>

      {/* ── Mock Google Auth Modal ── */}
      <AnimatePresence>
        {showGoogleMock && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setShowGoogleMock(false)}
              className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-[400px] bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex justify-center mb-6">
                  <svg className="w-8 h-8" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                </div>
                <h3 className="text-xl font-medium text-center text-slate-900 mb-2">Sign in</h3>
                <p className="text-center text-slate-600 text-sm mb-8">to continue to ShopAssist AI</p>

                <form onSubmit={handleGoogleSubmit}>
                  <input
                    type="email"
                    required
                    value={mockEmail}
                    onChange={(e) => setMockEmail(e.target.value)}
                    placeholder="Email or phone"
                    className="w-full h-14 px-4 border border-slate-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-base"
                    autoFocus
                  />
                  <div className="flex justify-between items-center mt-10">
                    <button 
                      type="button" 
                      onClick={() => setShowGoogleMock(false)}
                      className="text-blue-600 font-medium text-sm hover:bg-blue-50 px-4 py-2 rounded"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="bg-blue-600 text-white font-medium text-sm px-6 py-2.5 rounded hover:bg-blue-700 transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
