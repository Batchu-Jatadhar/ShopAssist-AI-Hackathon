import { motion } from "framer-motion";
import { BrainCircuit, ShieldAlert, AlertTriangle, LineChart } from "lucide-react";
import type { ChatResponse } from "@/src/types/conversation";

export default function InsightPanel({ lastResponse }: { lastResponse: ChatResponse | null }) {
  const emotion = lastResponse?.emotion || "Neutral";
  const escalation = lastResponse?.escalation_flag ? "Escalated" : "None";
  
  const pathColor = emotion === "Angry" ? "#fb7185" : emotion === "Positive" ? "#34d399" : "#8b5cf6";
  const emotionColor = emotion === "Angry" ? "text-rose-500 bg-rose-50 border-rose-100" : emotion === "Positive" ? "text-emerald-500 bg-emerald-50 border-emerald-100" : "text-violet-500 bg-violet-50 border-violet-100";

  return (
    <aside className="flex w-[280px] flex-col rounded-[2rem] border border-white/80 bg-white/60 p-6 shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl">
      
      <div className="flex items-center gap-2 mb-6">
        <LineChart className="w-4 h-4 text-violet-500" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Live Insights</h3>
      </div>
      
      <div className="flex-1 space-y-4 text-sm">
        
        {/* Emotion Card */}
        <div className="rounded-2xl border border-white/60 bg-white/50 p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <BrainCircuit className="w-3.5 h-3.5 text-slate-400" />
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Current Emotion</p>
          </div>
          <div className="flex items-center justify-between">
            <div className={`px-2.5 py-1 rounded-lg border text-xs font-bold capitalize ${emotionColor}`}>
              {emotion}
            </div>
            {lastResponse?.emotion_confidence && (
              <p className="text-[10px] font-semibold text-slate-400">Conf: {lastResponse.emotion_confidence}%</p>
            )}
          </div>
        </div>

        {/* Escalation Card */}
        <div className="rounded-2xl border border-white/60 bg-white/50 p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Escalation Status</p>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${escalation === 'Escalated' ? 'bg-rose-500 animate-pulse' : 'bg-emerald-400'}`} />
            <p className={`text-xs font-bold ${escalation === 'Escalated' ? 'text-rose-600' : 'text-slate-600'}`}>
              {escalation}
            </p>
          </div>
        </div>

        {/* Repeat Issue Attention Card */}
        {lastResponse?.repeat_issue && (
           <div className="rounded-2xl border border-amber-200/50 bg-amber-50/80 p-4 shadow-sm backdrop-blur-md">
             <div className="flex items-center gap-2 mb-1">
               <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
               <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Attention</p>
             </div>
             <p className="text-xs font-bold text-amber-800">Repeat Issue Detected</p>
           </div>
        )}
      </div>

      <div className="mt-8 border-t border-slate-200/50 pt-6">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sentiment Trend</p>
        </div>
        <div className="rounded-2xl bg-slate-50/50 border border-slate-100 p-4 shadow-inner">
          <svg viewBox="0 0 210 60" className="h-[60px] w-full drop-shadow-md">
            <motion.path
              key={emotion}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.4, ease: "easeOut" }}
              d="M4 40 C 24 20, 50 45, 80 30 S 140 18, 206 26"
              fill="none"
              stroke={pathColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </aside>
  );
}
