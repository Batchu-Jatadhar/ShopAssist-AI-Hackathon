import { AlertOctagon, RefreshCw } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ title = "Something went wrong", message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center h-full w-full">
      <div className="w-16 h-16 rounded-3xl bg-rose-50 flex items-center justify-center mb-4 text-rose-500 border border-rose-100 shadow-sm">
        <AlertOctagon className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-bold text-slate-900 tracking-tight">{title}</h3>
      <p className="text-sm font-medium text-slate-500 mt-2 max-w-md">{message}</p>
      
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-6 flex items-center gap-2 h-10 px-5 rounded-xl bg-slate-900 text-sm font-bold text-white hover:bg-slate-800 transition-colors shadow-md"
        >
          <RefreshCw className="w-4 h-4" /> Try Again
        </button>
      )}
    </div>
  );
}
