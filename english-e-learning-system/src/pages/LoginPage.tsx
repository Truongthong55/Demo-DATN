import React, { useState } from 'react';
import { LogIn, Mail, Lock, ShieldCheck, GraduationCap, Award, ArrowRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.tsx';
import { useToast } from '../hooks/useToast.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';

interface LoginPageProps {
  onNavigate: (page: string, params?: any) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate }) => {
  const { login, getDashboardRoute } = useAuth();
  const { addToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    try {
      setLoading(true);
      setErrorMessage('');
      const loggedInUser = await login(email, password);
      addToast(`Chào mừng ${loggedInUser.fullName} quay trở lại!`, 'success');
      // Navigate to role-specific dashboard
      const route = getDashboardRoute(loggedInUser.role);
      onNavigate(route);
    } catch (err: any) {
      setErrorMessage(err.message || 'Đăng nhập không thành công.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password123@');
    setErrorMessage('');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-3xl border border-slate-200 shadow-xl">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-md shadow-indigo-200">
            <LogIn className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 font-['Outfit']">
            Đăng Nhập Tài Khoản
          </h2>
          <p className="text-xs text-slate-500">
            Truy cập hệ thống E-Learning để tiếp tục lộ trình học tiếng Anh
          </p>
        </div>

        {/* Demo 1-Click Quick Fill Panel for Graduation Defense */}
        <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-2">
          <p className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider text-center">
            Tài khoản dùng thử (1-Click điền nhanh):
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => handleQuickLogin('admin@edulink.vn')}
              className="px-2 py-1.5 bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-[11px] font-bold transition flex flex-col items-center cursor-pointer shadow-2xs"
            >
              <ShieldCheck className="w-3.5 h-3.5 mb-0.5 text-rose-600" />
              <span>Admin</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('teacher@edulink.vn')}
              className="px-2 py-1.5 bg-white hover:bg-purple-50 border border-purple-200 text-purple-700 rounded-xl text-[11px] font-bold transition flex flex-col items-center cursor-pointer shadow-2xs"
            >
              <Award className="w-3.5 h-3.5 mb-0.5 text-purple-600" />
              <span>Teacher</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('student@edulink.vn')}
              className="px-2 py-1.5 bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-[11px] font-bold transition flex flex-col items-center cursor-pointer shadow-2xs"
            >
              <GraduationCap className="w-3.5 h-3.5 mb-0.5 text-emerald-600" />
              <span>Student</span>
            </button>
          </div>
          <p className="text-[10px] text-indigo-600 text-center">
            Mật khẩu mặc định: <strong>Password123@</strong>
          </p>
        </div>

        {/* Error notice */}
        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {errorMessage}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Địa chỉ Email"
            type="email"
            placeholder="admin@edulink.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail className="w-4 h-4" />}
            required
          />

          <Input
            label="Mật khẩu"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock className="w-4 h-4" />}
            required
          />

          <Button type="submit" className="w-full" size="lg" isLoading={loading}>
            Đăng Nhập Ngay
          </Button>
        </form>

        {/* Footer link to register */}
        <div className="text-center pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Chưa có tài khoản học viên?{' '}
            <button
              onClick={() => onNavigate('register')}
              className="font-bold text-indigo-600 hover:text-indigo-700 transition cursor-pointer"
            >
              Đăng ký tại đây
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
