import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('IshiLens ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen agri-field-backdrop text-[#111C17] flex items-center justify-center p-4">
          <div className="max-w-sm w-full field-card rounded-2xl p-6 space-y-4 text-center">
            <h1 className="font-display text-xl font-bold text-[#124E3B]">
              Portal Session Interrupted
            </h1>
            <p className="text-sm text-[#516159]">
              An unexpected error occurred. Click below to reload the inspection portal.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, error: null })}
              className="w-full min-h-12 rounded-xl bg-[#124E3B] hover:bg-[#0B382A] text-white text-base font-bold px-5 cursor-pointer press-tactile"
            >
              Reload Portal
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
