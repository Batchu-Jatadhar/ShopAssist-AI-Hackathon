import { Search, Filter, Download, MoreHorizontal, CheckCircle2, XCircle, Users } from "lucide-react";
import { useCustomers } from "@/src/hooks/useCustomers";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { ErrorState } from "@/src/components/ui/ErrorState";

export default function CustomersView() {
  const { customers, loading, error, refetch } = useCustomers();

  return (
    <div className="flex h-full flex-1 flex-col rounded-[2rem] border border-white/80 bg-white/60 shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl overflow-hidden">
      
      {/* ── Header ── */}
      <div className="border-b border-white/40 bg-white/40 px-8 py-6 backdrop-blur-md flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Customers</h2>
          <p className="text-sm font-medium text-slate-500 mt-1">Manage and view your {customers.length} unique customers.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              placeholder="Search customers..."
              className="w-64 h-10 rounded-xl border border-white/80 bg-white/60 pl-9 pr-4 text-sm text-slate-800 placeholder-slate-400 outline-none focus:bg-white/90 focus:border-violet-300 focus:ring-2 focus:ring-violet-500/10 transition-all"
            />
          </div>
          <button className="flex items-center gap-2 h-10 px-4 rounded-xl bg-white border border-white/80 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors shadow-sm">
            <Filter className="w-4 h-4" /> Filter
          </button>
          <button className="flex items-center gap-2 h-10 px-4 rounded-xl bg-slate-900 text-sm font-bold text-white hover:bg-slate-800 transition-colors shadow-md">
            <Download className="w-4 h-4" /> Export
          </button>
        </div>
      </div>

      {/* ── Table Area ── */}
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="w-9 h-9 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-6 w-20 rounded-md" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : customers.length === 0 ? (
          <EmptyState 
            icon={Users} 
            title="No customers yet" 
            description="When customers interact with your AI, they will automatically appear here." 
          />
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/40 bg-white/20 backdrop-blur-md">
                <th className="px-8 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">Customer (ID)</th>
                <th className="px-8 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                <th className="px-8 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">Lifetime Value</th>
                <th className="px-8 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">Tickets</th>
                <th className="px-8 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">Last Seen</th>
                <th className="px-8 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/40">
              {customers.map((customer, idx) => {
                const lastSeenDate = new Date(customer.last_seen).toLocaleDateString();
                const initial = customer.user_id ? customer.user_id.charAt(0).toUpperCase() : '?';
                return (
                  <tr key={idx} className="hover:bg-white/40 transition-colors group">
                    <td className="px-8 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-violet-100 to-indigo-100 flex items-center justify-center text-violet-600 font-bold text-xs border border-white shadow-sm">
                          {initial}
                        </div>
                        <div>
                          <div className="font-bold text-slate-800 text-sm">{customer.user_id}</div>
                          <div className="text-xs text-slate-500 font-medium">User Profile</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        customer.status === 'Active' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}>
                        {customer.status === 'Active' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        {customer.status}
                      </span>
                    </td>
                    <td className="px-8 py-4 font-semibold text-slate-700 text-sm">{customer.lifetime_value}</td>
                    <td className="px-8 py-4">
                      <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full bg-slate-100 text-slate-600 font-bold text-xs">
                        {customer.tickets}
                      </span>
                    </td>
                    <td className="px-8 py-4 text-xs font-medium text-slate-500">{lastSeenDate}</td>
                    <td className="px-8 py-4 text-right">
                      <button className="p-2 rounded-lg text-slate-400 hover:bg-white hover:text-slate-800 transition-colors shadow-sm opacity-0 group-hover:opacity-100">
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination Footer */}
      <div className="border-t border-white/40 bg-white/30 px-8 py-4 backdrop-blur-md flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-500">Showing {customers.length} total customers</p>
        <div className="flex items-center gap-2">
          <button className="h-8 px-3 rounded-lg border border-white/80 bg-white/60 text-xs font-bold text-slate-500 hover:text-slate-800 shadow-sm" disabled>Previous</button>
          <button className="h-8 px-3 rounded-lg border border-white/80 bg-white text-xs font-bold text-violet-600 shadow-sm hover:shadow-md" disabled>Next</button>
        </div>
      </div>
    </div>
  );
}
