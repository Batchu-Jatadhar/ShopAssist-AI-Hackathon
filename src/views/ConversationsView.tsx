import { Search, Filter, MoreVertical, Star, Clock, AlertCircle, MessageSquare, MessagesSquare } from "lucide-react";
import { useConversations } from "@/src/hooks/useConversations";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { ErrorState } from "@/src/components/ui/ErrorState";

export default function ConversationsView() {
  const {
    sessions,
    activeSession,
    setActiveSession,
    activeSessionDetails,
    loadingList,
    loadingDetails,
    listError,
    detailsError,
    refetchList,
    refetchDetails
  } = useConversations();

  return (
    <div className="flex h-full flex-1 gap-6">
      
      {/* ── Left Pane: Inbox List ── */}
      <div className="flex w-[380px] flex-col rounded-[2rem] border border-white/80 bg-white/60 shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl overflow-hidden">
        <div className="border-b border-white/40 bg-white/40 p-6 backdrop-blur-md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Inbox</h2>
            <div className="flex items-center gap-2">
              <button className="p-2 rounded-xl text-slate-400 hover:bg-white hover:text-slate-700 transition-colors">
                <Filter className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              placeholder="Search conversations..."
              className="w-full h-10 rounded-xl border border-white/80 bg-white/60 pl-9 pr-4 text-sm text-slate-800 placeholder-slate-400 outline-none focus:bg-white/90 focus:border-violet-300 focus:ring-2 focus:ring-violet-500/10 transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {loadingList ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="w-full p-4 rounded-xl border border-transparent bg-white/30">
                  <div className="flex justify-between items-start mb-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <Skeleton className="h-3 w-32 mb-2" />
                  <Skeleton className="h-3 w-full mb-1" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              ))}
            </div>
          ) : listError ? (
            <div className="p-4"><ErrorState message={listError} onRetry={refetchList} /></div>
          ) : sessions.length === 0 ? (
            <EmptyState icon={MessageSquare} title="Inbox Zero" description="You have no active conversations to review." />
          ) : (
            sessions.map((thread) => {
              const active = activeSession?.id === thread.id;
              const dateObj = new Date(thread.start_time);
              const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const dateStr = dateObj.toLocaleDateString();
              
              return (
                <button
                  key={thread.id}
                  onClick={() => setActiveSession(thread)}
                  className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${
                    active 
                      ? "border-violet-200 bg-white shadow-sm" 
                      : "border-transparent hover:border-white/60 hover:bg-white/40"
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-bold text-slate-800 text-sm truncate">{thread.user_id}</span>
                    <span className="text-[10px] font-semibold text-slate-400 whitespace-nowrap text-right">
                      <div>{timeStr}</div>
                      <div>{dateStr}</div>
                    </span>
                  </div>
                  <div className="font-semibold text-slate-700 text-xs mb-1.5 truncate">Session ID: {thread.id.slice(0,8)}...</div>
                  <p className="text-slate-500 text-xs line-clamp-2 leading-relaxed">{thread.preview_snippet}</p>
                  
                  <div className="flex items-center gap-2 mt-3">
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                      thread.escalation_flag ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
                    }`}>
                      {thread.escalation_flag ? 'Escalated' : 'Active'}
                    </span>
                    {['Angry', 'Frustrated'].includes(thread.latest_emotion) && (
                      <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-50 text-rose-500 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> Urgent
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ── Right Pane: Thread Detail ── */}
      <div className="flex flex-1 flex-col rounded-[2rem] border border-white/80 bg-white/60 shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl overflow-hidden">
        
        {loadingDetails ? (
           <div className="flex-1 flex flex-col p-8 space-y-8">
             <div className="flex items-start gap-4">
               <Skeleton className="w-10 h-10 rounded-full" />
               <div className="flex-1">
                 <Skeleton className="h-4 w-32 mb-2" />
                 <Skeleton className="h-24 w-2/3 rounded-2xl rounded-tl-sm" />
               </div>
             </div>
             <div className="flex items-start gap-4 justify-end">
               <div className="flex-1 flex flex-col items-end">
                 <Skeleton className="h-4 w-24 mb-2" />
                 <Skeleton className="h-16 w-1/2 rounded-2xl rounded-tr-sm" />
               </div>
               <Skeleton className="w-10 h-10 rounded-full" />
             </div>
           </div>
        ) : detailsError ? (
           <ErrorState message={detailsError} onRetry={refetchDetails} />
        ) : !activeSessionDetails ? (
           <EmptyState icon={MessagesSquare} title="Select a conversation" description="Choose a thread from the inbox to view the full support ticket details." />
        ) : (
          <>
            {/* Header */}
            <div className="border-b border-white/40 bg-white/40 px-8 py-6 backdrop-blur-md flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">Support Ticket</h2>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-sm font-semibold text-slate-700">{activeSession?.user_id}</span>
                  <span className="text-xs text-slate-400">Session ID: {activeSession?.id}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button className="p-2 rounded-xl text-slate-400 hover:bg-white hover:text-slate-700 transition-colors">
                  <Star className="w-4 h-4" />
                </button>
                <button className="p-2 rounded-xl text-slate-400 hover:bg-white hover:text-slate-700 transition-colors">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* AI Insight Summary Ribbon */}
            <div className="bg-violet-50/50 border-b border-violet-100 px-8 py-3 flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-violet-200 flex items-center justify-center text-violet-600 shrink-0">
                <Clock className="w-3 h-3" />
              </div>
              <p className="text-xs font-semibold text-violet-800">
                AI Insight: <span className="font-normal text-violet-600">Current Sentiment Trend: {activeSessionDetails.sentiment_trend?.[0] || '0.00'} | Repeat Issues: {activeSessionDetails.repeat_issue_count}</span>
              </p>
            </div>

            {/* Conversation History */}
            <div className="flex-1 overflow-y-auto px-8 py-8 space-y-6">
              {activeSessionDetails.messages?.map((msg, idx: number) => {
                const timeStr = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                if (msg.role === 'user') {
                  return (
                    <div key={idx} className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 shrink-0 font-bold">
                        {activeSession?.user_id?.charAt(0).toUpperCase() || '?'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-bold text-slate-800">{activeSession?.user_id}</span>
                          <span className="text-xs text-slate-400">{timeStr}</span>
                          {msg.emotion && (
                            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                              {msg.emotion}
                            </span>
                          )}
                        </div>
                        <div className="rounded-2xl rounded-tl-sm bg-white border border-white/60 px-5 py-3.5 text-sm text-slate-600 shadow-[0_5px_15px_rgba(40,52,83,0.03)] leading-relaxed">
                          {msg.content}
                        </div>
                      </div>
                    </div>
                  );
                } else {
                  return (
                    <div key={idx} className="flex items-start gap-4 justify-end">
                      <div className="max-w-[75%]">
                        <div className="flex items-center justify-end gap-2 mb-1">
                          <span className="text-xs text-slate-400">{timeStr}</span>
                          <span className="text-sm font-bold text-slate-800">ShopAssist AI</span>
                        </div>
                        <div className="rounded-2xl rounded-tr-sm bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-[0_8px_20px_rgb(124,106,247,0.25)] px-5 py-3.5 text-sm leading-relaxed">
                          {msg.content}
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center text-white shrink-0 font-bold shadow-md">
                        SA
                      </div>
                    </div>
                  );
                }
              })}
            </div>

            {/* Reply Area */}
            <div className="border-t border-white/40 bg-white/30 p-6 backdrop-blur-md">
              <textarea 
                placeholder="Type your reply to take over from AI..."
                className="w-full h-24 rounded-2xl border border-white/80 bg-white/60 p-4 text-sm text-slate-800 placeholder-slate-400 shadow-inner outline-none focus:bg-white/90 focus:border-violet-300 focus:ring-4 focus:ring-violet-500/10 transition-all resize-none"
              />
              <div className="flex justify-between items-center mt-3">
                <div className="text-xs font-semibold text-slate-500 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" /> Read-only mode for demo
                </div>
                <button className="h-10 px-6 rounded-xl bg-slate-900 text-sm font-bold text-white hover:bg-slate-800 transition-colors shadow-md disabled:opacity-50" disabled>
                  Send Reply
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
