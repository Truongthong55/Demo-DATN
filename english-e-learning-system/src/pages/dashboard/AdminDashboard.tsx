import React, { useState, useEffect } from 'react';
import {
  Users,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  Search,
  Trash2,
  CheckCircle2,
  Receipt,
  Eye,
  AlertCircle,
  Edit2,
  CalendarClock,
  ClipboardList,
  ClipboardCheck,
} from 'lucide-react';
import { dashboardService } from '../../services/dashboardService.ts';
import { courseService } from '../../services/courseService.ts';
import { transactionService } from '../../services/transactionService.ts';
import { quizService } from '../../services/quizService.ts';
import { AdminStats, Category, Course, QuizAttempt, Transaction } from '../../types/index.ts';
import { useToast } from '../../hooks/useToast.tsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table.tsx';
import { RoleBadge, LevelBadge } from '../../components/ui/Badge.tsx';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner.tsx';
import { ErrorState } from '../../components/ui/ErrorState.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { TransactionDetailModal } from '../../components/checkout/TransactionDetailModal.tsx';
import { CourseEditModal } from '../../components/course/CourseEditModal.tsx';
import { CourseQuizzesManagerModal } from '../../components/quiz/CourseQuizzesManagerModal.tsx';
import { QuizAttemptDetailModal } from '../../components/quiz/QuizAttemptDetailModal.tsx';

