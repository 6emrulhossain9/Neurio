'use client';

import React from 'react';
import { RotateCcw, AlertTriangle } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Intentionally keep client recovery clean without leaking internal stack traces
  }

  handleReload = () => {
    this.setState({ hasError: false });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  handleResetNotebook = () => {
    try {
      window.localStorage.removeItem('neurio_learning_state_v2');
    } catch {
      // Ignore storage errors
    }
    this.handleReload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-6">
          <div className="riso-sheet max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-sm)] bg-[var(--coral-container)] border-[1.5px] border-[var(--border-ink)] text-[var(--coral-primary)] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-display font-extrabold text-[var(--ink-primary)]">
                  Studio paused unexpectedly
                </h1>
                <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Something went off-track while rendering this view.
                </p>
              </div>
            </div>

            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              Reload the page to restore your session. If the issue keeps happening because of corrupted local notebook data, you can reset your browser notebook below.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="riso-btn riso-btn-ink inline-flex items-center gap-2 px-4 py-2.5 text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reload Studio</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetNotebook}
                className="riso-btn px-4 py-2.5 text-sm font-bold rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-canvas)] min-h-[44px]"
              >
                Reset Local Notebook
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
