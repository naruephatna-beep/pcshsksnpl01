import React, { useState } from 'react';
import { Teacher } from '../types';
import { verifyTeacherCredentials } from '../services/authService';
import {
  Lock,
  Mail,
  LogIn,
  Sparkles,
  Info,
  X,
  Loader2,
} from 'lucide-react';

import { SEASONAL_THEMES, SeasonalThemeMeta } from '../services/seasonalThemeService';
import { SeasonalThemeIcon } from './SeasonalDecorations';
import { useModalEscape } from '../utils/useModalEscape';

interface LoginModalProps {
  teachers: Teacher[];
  isOpen: boolean;
  onLogin: (teacher: Teacher) => void;
  onClose?: () => void;
  seasonalTheme?: SeasonalThemeMeta;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  teachers,
  isOpen,
  onLogin,
  onClose,
  seasonalTheme,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  useModalEscape(isOpen, onClose, !onClose || isVerifying);

  if (!isOpen) return null;

  const theme = seasonalTheme || SEASONAL_THEMES.default;
  const isFestival = theme.id !== 'default';

  const handleFormLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsVerifying(true);

    try {
      const res = await verifyTeacherCredentials(email, password);
      if (res.success && res.teacher) {
        onLogin(res.teacher);
      } else {
        setError(res.error || 'รหัสผ่านไม่ถูกต้อง หรือไม่พบบัญชีผู้ใช้');
      }
    } catch (err: any) {
      setError(err?.message || 'เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-md p-4"
    >
      <div className={`w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 ${theme.grayscaleRoot ? 'grayscale-[85%]' : ''}`}>
        {/* Banner */}
        <div className={`relative ${theme.sidebarTopClass || 'bg-[#0B1329]'} p-6 text-white border-b border-slate-800 transition-colors duration-300`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/logo.svg"
                alt="ตราสัญลักษณ์โรงเรียน"
                className="w-10 h-14 object-contain drop-shadow-md"
              />
              <div>
                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold mb-1 ${
                    isFestival ? theme.accentBadgeClass : 'bg-white/10 text-amber-300'
                  }`}
                >
                  {isFestival ? (
                    <>
                      <SeasonalThemeIcon iconType={theme.iconType} className="w-3.5 h-3.5" />
                      <span>{theme.shortLabel} · จ.ภ. กาฬสินธุ์</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>จ.ภ. กาฬสินธุ์</span>
                    </>
                  )}
                </div>
                <h1 id="login-modal-title" className="text-lg font-bold text-white tracking-tight">
                  เข้าสู่ระบบส่งเอกสารวิชาการ
                </h1>
              </div>
            </div>

            {onClose && (
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Notice Info */}
        <div className="bg-amber-50/80 border-b border-amber-200/60 px-5 py-2.5 flex items-center gap-2 text-xs text-amber-900">
          <Info className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            รหัสผ่านเริ่มต้นคือ <strong className="font-mono bg-amber-100 px-1 py-0.5 rounded text-amber-950 font-bold">12345</strong> หากยังไม่เคยเปลี่ยน ระบบจะบังคับให้เปลี่ยนรหัสทันที
          </span>
        </div>

        <div className="p-6">
          {/* Credentials Form */}
          <form onSubmit={handleFormLogin} className="space-y-4">
            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                อีเมล หรือ Teacher_ID <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="เช่น thanyarat.su@pcshsksn.ac.th หรือ te001"
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                รหัสผ่าน (Pass) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่าน"
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 font-mono"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isVerifying}
                className="w-full py-2.5 bg-[#F59E0B] hover:bg-amber-400 active:bg-amber-600 disabled:opacity-60 text-slate-950 font-black rounded-xl shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] text-sm cursor-pointer disabled:cursor-not-allowed"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                    <span>กำลังตรวจสอบสิทธิ์...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4 text-slate-950" />
                    <span>เข้าสู่ระบบ</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
