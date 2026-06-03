"use client";

import { motion } from "framer-motion";
import { 
  Package, 
  RefreshCcw, 
  Truck, 
  CreditCard, 
  Repeat, 
  MoreHorizontal,
  ArrowRight
} from "lucide-react";

const OPTIONS = [
  { label: "Order Issue", icon: Package },
  { label: "Refund Request", icon: RefreshCcw },
  { label: "Delivery Problem", icon: Truck },
  { label: "Payment Issue", icon: CreditCard },
  { label: "Return or Exchange", icon: Repeat },
  { label: "Something Else", icon: MoreHorizontal }
];

export default function OnboardingFlow({
  step,
  name,
  setName,
  topic,
  setTopic,
  onContinue,
  onSubmit,
}: {
  step: 1 | 2;
  name: string;
  setName: (v: string) => void;
  topic: string;
  setTopic: (v: string) => void;
  onContinue: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="relative w-[92%] max-w-[540px] mx-auto">
      
      {/* ── Background Glow ── */}
      <div className="absolute inset-0 z-0 pointer-events-none flex items-center justify-center">
        <div className="absolute w-[600px] h-[600px] bg-violet-400/5 rounded-full blur-[100px] mix-blend-multiply animate-pulse" />
      </div>

      <div className="relative z-10 w-full rounded-[2rem] border border-white/80 bg-white/70 p-8 shadow-[0_40px_100px_rgba(40,52,83,0.1),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl">
        
        {/* ── Branding & Step Indicator ── */}
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center gap-2 font-bold text-slate-800 mb-6">
            <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center shadow-md">
              <div className="w-1.5 h-1.5 bg-white rounded-full" />
            </div>
            ShopAssist
          </div>

          <div className="flex items-center justify-center gap-3">
            <div className={`h-1.5 w-16 rounded-full transition-all duration-500 ${step >= 1 ? "bg-violet-500 shadow-[0_0_10px_rgba(139,92,246,0.5)]" : "bg-slate-200"}`} />
            <div className={`h-1.5 w-16 rounded-full transition-all duration-500 ${step >= 2 ? "bg-violet-500 shadow-[0_0_10px_rgba(139,92,246,0.5)]" : "bg-slate-200"}`} />
          </div>
        </div>

        {step === 1 ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight text-center">What should we call you?</h2>
            <p className="mt-2 text-sm text-slate-500 text-center">We'll personalize your support experience.</p>
            
            <input 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              placeholder="Your first name"
              className="mt-8 h-12 w-full rounded-xl border border-white/60 bg-white/40 px-4 text-sm text-slate-800 placeholder-slate-400 shadow-inner outline-none focus:bg-white/80 focus:border-violet-300 focus:ring-4 focus:ring-violet-500/10 transition-all" 
            />
            
            <button 
              onClick={onContinue} 
              disabled={!name.trim()}
              className="mt-6 h-12 w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-sm font-bold text-white shadow-[0_8px_20px_rgb(124,106,247,0.3)] hover:shadow-[0_12px_25px_rgb(124,106,247,0.4)] hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0 transition-all flex items-center justify-center gap-2"
            >
              Continue <ArrowRight className="w-4 h-4" />
            </button>
            <div className="mt-4 text-center text-xs font-medium text-slate-400">
              Average response time under 30 seconds
            </div>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight text-center">How can we help?</h2>
            <p className="mt-2 text-sm text-slate-500 text-center">Our AI team is ready to assist you right away.</p>
            
            <div className="mt-8 grid grid-cols-2 gap-3">
              {OPTIONS.map((opt) => {
                const active = topic === opt.label;
                const Icon = opt.icon;
                return (
                  <motion.button
                    key={opt.label}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setTopic(opt.label)}
                    className={`relative overflow-hidden rounded-xl border p-4 text-left transition-all duration-200 ${
                      active 
                        ? "border-violet-400 bg-violet-50/80 shadow-[0_8px_20px_rgba(139,92,246,0.12)]" 
                        : "border-white/60 bg-white/40 hover:bg-white/80 hover:border-violet-200 hover:shadow-sm"
                    }`}
                  >
                    <div className={`mb-3 w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${active ? "bg-violet-500 text-white" : "bg-slate-100 text-slate-500"}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className={`text-sm font-semibold ${active ? "text-violet-900" : "text-slate-700"}`}>
                      {opt.label}
                    </div>
                    {active && (
                      <div className="absolute top-0 right-0 w-16 h-16 bg-violet-400/10 blur-xl rounded-full pointer-events-none" />
                    )}
                  </motion.button>
                );
              })}
            </div>
            
            <button 
              onClick={onSubmit} 
              disabled={!topic}
              className="mt-8 h-12 w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-sm font-bold text-white shadow-[0_8px_20px_rgb(124,106,247,0.3)] hover:shadow-[0_12px_25px_rgb(124,106,247,0.4)] hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0 transition-all flex items-center justify-center gap-2"
            >
              Start My Session <ArrowRight className="w-4 h-4" />
            </button>
            <div className="mt-4 text-center text-xs font-medium text-slate-400">
              Average response time under 30 seconds
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
