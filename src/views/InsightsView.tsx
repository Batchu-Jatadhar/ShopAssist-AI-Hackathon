import { motion } from "framer-motion";
import { TrendingUp, Users, Clock, ShieldAlert, BarChart3, Activity } from "lucide-react";
import { useInsights } from "@/src/hooks/useInsights";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { ErrorState } from "@/src/components/ui/ErrorState";

export default function InsightsView() {
  const { analytics, loading, error, refetch } = useInsights();

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  // If not loading and we don't have analytics, show empty state
  if (!loading && !analytics) {
    return <EmptyState icon={BarChart3} title="No insights available" description="We haven't collected any data for this period yet." />;
  }

  return (
    <div className="flex h-full flex-1 flex-col overflow-y-auto pr-2 pb-4 space-y-6 scroll-smooth">
      
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">AI Insights</h2>
          <p className="text-sm font-medium text-slate-500 mt-1">Real-time sentiment and performance analytics.</p>
        </div>
        <div className="flex items-center gap-2">
          <select className="h-10 rounded-xl border border-white/80 bg-white/60 px-4 text-sm font-semibold text-slate-700 outline-none backdrop-blur-md shadow-sm">
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
            <option>All Time</option>
          </select>
          <button className="h-10 px-4 rounded-xl bg-white/60 border border-white/80 text-sm font-bold text-violet-600 hover:bg-white transition-colors shadow-sm backdrop-blur-md">
            Export Report
          </button>
        </div>
      </div>

      {/* ── Top Metric Cards ── */}
      <div className="grid grid-cols-4 gap-6">
        {[
          { label: "Total Conversations", value: analytics?.total_sessions?.toString() || "0", change: "--", icon: Users, color: "text-blue-500", bg: "bg-blue-500" },
          { label: "Avg Msg per Session", value: analytics?.average_session_length?.toFixed(1) || "0.0", change: "--", icon: Clock, color: "text-emerald-500", bg: "bg-emerald-500" },
          { label: "Escalation Rate", value: (analytics?.escalation_rate ? (analytics.escalation_rate * 100).toFixed(1) : "0.0") + "%", change: "--", icon: ShieldAlert, color: "text-rose-500", bg: "bg-rose-500" },
          { label: "Positive Feedback", value: analytics?.positive_feedback_count?.toString() || "0", change: "--", icon: TrendingUp, color: "text-violet-500", bg: "bg-violet-500" }
        ].map((metric, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
            key={metric.label} 
            className="rounded-[2rem] border border-white/80 bg-white/60 p-6 shadow-[0_20px_50px_rgba(40,52,83,0.04),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-xl relative overflow-hidden"
          >
            <div className={`absolute top-0 right-0 w-24 h-24 ${metric.bg}/10 rounded-full blur-2xl -mr-8 -mt-8`} />
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className={`w-10 h-10 rounded-2xl ${metric.bg}/10 flex items-center justify-center ${metric.color}`}>
                <metric.icon className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-emerald-500 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                {metric.change}
              </span>
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">{metric.label}</p>
            {loading ? (
              <Skeleton className="h-8 w-16 mt-1" />
            ) : (
              <h3 className="text-3xl font-bold text-slate-800 tracking-tight">{metric.value}</h3>
            )}
          </motion.div>
        ))}
      </div>

      {/* ── Main Charts Area ── */}
      <div className="flex gap-6 h-[380px]">
        
        {/* Emotion Distribution Chart */}
        <div className="flex-[2] rounded-[2rem] border border-white/80 bg-white/60 shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl flex flex-col p-8">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Activity className="w-5 h-5 text-violet-500" />
              Sentiment Over Time
            </h3>
          </div>
          <div className="flex-1 relative w-full rounded-2xl bg-slate-50/50 border border-slate-100/50 flex items-end px-6 pb-6 pt-10 gap-4">
            {loading ? (
              <div className="w-full h-full flex items-end gap-4 justify-between">
                {[1,2,3,4,5].map(i => (
                  <Skeleton key={i} className="flex-1 rounded-t-md" style={{ height: `${Math.max(20, Math.random() * 80)}%` }} />
                ))}
              </div>
            ) : analytics?.emotion_distribution && Object.keys(analytics.emotion_distribution).length > 0 ? (
              Object.entries(analytics.emotion_distribution).map(([emotion, count]: [string, number], i) => {
                const maxCount = Math.max(...Object.values(analytics.emotion_distribution as Record<string, number>));
                const height = maxCount > 0 ? (count / maxCount) * 100 : 0;
                return (
                  <div key={emotion} className="flex-1 flex flex-col justify-end items-center gap-2 group h-full">
                    <div className="w-full relative flex items-end h-full">
                      <motion.div 
                        initial={{ height: 0 }} animate={{ height: `${height}%` }} transition={{ duration: 1, delay: i * 0.05 }}
                        className="w-full bg-gradient-to-t from-violet-600 to-indigo-400 rounded-t-md opacity-80 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-2"
                      >
                        <span className="text-[10px] font-bold text-white/90">{count}</span>
                      </motion.div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase truncate max-w-full">{emotion}</span>
                  </div>
                );
              })
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm font-semibold">No emotion data available yet.</div>
            )}
          </div>
        </div>

        {/* Top Issues List */}
        <div className="flex-1 rounded-[2rem] border border-white/80 bg-white/60 shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl flex flex-col p-8">
          <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-500" />
            Top Contact Reasons
          </h3>
          <div className="space-y-5">
            {loading ? (
              <div className="space-y-6">
                {[1,2,3,4,5].map(i => (
                  <div key={i}>
                    <div className="flex justify-between items-center mb-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-8" />
                    </div>
                    <Skeleton className="h-2 w-full rounded-full" />
                  </div>
                ))}
              </div>
            ) : (
              [
                { reason: "Order Tracking", count: 420, percent: 85, color: "bg-blue-500" },
                { reason: "Refund Request", count: 215, percent: 45, color: "bg-violet-500" },
                { reason: "Damaged Item", count: 105, percent: 25, color: "bg-rose-500" },
                { reason: "Account Access", count: 84, percent: 15, color: "bg-amber-500" },
                { reason: "Billing Error", count: 56, percent: 10, color: "bg-emerald-500" },
              ].map((item) => (
                <div key={item.reason}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-sm font-bold text-slate-700">{item.reason}</span>
                    <span className="text-xs font-semibold text-slate-500">{item.count}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }} animate={{ width: `${item.percent}%` }} transition={{ duration: 1 }}
                      className={`h-full ${item.color} rounded-full`} 
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
