import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected application error.',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('Crystal Breaker runtime error:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetSave = () => {
    try {
      window.localStorage.removeItem('crystal_breaker_save_v1');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        className="flex min-h-dvh w-full items-center justify-center bg-slate-950 px-4 text-slate-100"
        style={{ backgroundColor: '#020617', color: '#f1f5f9', minHeight: '100dvh' }}
      >
        <div
          className="crystal-panel w-full max-w-md rounded-2xl p-6 text-center"
          style={{
            background: 'linear-gradient(180deg, rgba(19, 30, 58, 0.96) 0%, rgba(8, 15, 33, 0.98) 100%)',
            border: '2px solid #2b4570',
            borderRadius: '18px',
            padding: '24px',
          }}
        >
          <h1 className="font-display text-2xl font-extrabold text-white" style={{ color: '#ffffff' }}>
            Crystal Breaker Recovery
          </h1>
          <p className="mt-2 text-sm text-slate-300" style={{ color: '#cbd5e1' }}>
            Something went wrong while rendering the cavern. Reload to retry, or reset your local save if older data is out of sync.
          </p>
          {this.state.message && (
            <p className="mt-3 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 font-mono text-xs text-rose-300">
              {this.state.message}
            </p>
          )}
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={this.handleReload}
              className="crystal-btn crystal-btn-blue min-h-[44px] flex-1 rounded-xl px-4 py-2 text-sm font-extrabold text-white"
              style={{ backgroundColor: '#0284c7', color: '#ffffff' }}
            >
              Reload Game
            </button>
            <button
              type="button"
              onClick={this.handleResetSave}
              className="crystal-btn crystal-btn-slate min-h-[44px] flex-1 rounded-xl px-4 py-2 text-sm font-bold text-rose-200"
              style={{ backgroundColor: '#1e293b', color: '#fecdd3' }}
            >
              Reset Save &amp; Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
