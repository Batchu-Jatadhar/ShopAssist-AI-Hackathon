"use client";

import React from "react";
import { motion } from "framer-motion";
import { 
  Bot, 
  BrainCircuit, 
  LineChart, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2, 
  Zap,
  Clock
} from "lucide-react";

interface PremiumLandingProps {
  onEnterComplete: () => void;
}

export default function PremiumLanding({ onEnterComplete }: PremiumLandingProps) {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-[#f8fbff] via-[#f3f7fd] to-[#ffffff] overflow-hidden text-slate-900 font-sans selection:bg-violet-200">
      
      {/* ── Background Effects ── */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Soft radial glow behind the portal area */}
        <div className="absolute top-1/4 right-[10%] w-[800px] h-[800px] bg-indigo-200/20 rounded-full blur-[120px] mix-blend-multiply opacity-50" />
        <div className="absolute top-1/3 right-[5%] w-[600px] h-[600px] bg-violet-300/20 rounded-full blur-[100px] mix-blend-multiply opacity-40" />
        
        {/* Floating background particles */}
        <motion.div 
          className="absolute top-[20%] left-[45%] w-32 h-32 rounded-full bg-white blur-xl opacity-60"
          animate={{ y: [0, -30, 0], opacity: [0.4, 0.6, 0.4] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute top-[60%] right-[35%] w-24 h-24 rounded-full bg-white blur-lg opacity-50"
          animate={{ y: [0, 40, 0], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        />
      </div>

      {/* ── Navigation ── */}
      <nav className="relative z-50 flex items-center justify-between px-8 py-5 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-violet-200">
            <div className="w-3 h-3 bg-white rounded-full" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900">ShopAssist</span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-500">
          <a href="#" className="hover:text-slate-900 transition-colors">Features</a>
          <a href="#" className="hover:text-slate-900 transition-colors">Product</a>
          <a href="#" className="hover:text-slate-900 transition-colors">How it works</a>
          <a href="#" className="hover:text-slate-900 transition-colors">Resources</a>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={onEnterComplete}
            className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors px-4 py-2 rounded-full hover:bg-slate-100/50"
          >
            Sign in
          </button>
          <button 
            onClick={onEnterComplete}
            className="flex items-center gap-2 text-sm font-semibold text-white bg-gradient-to-r from-violet-500 to-indigo-600 px-6 py-2.5 rounded-full shadow-lg shadow-violet-200 hover:shadow-xl hover:-translate-y-0.5 transition-all"
          >
            Get Started <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </nav>

      <main className="relative z-10 max-w-7xl mx-auto px-8">
        
        {/* ── Hero Section ── */}
        <section className="pt-24 pb-32 flex flex-col lg:flex-row items-center justify-between gap-12">
          
          <div className="lg:w-[55%] flex flex-col items-start text-left relative z-10">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-100 text-violet-700 text-xs font-semibold uppercase tracking-wider mb-8 shadow-sm border border-violet-200/50"
            >
              <Zap className="w-3.5 h-3.5" /> AI-Powered Customer Support
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-5xl lg:text-[4.5rem] leading-[1.05] font-semibold text-slate-900 tracking-tight mb-8"
            >
              Customer Support,<br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-indigo-500">Reimagined.</span>
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg text-slate-500 max-w-xl mb-10 leading-relaxed"
            >
              ShopAssist uses AI to understand every message, resolve issues instantly, and deliver the right solution — every time.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto mb-12"
            >
              <button 
                onClick={onEnterComplete}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-full font-semibold shadow-[0_8px_30px_rgb(124,106,247,0.3)] hover:shadow-[0_12px_40px_rgb(124,106,247,0.4)] hover:-translate-y-1 transition-all"
              >
                Start a Convo <ArrowRight className="w-4 h-4" />
              </button>
              <button className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-white text-slate-600 rounded-full font-medium text-sm border border-slate-200 shadow-sm hover:bg-slate-50 transition-colors">
                Happiness throughout
              </button>
            </motion.div>


          </div>

          <div className="lg:w-[45%] relative h-[600px] w-full flex items-center justify-center">
            
            {/* Atmospheric background glows */}
            <div className="absolute w-[80%] h-[80%] bg-violet-400/20 blur-[100px] rounded-full mix-blend-multiply animate-pulse" />
            <div className="absolute w-[60%] h-[60%] bg-indigo-300/30 blur-[80px] rounded-full mix-blend-multiply" />

            {/* Supporting Card 3: Resolution */}
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: [-12, 12, -12] }}
              transition={{ opacity: { duration: 0.8, delay: 0.8 }, y: { duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1.5 } }}
              className="absolute -left-8 top-16 z-10 w-36 bg-white/50 backdrop-blur-lg border border-white/40 shadow-[0_15px_30px_rgba(0,0,0,0.04)] rounded-2xl p-4 flex flex-col items-center justify-center text-center"
            >
              <div className="relative w-14 h-14 mb-2">
                <svg className="w-14 h-14 transform -rotate-90" viewBox="0 0 36 36">
                  <path className="text-slate-100" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                  <path className="text-emerald-500" strokeDasharray="98, 100" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-700">98%</div>
              </div>
              <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">Resolution</div>
            </motion.div>

            {/* Supporting Card 1: Emotion AI */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0, y: [-15, 15, -15] }}
              transition={{ opacity: { duration: 0.8, delay: 0.4 }, y: { duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.5 } }}
              className="absolute -right-4 top-10 z-20 w-48 bg-white/60 backdrop-blur-xl border border-white/50 shadow-[0_20px_40px_rgba(0,0,0,0.05)] rounded-2xl p-4"
            >
              <div className="flex items-center gap-2 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <BrainCircuit className="w-3.5 h-3.5 text-rose-500" /> Emotion AI
              </div>
              <div className="text-lg font-bold text-slate-800 mb-1">Frustrated</div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 mb-2 overflow-hidden">
                <div className="bg-rose-500 h-1.5 rounded-full w-[85%]" />
              </div>
              <div className="text-[10px] text-slate-400">Confidence: 94%</div>
            </motion.div>

            {/* Primary Chat Card */}
            <motion.div 
              animate={{ y: [-10, 10, -10] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute z-30 w-[340px] bg-white/70 backdrop-blur-2xl border border-white/60 shadow-[0_30px_60px_rgba(40,52,83,0.12)] rounded-3xl p-5"
            >
              <div className="flex items-center justify-between mb-4 border-b border-slate-100/50 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-violet-200">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-800">ShopAssist AI</div>
                    <div className="text-[10px] font-semibold text-emerald-500 flex items-center gap-1.5">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span> 
                      Live Agent
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <div className="self-end bg-slate-900 text-white text-[13px] leading-relaxed py-2.5 px-4 rounded-2xl rounded-tr-sm max-w-[85%] shadow-sm">
                  Where is my refund? It's been 5 days! 😡
                </div>
                <div className="self-start bg-white border border-slate-100 text-slate-600 text-[13px] leading-relaxed py-2.5 px-4 rounded-2xl rounded-tl-sm max-w-[90%] shadow-[0_5px_15px_rgba(0,0,0,0.04)]">
                  I completely understand your frustration. Let me check your order immediately. Your refund of $45.00 for Order #8922 was processed...
                </div>
              </div>
            </motion.div>

            {/* Supporting Card 2: Escalation */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0, y: [-8, 8, -8] }}
              transition={{ opacity: { duration: 0.8, delay: 0.6 }, y: { duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 } }}
              className="absolute -left-12 bottom-20 z-40 w-56 bg-white/80 backdrop-blur-2xl border border-white/60 shadow-[0_25px_50px_rgba(40,52,83,0.1)] rounded-2xl p-4 flex items-start gap-3"
            >
              <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-800 mb-0.5">Smart Routing</div>
                <div className="text-[11px] font-medium text-slate-500 leading-tight">High frustration detected. Escalating to human agent...</div>
              </div>
            </motion.div>

            {/* Supporting Card 4: Insights */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: [-10, 10, -10] }}
              transition={{ opacity: { duration: 0.8, delay: 0.7 }, y: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: 2 } }}
              className="absolute -right-8 bottom-16 z-20 w-48 bg-white/70 backdrop-blur-xl border border-white/50 shadow-[0_20px_40px_rgba(0,0,0,0.06)] rounded-2xl p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Insights</div>
                <LineChart className="w-3.5 h-3.5 text-violet-500" />
              </div>
              <div className="flex items-end gap-1.5 h-12">
                {[40, 70, 45, 90, 65, 80, 100].map((h, i) => (
                  <div key={i} className="flex-1 bg-violet-100 rounded-t-sm relative overflow-hidden" style={{ height: `${h}%` }}>
                    <div className="absolute bottom-0 w-full bg-violet-500" style={{ height: `${h * 0.8}%` }} />
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

        </section>

        {/* ── Trust Banner ── */}
        <section className="py-10 border-t border-b border-slate-200/60 mb-32 flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 text-slate-400 font-semibold text-sm">
          <span className="text-slate-500 font-medium">Trusted by forward-thinking teams</span>
          <div className="flex flex-wrap justify-center gap-8 md:gap-12 opacity-60 grayscale">
            {/* Placeholder Logos */}
            <span className="flex items-center gap-2"><BrainCircuit className="w-5 h-5"/> Craftly</span>
            <span className="flex items-center gap-2"><Zap className="w-5 h-5"/> Vertex</span>
            <span className="flex items-center gap-2"><ShieldCheck className="w-5 h-5"/> Snapr</span>
          </div>
        </section>

        {/* ── Features Section ── */}
        <section className="pb-32 text-center">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-100 text-violet-700 text-xs font-semibold uppercase tracking-wider mb-6 shadow-sm"
          >
             Powerful Features
          </motion.div>
          
          <h2 className="text-4xl font-semibold text-slate-900 mb-4">
            Everything you need to deliver<br/>
            <span className="text-violet-500">exceptional support</span>
          </h2>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-16 text-left">
            {[
              { icon: Bot, title: "AI-Powered Responses", desc: "Instant, accurate replies powered by advanced AI trained on your knowledge base.", color: "text-blue-500", bg: "bg-blue-50" },
              { icon: BrainCircuit, title: "Emotion Detection", desc: "Instantly analyze customer sentiment and adapt responses to their mood.", color: "text-violet-500", bg: "bg-violet-50" },
              { icon: ShieldCheck, title: "Smart Escalation", desc: "Automatically route angry or complex issues to a human agent seamlessly.", color: "text-indigo-500", bg: "bg-indigo-50" },
              { icon: LineChart, title: "Customer Insights", desc: "Get deep insights into customer sentiment, trends, and team performance.", color: "text-purple-500", bg: "bg-purple-50" },
            ].map((feature, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-white/60 backdrop-blur-xl border border-white p-6 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(0,0,0,0.08)] transition-all"
              >
                <div className={`w-12 h-12 rounded-2xl ${feature.bg} ${feature.color} flex items-center justify-center mb-6`}>
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ── Dashboard Preview Section ── */}
        <section className="pb-32">
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8 }}
            className="relative rounded-[2.5rem] border-[8px] border-white/40 bg-white/60 backdrop-blur-2xl shadow-[0_40px_100px_rgba(40,52,83,0.1)] overflow-hidden"
          >
            {/* 
              DASHBOARD PREVIEW PLACEHOLDER
              Replace with actual image later:
              <img src="/dashboard-preview.png" alt="Dashboard" className="w-full h-auto" />
            */}
            <div className="w-full aspect-[16/9] bg-slate-50 flex flex-col p-6">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-6">
                <div className="flex gap-4">
                  <div className="w-32 h-6 bg-slate-200 rounded animate-pulse" />
                  <div className="w-24 h-6 bg-slate-200 rounded animate-pulse" />
                </div>
                <div className="w-10 h-10 bg-violet-100 rounded-full flex items-center justify-center text-violet-600">
                  <Bot className="w-5 h-5" />
                </div>
              </div>
              <div className="flex-1 grid grid-cols-3 gap-6">
                <div className="col-span-2 flex flex-col gap-4">
                  <div className="w-full h-32 bg-white border border-slate-100 rounded-2xl shadow-sm p-4 flex flex-col justify-between">
                     <div className="w-48 h-4 bg-slate-100 rounded" />
                     <div className="w-full h-2 bg-slate-50 rounded mt-auto" />
                  </div>
                  <div className="flex-1 bg-white border border-slate-100 rounded-2xl shadow-sm p-4">
                     <div className="w-32 h-4 bg-slate-100 rounded mb-4" />
                     <div className="w-full h-8 bg-violet-50 rounded-lg mb-2" />
                     <div className="w-[80%] h-8 bg-slate-50 rounded-lg" />
                  </div>
                </div>
                <div className="col-span-1 bg-white border border-slate-100 rounded-2xl shadow-sm p-4">
                   <div className="w-24 h-4 bg-slate-100 rounded mb-6" />
                   <div className="w-16 h-16 bg-emerald-50 rounded-full mx-auto mb-4" />
                   <div className="w-full h-4 bg-slate-50 rounded mb-2" />
                   <div className="w-2/3 h-4 bg-slate-50 rounded mx-auto" />
                </div>
              </div>
            </div>
            {/* End Placeholder */}
          </motion.div>
        </section>

      </main>
      
      {/* ── Footer ── */}
      <footer className="border-t border-slate-200/60 bg-slate-50 py-12 text-center text-slate-500 text-sm">
        <div className="max-w-7xl mx-auto px-8 flex flex-col md:flex-row items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-slate-700 mb-4 md:mb-0">
             <div className="w-5 h-5 rounded-full bg-violet-500" /> ShopAssist
          </div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-slate-900 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-slate-900 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-slate-900 transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
