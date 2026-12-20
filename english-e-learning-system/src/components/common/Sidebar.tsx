import React from 'react';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  PlusCircle,
  GraduationCap,
  Award,
  ArrowLeft,
  CheckCircle2,
  Receipt,
  ClipboardCheck,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.tsx';
import { RoleBadge } from '../ui/Badge.tsx';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onNavigate: (page: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, onNavigate }) => {
  const { user } = useAuth();

  if (!user) return null;

  const adminMenu = [
    { id: 'overview', label: 'Tổng Quan Hệ Thống', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'users', label: 'Quản Lý Người Dùng', icon: <Users className="w-4 h-4" /> },
    { id: 'courses', label: 'Quản Lý Khóa Học', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'quiz-results', label: 'Kết Quả Kiểm Tra', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'transactions', label: 'Quản Lý Giao Dịch', icon: <Receipt className="w-4 h-4" /> },
  ];

  const teacherMenu = [
    { id: 'overview', label: 'Tổng Quan Giảng Dạy', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'my-courses', label: 'Khóa Học Của Tôi', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'create-course', label: 'Thêm Khóa Học Mới', icon: <PlusCircle className="w-4 h-4" /> },
    { id: 'quiz-results', label: 'Kết Quả Kiểm Tra', icon: <ClipboardCheck className="w-4 h-4" /> },
  ];

  const studentMenu = [
    { id: 'overview', label: 'Tổng Quan Tiến Độ', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'my-learning', label: 'Khóa Học Của Tôi', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'progress', label: 'Tiến Độ Học Tập', icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'quiz-history', label: 'Lịch Sử Kiểm Tra', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'transactions', label: 'Lịch Sử Giao Dịch', icon: <Receipt className="w-4 h-4" /> },
  ];

  const menuItems =
    user.role === 'ADMIN' ? adminMenu : user.role === 'TEACHER' ? teacherMenu : studentMenu;

  return (
    <aside className="w-64 shrink-0 bg-white border-r border-slate-200 min-h-[calc(100vh-5rem)] p-4 flex flex-col justify-between">
      <div className="space-y-6">
        {/* User Card */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
          <div className="flex items-center gap-3 mb-2">
            <img
              src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.fullName}`}
              alt={user.fullName}
              className="w-10 h-10 rounded-full object-cover border border-slate-200"
            />
            <div className="overflow-hidden">
              <h4 className="text-sm font-bold text-slate-900 truncate">{user.fullName}</h4>
              <p className="text-xs text-slate-500 truncate">{user.email}</p>
            </div>
          </div>
          <div className="pt-1">
            <RoleBadge role={user.role} />
          </div>
        </div>

        {/* Navigation Items */}
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            Bảng Điều Khiển
          </p>
          {menuItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Back to Home button */}
      <div className="pt-4 border-t border-slate-100">
        <button
          onClick={() => onNavigate('home')}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Về Trang Chủ Khách</span>
        </button>
      </div>
    </aside>
  );
};
