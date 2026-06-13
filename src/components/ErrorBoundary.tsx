import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { ShieldAlert, RefreshCw, AlertTriangle } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error inside Sakhi App:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-slate-100 font-sans selection:bg-rose-500 selection:text-white">
          {/* Neon Radial glow in background */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-rose-500/10 blur-[100px] pointer-events-none" />

          <div className="max-w-md w-full border border-rose-500/20 bg-slate-900/60 backdrop-blur-xl p-8 rounded-3xl shadow-2xl relative overflow-hidden">
            {/* Warning outline header */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 animate-pulse" />
            
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-400 mb-6 border border-rose-500/20">
                <ShieldAlert size={32} className="animate-bounce" />
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-slate-100 mb-2">
                Something went wrong
              </h1>
              
              <p className="text-slate-400 text-sm mb-6 leading-relaxed">
                Sakhi encountered an unexpected interface failure. Your profile data and trusted circle contacts are completely safe.
              </p>

              {this.state.error && (
                <div className="w-full bg-slate-950/80 border border-slate-800 rounded-2xl p-4 mb-6 text-left overflow-x-auto max-h-40 scrollbar-thin">
                  <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    <AlertTriangle size={12} />
                    Diagnostic Message
                  </div>
                  <pre className="text-xs text-slate-400 font-mono select-all">
                    {this.state.error.toString()}
                  </pre>
                </div>
              )}

              <button
                onClick={this.handleReset}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-6 bg-gradient-to-r from-rose-600 to-fuchsia-600 hover:from-rose-500 hover:to-fuchsia-500 active:scale-98 transition-all duration-200 text-white font-medium rounded-2xl shadow-lg shadow-rose-950/20 border border-white/10 group cursor-pointer"
              >
                <RefreshCw size={18} className="group-hover:rotate-180 transition-transform duration-500" />
                Restore System Interface
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
