import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'Terjadi kesalahan pada aplikasi.';
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error) {
        message = `Akses Firestore (${parsed.operationType ?? 'operasi'} ${
          parsed.path ?? ''
        }): ${parsed.error}`;
      }
    } catch {
      // Plain error string
    }
    return { hasError: true, errorMessage: message };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught application error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="relative flex min-h-screen items-center justify-center bg-[#09090C] p-6 text-[#F8FAFC]">
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 h-[400px] bg-[radial-gradient(ellipse_75%_65%_at_50%_-10%,rgba(108,1,2,0.52)_0%,rgba(68,1,1,0.25)_45%,rgba(9,9,12,0)_80%)]"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E22227]/45 bg-[#141418]/95 p-6 text-center shadow-2xl backdrop-blur-md">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#440101] text-[#E22227]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-lg font-bold text-[#F8FAFC]">
              Terjadi Gangguan Koneksi Data
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#C7080C] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#E22227]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Muat Ulang Aplikasi</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
