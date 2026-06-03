import { User, Bell, Shield, Sliders, Globe, CreditCard } from "lucide-react";

export default function SettingsView() {
  return (
    <div className="flex h-full flex-1 gap-6">
      
      {/* ── Settings Nav ── */}
      <div className="w-[260px] flex flex-col rounded-[2rem] border border-white/80 bg-white/60 shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl p-6">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight mb-6">Settings</h2>
        
        <div className="space-y-1">
          {[
            { label: "Profile", icon: User, active: false },
            { label: "AI Behavior", icon: Sliders, active: true },
            { label: "Notifications", icon: Bell, active: false },
            { label: "Security", icon: Shield, active: false },
            { label: "Integrations", icon: Globe, active: false },
            { label: "Billing", icon: CreditCard, active: false },
          ].map((item) => (
            <button 
              key={item.label}
              className={`flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-all duration-200 ${
                item.active 
                  ? "bg-violet-500/10 text-violet-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]" 
                  : "text-slate-500 hover:bg-white/50 hover:text-slate-800 hover:shadow-sm"
              }`}
            >
              <item.icon className={`w-4 h-4 ${item.active ? "text-violet-600" : "text-slate-400"}`} />
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Settings Content ── */}
      <div className="flex-1 flex flex-col rounded-[2rem] border border-white/80 bg-white/60 shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl overflow-y-auto">
        
        <div className="border-b border-white/40 bg-white/40 px-8 py-6 backdrop-blur-md">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">AI Behavior</h2>
          <p className="text-sm font-medium text-slate-500 mt-1">Configure how ShopAssist AI interacts with your customers.</p>
        </div>

        <div className="p-8 space-y-10 max-w-3xl">
          
          {/* Section 1 */}
          <section>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest mb-4">Tone & Persona</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-2xl border border-white/80 bg-white/50 shadow-sm backdrop-blur-md">
                <div>
                  <div className="text-sm font-bold text-slate-800">Empathy Mode</div>
                  <div className="text-xs font-medium text-slate-500 mt-0.5">AI will proactively detect frustration and use apologetic language.</div>
                </div>
                <div className="w-12 h-6 bg-emerald-400 rounded-full flex items-center p-1 cursor-pointer shadow-inner">
                  <div className="w-4 h-4 bg-white rounded-full translate-x-6 shadow-sm transition-transform" />
                </div>
              </div>
              <div className="flex items-center justify-between p-4 rounded-2xl border border-white/80 bg-white/50 shadow-sm backdrop-blur-md">
                <div>
                  <div className="text-sm font-bold text-slate-800">Concise Answers</div>
                  <div className="text-xs font-medium text-slate-500 mt-0.5">AI will prioritize short, direct answers over detailed explanations.</div>
                </div>
                <div className="w-12 h-6 bg-slate-200 rounded-full flex items-center p-1 cursor-pointer shadow-inner">
                  <div className="w-4 h-4 bg-white rounded-full shadow-sm transition-transform" />
                </div>
              </div>
            </div>
          </section>

          {/* Section 2 */}
          <section>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest mb-4">Escalation Rules</h3>
            <div className="space-y-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-slate-700">Frustration Threshold</label>
                <div className="flex items-center gap-4">
                  <input type="range" min="1" max="10" defaultValue="7" className="flex-1 accent-violet-600" />
                  <span className="text-sm font-bold text-slate-500 w-12 text-right">High</span>
                </div>
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Escalate to human agent when sentiment drops below this level.</p>
              </div>
              
              <div className="mt-6">
                <label className="text-sm font-bold text-slate-700 block mb-2">Fallback Email Address</label>
                <input 
                  defaultValue="support@shopassist.ai"
                  className="w-full h-12 rounded-xl border border-white/80 bg-white/60 px-4 text-sm text-slate-800 shadow-inner outline-none focus:bg-white/90 focus:border-violet-300 focus:ring-4 focus:ring-violet-500/10 transition-all"
                />
              </div>
            </div>
          </section>

          <div className="border-t border-slate-200/50 pt-6 flex justify-end">
            <button className="h-10 px-6 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-sm font-bold text-white shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all">
              Save Preferences
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
