"use client";

import React, { Component, ReactNode } from "react";
import { AlertOctagon, RefreshCcw } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Error logging hook for future monitoring integration
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    // e.g. reportErrorToService(error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    // Optionally force a full reload:
    // window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 font-sans">
          <div className="flex w-full max-w-md flex-col items-center rounded-[2rem] border border-white/80 bg-white/60 p-10 text-center shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 border border-rose-100 shadow-sm">
              <AlertOctagon className="h-8 w-8 text-rose-500" />
            </div>
            <h2 className="mb-2 text-2xl font-bold text-slate-900 tracking-tight">Something went wrong</h2>
            <p className="mb-8 text-sm font-medium text-slate-500">
              We encountered an unexpected error while loading this component. Our team has been notified.
            </p>
            <button
              onClick={this.handleReset}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-slate-500/20"
            >
              <RefreshCcw className="h-4 w-4" />
              Try Again
            </button>
            {process.env.NODE_ENV !== "production" && this.state.error && (
              <div className="mt-8 w-full rounded-xl bg-slate-900/5 p-4 text-left">
                <p className="text-xs font-mono text-rose-600 break-words">{this.state.error.message}</p>
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
