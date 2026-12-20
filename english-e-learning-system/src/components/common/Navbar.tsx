import React, { useState } from 'react';
import { BookOpen, GraduationCap, LogIn, LogOut, Menu, User as UserIcon, X, LayoutDashboard, ChevronDown } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.tsx';
import { Button } from '../ui/Button.tsx';
import { RoleBadge } from '../ui/Badge.tsx';

interface NavbarProps {
  currentPage: string;
  onNavigate: (page: string, params?: any) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate }) => {
  const { user, logout, getDashboardRoute } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const handleNav = (page: string, params?: any) => {
    onNavigate(page, params);
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Brand Logo */}
          <button
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 group text-left cursor-pointer focus:outline-none"
            id="nav-logo"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center shadow-md shadow-indigo-200 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight text-slate-900 flex items-center gap-1 font-['Outfit']">
                Edu<span className="text-indigo-600">English</span>
              </span>
              <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider block -mt-1">
                E-Learning Platform
              </span>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            <button
              onClick={() => handleNav('home')}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                currentPage === 'home'
                  ? 'text-indigo-600 bg-indigo-50/80 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
              }`}
            >
              Trang Chủ
            </button>
            <button
              onClick={() => handleNav('courses')}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                currentPage === 'courses' || currentPage === 'course-detail'
                  ? 'text-indigo-600 bg-indigo-50/80 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
              }`}
            >
              Khóa Học
            </button>
            {user && (
              <button
                onClick={() => handleNav(getDashboardRoute())}
                className={`px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer flex items-center gap-1.5 ${
                  currentPage.includes('dashboard')
                    ? 'text-indigo-600 bg-indigo-50/80 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </button>
            )}
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-3 p-1.5 pr-3 rounded-full border border-slate-200 hover:bg-slate-50 transition cursor-pointer"
                  id="user-profile-menu-button"
                >
                  <img
                    src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.fullName}`}
                    alt={user.fullName}
                    className="w-8 h-8 rounded-full object-cover border border-slate-200"
                  />
                  <div className="text-left leading-tight hidden lg:block">
                    <span className="block text-xs font-semibold text-slate-800 line-clamp-1 max-w-[120px]">
                      {user.fullName}
                    </span>
                    <span className="text-[10px] text-slate-500 capitalize">{user.role.toLowerCase()}</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-xs font-semibold text-slate-900 line-clamp-1">{user.fullName}</p>
                      <p className="text-[11px] text-slate-500 truncate mb-1.5">{user.email}</p>
                      <RoleBadge role={user.role} />
                    </div>

                    <button
                      onClick={() => handleNav(getDashboardRoute())}
                      className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <LayoutDashboard className="w-4 h-4 text-slate-500" />
                      <span>Vào Dashboard</span>
                    </button>

                    <button
                      onClick={() => handleNav('courses')}
                      className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <BookOpen className="w-4 h-4 text-slate-500" />
                      <span>Danh Sách Khóa Học</span>
                    </button>

                    <div className="border-t border-slate-100 my-1" />

                    <button
                      onClick={() => {
                        logout();
                        handleNav('home');
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Đăng Xuất</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleNav('login')}
                  leftIcon={<LogIn className="w-4 h-4" />}
                >
                  Đăng Nhập
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleNav('register')}
                >
                  Đăng Ký
                </Button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
              aria-label="Mở menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white px-4 pt-2 pb-6 space-y-3">
          {user && (
            <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-3 border border-slate-200/70 mb-2">
              <img
                src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.fullName}`}
                alt={user.fullName}
                className="w-10 h-10 rounded-full object-cover"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">{user.fullName}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
              <RoleBadge role={user.role} />
            </div>
          )}

          <div className="flex flex-col space-y-1">
            <button
              onClick={() => handleNav('home')}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Trang Chủ
            </button>
            <button
              onClick={() => handleNav('courses')}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Khóa Học
            </button>
            {user && (
              <button
                onClick={() => handleNav(getDashboardRoute())}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-indigo-600 bg-indigo-50 font-semibold"
              >
                Vào Dashboard ({user.role})
              </button>
            )}
          </div>

          <div className="border-t border-slate-100 pt-3">
            {user ? (
              <Button
                variant="outline"
                size="sm"
                className="w-full text-rose-600 border-rose-200 hover:bg-rose-50"
                onClick={() => {
                  logout();
                  handleNav('home');
                }}
                leftIcon={<LogOut className="w-4 h-4" />}
              >
                Đăng Xuất
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => handleNav('login')}>
                  Đăng Nhập
                </Button>
                <Button variant="primary" size="sm" onClick={() => handleNav('register')}>
                  Đăng Ký
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
