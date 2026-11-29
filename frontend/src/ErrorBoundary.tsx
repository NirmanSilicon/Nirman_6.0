import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in component tree:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 text-zinc-100 font-sans">
          <div className="max-w-md w-full bg-zinc-900 border border-rose-500/50 rounded-2xl p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-950 border border-rose-500 text-rose-400 flex items-center justify-center text-2xl mx-auto shadow-[0_0_20px_rgba(244,63,94,0.3)]">
              ⚠️
            </div>
            <h2 className="text-lg font-bold text-white">Command Center Recovered</h2>
            <p className="text-xs text-zinc-400">
              An unexpected render issue was safely caught:
            </p>
            <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 text-[11px] font-mono text-rose-300 text-left overflow-auto max-h-32">
              {this.state.error?.message || 'Unknown Error'}
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.reload();
                }}
                className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold py-2.5 rounded-xl transition-all shadow-md cursor-pointer"
              >
                Reload Dashboard
              </button>
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                }}
                className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold py-2.5 rounded-xl transition-all cursor-pointer"
              >
                Dismiss & Continue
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
