import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { getFriendlyErrorMessage } from '../utils/menuHelpers';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: getFriendlyErrorMessage(
        error,
        'Terjadi kendala saat menampilkan halaman.'
      ),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F5F3] p-6">
          <div className="max-w-md rounded-2xl border border-[#E5E1DD] bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#DC2626]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-[#2A1F1B]">
              Halaman mengalami kendala
            </h1>
            <p className="mt-2 text-sm text-[#6E6762] break-words">
              {this.state.message.slice(0, 220)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#7A543E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#654431] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
