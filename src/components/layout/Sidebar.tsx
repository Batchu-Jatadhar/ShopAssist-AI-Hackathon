import { MessageSquare, LayoutDashboard, Users, Zap, Settings } from "lucide-react";

const ITEMS = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Conversations", icon: MessageSquare },
  { label: "AI Insights", icon: Zap },
  { label: "Customers", icon: Users },
  { label: "Settings", icon: Settings },
];

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  return (
    <aside className="flex h-full w-[240px] flex-col rounded-[2rem] border border-white/80 bg-white/60 p-6 shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl">
      <div className="mb-8 flex items-center gap-2 font-bold text-slate-800 tracking-tight">
        <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center shadow-md">
          <div className="w-1.5 h-1.5 bg-white rounded-full" />
        </div>
        ShopAssist
      </div>
      
      <div className="space-y-1.5 flex-1">
        <div className="mb-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-3">Main Menu</div>
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.label;
          return (
            <button 
              key={item.label} 
              onClick={() => onTabChange(item.label)}
              className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-all duration-200 ${
                active 
                  ? "bg-violet-500/10 text-violet-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]" 
                  : "text-slate-500 hover:bg-white/50 hover:text-slate-800 hover:shadow-sm"
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? "text-violet-600" : "text-slate-400"}`} />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-auto border-t border-slate-200/50 pt-6">
        <div className="flex items-center gap-3 px-3">
          <div className="w-9 h-9 rounded-full bg-slate-200" />
          <div className="text-left">
            <div className="text-xs font-bold text-slate-800">Demo User</div>
            <div className="text-[10px] font-medium text-emerald-500">Online</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
