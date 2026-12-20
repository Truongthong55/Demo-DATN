import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Award,
  TrendingUp,
  ArrowRight,
  Receipt,
  CreditCard,
  Building2,
  Smartphone,
  Eye,
  AlertCircle,
  CalendarClock,
  RefreshCw,
  Lock,
  ClipboardCheck,
  Sparkles,
} from 'lucide-react';
import { dashboardService } from '../../services/dashboardService.ts';
import { enrollmentService } from '../../services/enrollmentService.ts';
import { transactionService } from '../../services/transactionService.ts';
import { quizService } from '../../services/quizService.ts';
import { Course, LessonProgress, QuizAttempt, StudentStats, Transaction } from '../../types/index.ts';
import { useToast } from '../../hooks/useToast.tsx';
import { LevelBadge } from '../../components/ui/Badge.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner.tsx';
import { ErrorState } from '../../components/ui/ErrorState.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table.tsx';
import { TransactionDetailModal } from '../../components/checkout/TransactionDetailModal.tsx';
import { CheckoutModal } from '../../components/checkout/CheckoutModal.tsx';
import { QuizAttemptDetailModal } from '../../components/quiz/QuizAttemptDetailModal.tsx';

interface StudentDashboardProps {
  activeTab: string;
  onSelectCourse: (course: Course) => void;
  onNavigate: (page: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  activeTab,
  onSelectCourse,
  onNavigate,
}) => {
  const { addToast } = useToast();
  const [data, setData] = useState<StudentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progressRecords, setProgressRecords] = useState<LessonProgress[]>([]);

  // 2.5: Student Transaction History state
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [transactionsError, setTransactionsError] = useState<string | null>(null);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // 3.3: Renewal checkout modal state
  const [renewCourseId, setRenewCourseId] = useState<number | null>(null);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);

  // UC-4.3: Student Quiz History state
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [loadingQuizAttempts, setLoadingQuizAttempts] = useState(false);
  const [quizAttemptsError, setQuizAttemptsError] = useState<string | null>(null);
  const [selectedAttemptId, setSelectedAttemptId] = useState<number | null>(null);

  const fetchQuizAttempts = async () => {
    try {
      setLoadingQuizAttempts(true);
      setQuizAttemptsError(null);
      const res = await quizService.getMyQuizAttempts();
      if (res.success && res.data) {
        setQuizAttempts(res.data);
      }
    } catch (err: any) {
      setQuizAttemptsError(err.message || 'Lỗi tải lịch sử bài kiểm tra.');
    } finally {
      setLoadingQuizAttempts(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      setLoadingTransactions(true);
      setTransactionsError(null);
      const res = await transactionService.getMyTransactions();
      if (res.success && res.data) {
        setTransactions(res.data);
      }
    } catch (err: any) {
      setTransactionsError(err.message || 'Lỗi tải lịch sử giao dịch.');
    } finally {
      setLoadingTransactions(false);
    }
  };

  const fetchStudentData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [statsRes, progressRes] = await Promise.all([
        dashboardService.getStudentStats(),
        enrollmentService.getMyProgress(),
      ]);

      if (statsRes.success && statsRes.data) {
        setData(statsRes.data);
      }
      if (progressRes.success && progressRes.data) {
        setProgressRecords(progressRes.data);
      }
    } catch (err: any) {
      setError(err.message || 'Lỗi tải dữ liệu học tập.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentData();
    fetchTransactions();
    fetchQuizAttempts();
  }, []);

  useEffect(() => {
    if (activeTab === 'transactions') {
      fetchTransactions();
    } else if (activeTab === 'quiz-history') {
      fetchQuizAttempts();
    }
  }, [activeTab]);

  const formatPrice = (price: number) => {
    if (price === 0) return 'Miễn phí (0 ₫)';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const formatDate = (dateStr?: string | Date | null) => {
    if (!dateStr) return 'Không giới hạn';
    try {
      const d = new Date(dateStr);
      return d.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return String(dateStr);
    }
  };

  const formatShortDate = (dateStr?: string | Date | null) => {
    if (!dateStr) return 'Không giới hạn';
    try {
      return new Date(dateStr).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return String(dateStr);
    }
  };

  const getMethodBadge = (method: string) => {
    switch (method) {
      case 'MOCK_BANKING':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-800 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
            <Building2 className="w-3 h-3 text-sky-600" />
            VietQR / Banking
          </span>
        );
      case 'MOCK_MOMO':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-pink-800 bg-pink-50 px-2 py-0.5 rounded-md border border-pink-200">
            <Smartphone className="w-3 h-3 text-pink-600" />
            Ví MoMo
          </span>
        );
      case 'MOCK_VNPAY':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
            <CreditCard className="w-3 h-3 text-blue-600" />
            Cổng VNPAY
          </span>
        );
      default:
        return <span className="text-xs text-slate-600">{method}</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Thành công
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            Thất bại
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            {status}
          </span>
        );
    }
  };

  const handleOpenRenewModal = (courseId: number) => {
    setRenewCourseId(courseId);
    setIsRenewModalOpen(true);
  };

  const handleToggleLesson = async (lessonId: number, isCompleted: boolean, isCourseExpired?: boolean) => {
    if (isCourseExpired) {
      addToast('Khóa học đã hết hạn truy cập. Vui lòng gia hạn khóa học để tiếp tục học và cập nhật tiến độ.', 'warning');
      return;
    }

    try {
      await enrollmentService.toggleLesson(lessonId, isCompleted);
      addToast(
        isCompleted ? 'Đã hoàn thành bài học!' : 'Đã bỏ đánh dấu hoàn thành.',
        'success'
      );
      fetchStudentData();
    } catch (err: any) {
      addToast(err.message || 'Không thể cập nhật tiến độ.', 'error');
    }
  };

  if (loading) return <LoadingSpinner message="Đang tải lộ trình học viên..." />;
  if (error || !data) return <ErrorState message={error || 'Không có dữ liệu'} onRetry={fetchStudentData} />;

  const { stats, myEnrollments } = data;
  const completedIds = progressRecords.filter((p) => p.isCompleted).map((p) => p.lessonId);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-['Outfit']">
          Bảng Theo Dõi Học Tập (Student)
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Theo dõi tiến độ, thời hạn truy cập từng khóa học và gia hạn trực tuyến bất kỳ lúc nào.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Khóa Học Đã Tham Gia</span>
            <BookOpen className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 font-['Outfit']">
            {stats.enrolledCoursesCount}
          </p>
          <p className="text-[11px] text-slate-500">Khóa học đã ghi danh</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Bài Học Đã Xong</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 font-['Outfit']">
            {stats.completedLessonsCount}
          </p>
          <p className="text-[11px] text-slate-500">Chuyên đề đã hoàn thành</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Tiến Độ Trung Bình</span>
            <TrendingUp className="w-5 h-5 text-sky-600" />
          </div>
          <p className="text-3xl font-extrabold text-indigo-600 font-['Outfit']">
            {stats.averageProgress}%
          </p>
          <p className="text-[11px] text-slate-500">Mức độ hoàn thành tổng thể</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Khóa Đã Hoàn Tất</span>
            <Award className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 font-['Outfit']">
            {stats.completedCoursesCount}
          </p>
          <p className="text-[11px] text-slate-500">Đạt 100% nội dung</p>
        </div>
      </div>

      {/* Tab: Khóa học của tôi (My Learning) */}
      {(activeTab === 'overview' || activeTab === 'my-learning') && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 font-['Outfit']">
              Khóa Học Của Tôi ({myEnrollments.length})
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigate('courses')}
            >
              Khám phá thêm khóa học
            </Button>
          </div>

          {myEnrollments.length === 0 ? (
            <EmptyState
              title="Chưa tham gia khóa học nào"
              description="Bạn chưa đăng ký khóa học nào. Hãy ghé thăm danh mục khóa học để bắt đầu học nhé!"
              actionText="Xem danh sách khóa học"
              onAction={() => onNavigate('courses')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myEnrollments.map((enrollment) => {
                const course = enrollment.course;
                if (!course) return null;
                const progress = enrollment.progress || 0;
                const isExpired = Boolean(enrollment.isExpired);
                const isLifetime = Boolean(enrollment.isLifetime);

                return (
                  <div
                    key={enrollment.id}
                    className={`bg-white rounded-2xl border overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between ${
                      isExpired ? 'border-rose-200' : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="h-40 relative bg-slate-100">
                        <img
                          src={course.thumbnail}
                          alt={course.title}
                          className={`w-full h-full object-cover ${isExpired ? 'grayscale opacity-80' : ''}`}
                        />
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          <LevelBadge level={course.level} />
                        </div>
                        <div className="absolute top-3 right-3">
                          {isExpired ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-600 text-white shadow-xs">
                              <Lock className="w-3 h-3" />
                              Đã hết hạn
                            </span>
                          ) : isLifetime ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-600 text-white shadow-xs">
                              <CheckCircle2 className="w-3 h-3" />
                              Không giới hạn
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-600 text-white shadow-xs">
                              <CalendarClock className="w-3 h-3" />
                              Còn {enrollment.daysRemaining} ngày
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-5 space-y-3.5">
                        <div>
                          <h4 className="font-bold text-slate-900 line-clamp-1">{course.title}</h4>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                            {course.description}
                          </p>
                        </div>

                        {/* Access duration info */}
                        <div
                          className={`p-2.5 rounded-xl border text-[11px] space-y-1 ${
                            isExpired
                              ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <div className="flex justify-between">
                            <span>Trạng thái quyền học:</span>
                            <span className={`font-bold ${isExpired ? 'text-rose-700' : 'text-emerald-700'}`}>
                              {isExpired ? 'Hết hạn' : 'Còn hạn'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Ngày hết hạn:</span>
                            <span className="font-semibold">
                              {isLifetime ? 'Vĩnh viễn (Ghi danh cũ)' : formatShortDate(enrollment.expiresAt)}
                            </span>
                          </div>
                        </div>

                        {/* Progress bar */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-slate-600">Tiến độ đã lưu:</span>
                            <span className="text-indigo-600 font-bold">{progress}%</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                      {isExpired ? (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onSelectCourse(course)}
                          >
                            Xem chi tiết
                          </Button>
                          <Button
                            size="sm"
                            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                            onClick={() => handleOpenRenewModal(course.id)}
                          >
                            Gia hạn khóa học
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                            onClick={() => handleOpenRenewModal(course.id)}
                          >
                            Gia hạn
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => onSelectCourse(course)}
                            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                          >
                            Vào Học
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab: Tiến độ học tập chi tiết (Checklist) */}
      {(activeTab === 'progress' || activeTab === 'overview') && myEnrollments.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-lg font-bold text-slate-900 font-['Outfit']">
              Bảng Đánh Dấu Tiến Độ Từng Bài Học
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Bạn có thể tích chọn vào các bài học đã học xong để hệ thống tự động cập nhật phần trăm hoàn thành. Tiến độ vẫn được giữ nguyên nếu khóa học hết hạn.
            </p>
          </div>

          <div className="space-y-6">
            {myEnrollments.map((enr) => {
              const course = enr.course;
              if (!course || !course.lessons) return null;
              const isExpired = Boolean(enr.isExpired);

              return (
                <div key={enr.id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <LevelBadge level={course.level} />
                      <h4 className="text-sm font-bold text-slate-900">{course.title}</h4>
                      {isExpired && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                          <Lock className="w-3 h-3" />
                          Đã hết hạn
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-indigo-600">
                        {enr.progress}% Hoàn thành
                      </span>
                      {isExpired && (
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<RefreshCw className="w-3 h-3" />}
                          onClick={() => handleOpenRenewModal(course.id)}
                        >
                          Gia hạn
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {course.lessons.map((lesson) => {
                      const isDone = completedIds.includes(lesson.id);
                      return (
                        <div
                          key={lesson.id}
                          onClick={() => handleToggleLesson(lesson.id, !isDone, isExpired)}
                          className={`p-3 rounded-xl border flex items-center gap-3 transition ${
                            isExpired
                              ? 'bg-slate-50 border-slate-200 text-slate-500 cursor-not-allowed opacity-80'
                              : isDone
                              ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950 cursor-pointer'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 cursor-pointer'
                          }`}
                        >
                          <CheckCircle2
                            className={`w-5 h-5 shrink-0 ${
                              isDone ? 'text-emerald-600 fill-emerald-100' : 'text-slate-300'
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            <p className={`text-xs font-semibold truncate ${isDone ? 'line-through text-slate-500' : ''}`}>
                              {lesson.title}
                            </p>
                            <span className="text-[10px] text-slate-400">{lesson.duration}</span>
                          </div>
                          {isExpired && <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab: Lịch sử giao dịch (2.5 & 3.3) */}
      {(activeTab === 'transactions' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-['Outfit']">
                  Lịch Sử Giao Dịch & Gia Hạn Khóa Học
                </h3>
                <p className="text-xs text-slate-500">
                  Toàn bộ các hóa đơn mua mới và gia hạn khóa học của bạn
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchTransactions}
              isLoading={loadingTransactions}
            >
              Làm mới
            </Button>
          </div>

          {loadingTransactions ? (
            <div className="py-12 text-center">
              <LoadingSpinner message="Đang tải lịch sử giao dịch..." />
            </div>
          ) : transactionsError ? (
            <ErrorState message={transactionsError} onRetry={fetchTransactions} />
          ) : transactions.length === 0 ? (
            <EmptyState
              title="Chưa có giao dịch nào"
              description="Bạn chưa thực hiện thanh toán khóa học nào trên hệ thống."
              actionText="Khám phá khóa học ngay"
              onAction={() => onNavigate('courses')}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã Giao Dịch</TableHead>
                  <TableHead>Loại</TableHead>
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
                    <TableCell className="font-mono text-xs font-bold text-slate-800">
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
                      <div className="flex items-center gap-3">
                        {tx.course?.thumbnail && (
                          <img
                            src={tx.course.thumbnail}
                            alt={tx.course.title}
                            className="w-10 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 text-xs line-clamp-1 max-w-[200px]">
                            {tx.course?.title || `Khóa học #${tx.courseId}`}
                          </p>
                          {tx.course?.level && (
                            <div className="mt-0.5">
                              <LevelBadge level={tx.course.level as any} size="sm" />
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-bold text-indigo-600 text-xs">
                      {formatPrice(tx.amount)}
                    </TableCell>
                    <TableCell>{getMethodBadge(tx.paymentMethod)}</TableCell>
                    <TableCell>{getStatusBadge(tx.status)}</TableCell>
                    <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(tx.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                          onClick={() => {
                            setSelectedTx(tx);
                            setIsReceiptModalOpen(true);
                          }}
                        >
                          Biên lai
                        </Button>
                        {tx.status === 'SUCCESS' && tx.course && (
                          <Button
                            size="sm"
                            onClick={() => onSelectCourse(tx.course!)}
                          >
                            Vào học
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      )}

      {/* Tab: UC-4.3 Lịch sử bài kiểm tra */}
      {(activeTab === 'quiz-history' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-['Outfit']">
                  Lịch Sử Bài Kiểm Tra &amp; AI Giải Thích Lỗi Sai
                </h3>
                <p className="text-xs text-slate-500">
                  Xem lại điểm số, đáp án chi tiết từng câu và nhờ AI giải thích các câu trả lời sai
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchQuizAttempts}
              isLoading={loadingQuizAttempts}
            >
              Làm mới
            </Button>
          </div>

          {loadingQuizAttempts ? (
            <div className="py-10 text-center">
              <LoadingSpinner message="Đang tải lịch sử làm bài kiểm tra..." />
            </div>
          ) : quizAttemptsError ? (
            <ErrorState message={quizAttemptsError} onRetry={fetchQuizAttempts} />
          ) : quizAttempts.length === 0 ? (
            <EmptyState
              title="Chưa có bài kiểm tra nào đã hoàn thành"
              description="Hãy vào khóa học bạn đã đăng ký và làm các bài kiểm tra trắc nghiệm để đánh giá năng lực."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bài Kiểm Tra</TableHead>
                  <TableHead>Khóa Học</TableHead>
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
                      <TableCell className="font-semibold text-slate-900 text-xs">
                        {attempt.quiz?.title || `Bài kiểm tra #${attempt.quizId}`}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <span className="line-clamp-1 max-w-[200px]">
                            {attempt.quiz?.course?.title || `Khóa #${attempt.quiz?.courseId || ''}`}
                          </span>
                          {attempt.quiz?.course?.level && (
                            <LevelBadge level={attempt.quiz.course.level} size="sm" />
                          )}
                        </div>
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
                        {formatDate(attempt.submittedAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<Sparkles className="w-3.5 h-3.5 text-indigo-600" />}
                          onClick={() => setSelectedAttemptId(attempt.id)}
                        >
                          Xem chi tiết &amp; AI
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

      {/* Modal chi tiết biên lai giao dịch */}
      <TransactionDetailModal
        isOpen={isReceiptModalOpen}
        onClose={() => {
          setIsReceiptModalOpen(false);
          setSelectedTx(null);
        }}
        transaction={selectedTx}
        onNavigateToCourse={(courseId) => {
          const matchCourse = myEnrollments.find((e) => e.courseId === courseId)?.course;
          if (matchCourse) {
            onSelectCourse(matchCourse);
          } else {
            onNavigate('courses');
          }
        }}
      />

      {/* Modal gia hạn khóa học (3.3) */}
      {renewCourseId && (
        <CheckoutModal
          isOpen={isRenewModalOpen}
          mode="RENEWAL"
          courseId={renewCourseId}
          onClose={() => {
            setIsRenewModalOpen(false);
            setRenewCourseId(null);
          }}
          onPaymentSuccess={(tx) => {
            addToast(`Gia hạn khóa học thành công (${tx.code})!`, 'success');
            fetchStudentData();
            fetchTransactions();
          }}
        />
      )}

      {/* Modal UC-4.3: Xem chi tiết bài làm & AI giải thích lỗi sai */}
      <QuizAttemptDetailModal
        isOpen={Boolean(selectedAttemptId)}
        onClose={() => setSelectedAttemptId(null)}
        attemptId={selectedAttemptId}
        canRequestAi={true}
      />
    </div>
  );
};
