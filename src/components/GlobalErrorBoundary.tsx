import React, { Component } from 'react';
import { AlertTriangle, RefreshCw, LogOut } from 'lucide-react';

interface GlobalErrorBoundaryProps {
  children: React.ReactNode;
}

interface GlobalErrorBoundaryState {
  hasError: boolean;
}

export class GlobalErrorBoundary extends Component<
  GlobalErrorBoundaryProps,
  GlobalErrorBoundaryState
> {
  constructor(props: GlobalErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): GlobalErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('[GlobalErrorBoundary]', error);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetSession = () => {
    try {
      localStorage.removeItem('lp_current_user_id');
      localStorage.removeItem('lp_current_user_email');
    } catch {
      // ignore storage access issues
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-['Prompt',sans-serif]">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 sm:p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h1 className="text-lg font-bold text-slate-900">
                เกิดข้อผิดพลาดในการแสดงผลหน้าจอ
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                ระบบพบปัญหาชั่วคราวระหว่างประมวลผล ข้อมูลบนฐานข้อมูลยังคงปลอดภัย กรุณากดโหลดหน้าเว็บใหม่เพื่อใช้งานต่อ
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1329] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>โหลดหน้าเว็บใหม่</span>
              </button>

              <button
                type="button"
                onClick={this.handleResetSession}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>รีเซ็ตการเข้าสู่ระบบ</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
