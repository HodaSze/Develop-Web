import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, ErrorInfo, ReactNode } from 'react';
import { extractFriendlyFirestoreError } from '../firebase';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: extractFriendlyFirestoreError(error),
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled application error:', error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white text-[#06140A] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-[22px] bg-[#EFF3EF] border border-[#0A2210]/10 p-6 sm:p-7 text-center shadow-[0_20px_50px_-14px_rgba(6,20,10,0.16)]">
            <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="font-sans text-lg font-bold tracking-[-0.02em] text-[#06140A]">
              Terjadi Kendala Aplikasi
            </h1>
            <p className="font-sans text-xs sm:text-sm text-[#0A200F]/70 mt-2 leading-relaxed break-words">
              {this.state.errorMessage ||
                'Muat ulang halaman untuk memulihkan tampilan aplikasi.'}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
