import React, { Component, ComponentType, lazy } from 'react';
import { Loader2, RefreshCw, AlertTriangle } from 'lucide-react';

/**
 * Wraps a named module export for React.lazy code splitting.
 */
export function lazyNamed<T extends ComponentType<any>>(
  factory: () => Promise<Record<string, any>>,
  exportName: string
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    const mod = await factory();
    return { default: mod[exportName] as T };
  });
}

interface ChunkErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
}

interface ChunkErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches stale chunk / network import failures after new deployments
 * and shows a clean Thai reload recovery banner instead of a blank crash.
 */
export class ChunkErrorBoundary extends Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  constructor(props: ChunkErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ChunkErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 text-center space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900">
                พบการอัปเดตระบบหรือการเชื่อมต่อสะดุด
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                ไม่สามารถโหลดหน้าต่างนี้ได้ชั่วคราว กรุณารีเฟรชหน้าเว็บเพื่อโหลดระบบเวอร์ชันล่าสุด
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              {this.props.onReset && (
                <button
                  type="button"
                  onClick={() => {
                    this.setState({ hasError: false });
                    this.props.onReset?.();
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                >
                  ปิด
                </button>
              )}
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1329] hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>รีเฟรชหน้าเว็บ</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export const LazyModalFallback: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/35 backdrop-blur-2xs pointer-events-none"
  >
    <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/95 border border-slate-200 shadow-lg text-xs font-semibold text-slate-700">
      <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
      <span>กำลังโหลดหน้าต่าง...</span>
    </div>
  </div>
);

export const LazySectionFallback: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    className="rounded-2xl border border-slate-200 bg-white p-8 flex items-center justify-center gap-2.5 text-xs font-semibold text-slate-600 shadow-2xs"
  >
    <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
    <span>กำลังโหลดข้อมูลแดชบอร์ด...</span>
  </div>
);