interface AdminDashboardProps {
  activeTab: string;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ activeTab }) => {
  const { addToast } = useToast();
  const [data, setData] = useState<AdminStats | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search in user/course tables
  const [userSearch, setUserSearch] = useState('');
  const [courseSearch, setCourseSearch] = useState('');

  // 3.1: Course edit modal state for Admin
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [isEditCourseOpen, setIsEditCourseOpen] = useState(false);

  // UC-4.1: Quiz manager modal state for Admin
  const [quizManagingCourse, setQuizManagingCourse] = useState<Course | null>(null);
  const [isQuizManagerOpen, setIsQuizManagerOpen] = useState(false);

  // 2.6: Admin Transaction Management state
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [transactionsError, setTransactionsError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SUCCESS' | 'FAILED' | 'PENDING'>('ALL');
  const [transactionSearch, setTransactionSearch] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // UC-4.3: System-wide quiz results state
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [loadingQuizAttempts, setLoadingQuizAttempts] = useState(false);
  const [quizAttemptsError, setQuizAttemptsError] = useState<string | null>(null);
  const [attemptCourseFilter, setAttemptCourseFilter] = useState<string>('');
  const [attemptSearch, setAttemptSearch] = useState('');
  const [selectedAttemptId, setSelectedAttemptId] = useState<number | null>(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const [statsRes, catsRes] = await Promise.all([
        dashboardService.getAdminStats(),
        courseService.getCategories(),
      ]);
      if (statsRes.success && statsRes.data) {
        setData(statsRes.data);
      }
      if (catsRes.success && catsRes.data) {
        setCategories(catsRes.data);
      }
    } catch (err: any) {
      setError(err.message || 'Lỗi tải thông tin quản trị.');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      setLoadingTransactions(true);
      setTransactionsError(null);
      const res = await transactionService.getAllTransactions({
        status: statusFilter,
        search: transactionSearch,
      });
      if (res.success && res.data) {
        setTransactions(res.data);
      }
    } catch (err: any) {
      setTransactionsError(err.message || 'Lỗi tải danh sách giao dịch hệ thống.');
    } finally {
      setLoadingTransactions(false);
    }
  };

  const fetchQuizAttempts = async () => {
    try {
      setLoadingQuizAttempts(true);
      setQuizAttemptsError(null);
      const res = await quizService.getManagedQuizAttempts({
        courseId: attemptCourseFilter ? Number(attemptCourseFilter) : undefined,
        search: attemptSearch || undefined,
      });
      if (res.success && res.data) {
        setQuizAttempts(res.data);
      }
    } catch (err: any) {
      setQuizAttemptsError(err.message || 'Lỗi tải kết quả kiểm tra toàn hệ thống.');
    } finally {
      setLoadingQuizAttempts(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchTransactions();
    fetchQuizAttempts();
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [statusFilter, transactionSearch, activeTab]);

  useEffect(() => {
    if (activeTab === 'quiz-results' || activeTab === 'overview') {
      fetchQuizAttempts();
    }
  }, [attemptCourseFilter, attemptSearch, activeTab]);

  const handleDeleteCourse = async (courseId: number) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa khóa học này?')) return;
    try {
      await courseService.deleteCourse(courseId);
      addToast('Đã xóa khóa học thành công.', 'success');
      fetchStats();
    } catch (err: any) {
      addToast(err.message || 'Không thể xóa khóa học.', 'error');
    }
  };

  if (loading) return <LoadingSpinner message="Đang tải dữ liệu quản trị viên..." />;
  if (error || !data) return <ErrorState message={error || 'Không có dữ liệu'} onRetry={fetchStats} />;

  const { stats, recentUsers, courses } = data;

  const filteredUsers = recentUsers.filter(
    (u) =>
      u.fullName.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredCourses = courses.filter((c) =>
    c.title.toLowerCase().includes(courseSearch.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-['Outfit']">
          Bảng Điều Khiển Quản Trị Hệ Thống (Admin)
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Giám sát toàn diện người dùng, khóa học, thời hạn truy cập và lịch sử giao dịch.
        </p>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Tổng Người Dùng</span>
            <Users className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 font-['Outfit']">{stats.totalUsers}</p>
          <div className="text-[11px] text-slate-500 flex gap-2">
            <span>{stats.roleCounts.STUDENT} Học viên</span>
            <span>•</span>
            <span>{stats.roleCounts.TEACHER} Giảng viên</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Tổng Khóa Học</span>
            <BookOpen className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 font-['Outfit']">{stats.totalCourses}</p>
          <p className="text-[11px] text-slate-500">Bao phủ 6 cấp độ A1 đến C2</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Tổng Lượt Đăng Ký</span>
            <GraduationCap className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 font-['Outfit']">{stats.totalEnrollments}</p>
          <p className="text-[11px] text-slate-500">Lượt ghi danh khóa học</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Trạng Thái Hệ Thống</span>
            <ShieldCheck className="w-5 h-5 text-sky-600" />
          </div>
          <p className="text-xl font-bold text-emerald-600 flex items-center gap-1.5 pt-1">
            <CheckCircle2 className="w-5 h-5" /> Hoạt động ổn định
          </p>
          <p className="text-[11px] text-slate-500">API + Database Postgres/Prisma</p>
        </div>
      </div>

      {/* Tab: Users Management */}
      {(activeTab === 'users' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 font-['Outfit']">
                Danh Sách Người Dùng Hệ Thống
              </h3>
              <p className="text-xs text-slate-500">
                Quản lý các tài khoản Admin, Giảng viên và Học viên
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm người dùng..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã ID</TableHead>
                <TableHead>Họ và Tên</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Vai Trò (Role)</TableHead>
                <TableHead>Ngày Tạo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-mono text-xs text-slate-500">#{user.id}</TableCell>
                  <TableCell className="font-semibold text-slate-900 flex items-center gap-2">
                    <img
                      src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.fullName}`}
                      alt={user.fullName}
                      className="w-7 h-7 rounded-full border border-slate-200 object-cover"
                    />
                    <span>{user.fullName}</span>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">{user.email}</TableCell>
                  <TableCell>
                    <RoleBadge role={user.role} />
                  </TableCell>
                  <TableCell className="text-xs text-slate-500">
                    {new Date(user.createdAt).toLocaleDateString('vi-VN')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Tab: Courses Management */}
      {(activeTab === 'courses' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 font-['Outfit']">
                Quản Lý Khóa Học Trong Hệ Thống
              </h3>
              <p className="text-xs text-slate-500">
                Kiểm duyệt danh sách giáo trình và cấu hình thời hạn truy cập cho từng khóa học
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm khóa học..."
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Khóa Học</TableHead>
                <TableHead>Cấp Độ</TableHead>
                <TableHead>Thời Hạn</TableHead>
                <TableHead>Giảng Viên</TableHead>
                <TableHead>Học Phí</TableHead>
                <TableHead className="text-right">Hành Động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCourses.map((course) => (
                <TableRow key={course.id}>
                  <TableCell>
                    <div>
                      <span className="font-semibold text-slate-900 line-clamp-1">{course.title}</span>
                      <span className="text-[11px] text-slate-500">
                        {course.category?.name || 'N/A'} • {course.duration}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <LevelBadge level={course.level} />
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                      <CalendarClock className="w-3 h-3" />
                      {course.accessDurationDays || 90} ngày
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {course.teacher?.fullName || 'N/A'}
                  </TableCell>
                  <TableCell className="text-xs font-bold text-indigo-600">
                    {course.price === 0
                      ? 'Miễn phí'
                      : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(course.price)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => {
                          setQuizManagingCourse(course);
                          setIsQuizManagerOpen(true);
                        }}
                        className="px-2 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition cursor-pointer inline-flex items-center gap-1"
                        title="Quản lý bài kiểm tra của khóa học"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>Bài kiểm tra</span>
                      </button>
                      <button
                        onClick={() => {
                          setEditingCourse(course);
                          setIsEditCourseOpen(true);
                        }}
                        className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                        title="Chỉnh sửa khóa học & thời hạn"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCourse(course.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        title="Xóa khóa học"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Tab: 2.6 & 3.3 Quản Lý Giao Dịch Hệ Thống */}
      {(activeTab === 'transactions' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-['Outfit']">
                  Quản Lý Giao Dịch & Gia Hạn (Admin)
                </h3>
                <p className="text-xs text-slate-500">
                  Giám sát các hóa đơn mua khóa học mới và gia hạn thời hạn truy cập của học viên
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchTransactions}
              isLoading={loadingTransactions}
            >
              Làm mới dữ liệu
            </Button>
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Tổng Số Giao Dịch
              </p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 font-['Outfit']">
                {transactions.length}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <p className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">
                Doanh Thu Thành Công
              </p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1 font-['Outfit']">
                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                  transactions
                    .filter((t) => t.status === 'SUCCESS')
                    .reduce((sum, t) => sum + (t.amount || 0), 0)
                )}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-100">
              <p className="text-[11px] font-semibold text-blue-800 uppercase tracking-wider">
                Thành Công (SUCCESS)
              </p>
              <p className="text-2xl font-extrabold text-blue-700 mt-1 font-['Outfit']">
                {transactions.filter((t) => t.status === 'SUCCESS').length}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-100">
              <p className="text-[11px] font-semibold text-purple-800 uppercase tracking-wider">
                Giao Dịch Gia Hạn
              </p>
              <p className="text-2xl font-extrabold text-purple-700 mt-1 font-['Outfit']">
                {transactions.filter((t) => t.type === 'RENEWAL').length}
              </p>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200">
              {(['ALL', 'SUCCESS', 'FAILED'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL'
                    ? 'Tất cả'
                    : st === 'SUCCESS'
                    ? 'Thành công'
                    : 'Thất bại'}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm mã GD, email hoặc khóa học..."
                value={transactionSearch}
                onChange={(e) => setTransactionSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Table or Empty State */}
          {loadingTransactions ? (
            <div className="py-12 text-center">
              <LoadingSpinner message="Đang tải danh sách giao dịch..." />
            </div>
          ) : transactionsError ? (
            <ErrorState message={transactionsError} onRetry={fetchTransactions} />
          ) : transactions.length === 0 ? (
            <EmptyState
              title="Không tìm thấy giao dịch nào"
              description="Chưa có dữ liệu giao dịch phù hợp với bộ lọc tìm kiếm hiện tại."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã Giao Dịch</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Học Viên</TableHead>
                  <TableHead>Khóa Học</TableHead>
                  <TableHead>Số Tiền</TableHead>
                  <TableHead>Phương Thức</TableHead>
                  <TableHead>Trạng Thái</TableHead>
                  <TableHead>Thời Gian</TableHead>
                  <TableHead className="text-right">Hành Động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-mono text-xs font-bold text-slate-900">
                      {tx.code}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded border whitespace-nowrap ${
                          tx.type === 'RENEWAL'
                            ? 'text-purple-700 bg-purple-50 border-purple-200'
                            : 'text-indigo-700 bg-indigo-50 border-indigo-200'
                        }`}
                      >
                        {tx.type === 'RENEWAL' ? 'Gia hạn' : 'Mua mới'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <img
                          src={
                            tx.user?.avatar ||
                            `https://api.dicebear.com/7.x/avataaars/svg?seed=${tx.user?.fullName || 'student'}`
                          }
                          alt={tx.user?.fullName}
                          className="w-7 h-7 rounded-full border border-slate-200 object-cover"
                        />
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-900 text-xs block">
                            {tx.user?.fullName || `User #${tx.userId}`}
                          </span>
                          <span className="text-[11px] text-slate-500 block truncate max-w-[150px]">
                            {tx.user?.email || 'N/A'}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 max-w-[200px]">
                        {tx.course?.thumbnail && (
                          <img
                            src={tx.course.thumbnail}
                            alt={tx.course.title}
                            className="w-8 h-7 rounded object-cover border border-slate-200 shrink-0"
                          />
                        )}
                        <span className="text-xs font-medium text-slate-800 line-clamp-1 truncate">
                          {tx.course?.title || `Khóa #${tx.courseId}`}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-bold text-indigo-600 whitespace-nowrap">
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(tx.amount)}
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-slate-700">
                        {tx.paymentMethod === 'MOCK_BANKING'
                          ? 'VietQR / Banking'
                          : tx.paymentMethod === 'MOCK_MOMO'
                          ? 'Ví MoMo'
                          : 'Cổng VNPAY'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1 font-bold text-xs px-2.5 py-0.5 rounded-full border ${
                          tx.status === 'SUCCESS'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : tx.status === 'FAILED'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {tx.status === 'SUCCESS' && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                        {tx.status === 'FAILED' && <AlertCircle className="w-3 h-3 text-rose-600" />}
                        {tx.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleDateString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setSelectedTx(tx);
                          setIsDetailModalOpen(true);
                        }}
                      >
                        Chi tiết
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      )}

      {/* Tab: UC-4.3 Kết quả kiểm tra toàn hệ thống */}
      {(activeTab === 'quiz-results' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-['Outfit']">
                  Kết Quả Bài Kiểm Tra Toàn Hệ Thống (Admin)
                </h3>
                <p className="text-xs text-slate-500">
                  Theo dõi toàn bộ lượt làm bài kiểm tra của học viên trên tất cả khóa học
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchQuizAttempts}
              isLoading={loadingQuizAttempts}
            >
              Làm mới dữ liệu
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={attemptCourseFilter}
              onChange={(e) => setAttemptCourseFilter(e.target.value)}
              className="sm:w-64 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Tất cả khóa học</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm học viên, email hoặc bài kiểm tra..."
                value={attemptSearch}
                onChange={(e) => setAttemptSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {loadingQuizAttempts ? (
            <div className="py-10 text-center">
              <LoadingSpinner message="Đang tải kết quả bài kiểm tra..." />
            </div>
          ) : quizAttemptsError ? (
            <ErrorState message={quizAttemptsError} onRetry={fetchQuizAttempts} />
          ) : quizAttempts.length === 0 ? (
            <EmptyState
              title="Chưa có kết quả bài kiểm tra nào"
              description="Chưa có dữ liệu bài làm phù hợp với bộ lọc hiện tại."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Học Viên</TableHead>
                  <TableHead>Khóa Học</TableHead>
                  <TableHead>Bài Kiểm Tra</TableHead>
                  <TableHead>Điểm Số</TableHead>
                  <TableHead>Đúng / Sai</TableHead>
                  <TableHead>Thời Gian Nộp</TableHead>
                  <TableHead className="text-right">Hành Động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quizAttempts.map((attempt) => {
                  const pct =
                    attempt.percentage ??
                    (attempt.maxScore > 0
                      ? Math.round((attempt.totalScore / attempt.maxScore) * 100)
                      : 0);
                  return (
                    <TableRow key={attempt.id}>
                      <TableCell>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 text-xs">
                            {attempt.user?.fullName || `Học viên #${attempt.userId}`}
                          </p>
                          {attempt.user?.email && (
                            <p className="text-[11px] text-slate-500 truncate max-w-[160px]">
                              {attempt.user.email}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-slate-700 max-w-[180px]">
                        <span className="line-clamp-1">
                          {attempt.quiz?.course?.title || `Khóa #${attempt.quiz?.courseId || ''}`}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-slate-900">
                        {attempt.quiz?.title || `Bài kiểm tra #${attempt.quizId}`}
                      </TableCell>
                      <TableCell className="text-xs font-bold text-indigo-600 tabular-nums whitespace-nowrap">
                        {attempt.totalScore} / {attempt.maxScore} ({pct}%)
                      </TableCell>
                      <TableCell className="text-xs tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-emerald-700">{attempt.correctCount} đúng</span>
                        <span className="text-slate-400 mx-1">·</span>
                        <span className="font-semibold text-rose-700">{attempt.wrongCount} sai</span>
                      </TableCell>
                      <TableCell className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {new Date(attempt.submittedAt).toLocaleString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                          onClick={() => setSelectedAttemptId(attempt.id)}
                        >
                          Xem chi tiết
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      )}

      {/* Transaction Detail Receipt Modal for Admin */}
      <TransactionDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedTx(null);
        }}
        transaction={selectedTx}
      />

      {/* Course Edit Modal for Admin (3.1) */}
      <CourseEditModal
        isOpen={isEditCourseOpen}
        onClose={() => {
          setIsEditCourseOpen(false);
          setEditingCourse(null);
        }}
        course={editingCourse}
        categories={categories}
        onSuccess={fetchStats}
      />

      {/* Course Quizzes Manager Modal for Admin (UC-4.1) */}
      <CourseQuizzesManagerModal
        isOpen={isQuizManagerOpen}
        onClose={() => {
          setIsQuizManagerOpen(false);
          setQuizManagingCourse(null);
        }}
        course={quizManagingCourse}
        onUpdated={fetchStats}
      />

      {/* UC-4.3: Quiz Attempt Detail Modal */}
      <QuizAttemptDetailModal
        isOpen={Boolean(selectedAttemptId)}
        onClose={() => setSelectedAttemptId(null)}
        attemptId={selectedAttemptId}
        canRequestAi={false}
      />
    </div>
  );
};
