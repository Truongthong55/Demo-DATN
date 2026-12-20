import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  PlayCircle,
  ShieldCheck,
  Video,
  PlusCircle,
  CalendarClock,
  AlertTriangle,
  RefreshCw,
  Lock,
  ClipboardList,
  Eye,
} from 'lucide-react';
import { courseService } from '../services/courseService.ts';
import { enrollmentService } from '../services/enrollmentService.ts';
import { lessonService } from '../services/lessonService.ts';
import { quizService } from '../services/quizService.ts';
import { Course, Enrollment, Lesson, Quiz } from '../types/index.ts';
import { useAuth } from '../hooks/useAuth.tsx';
import { useToast } from '../hooks/useToast.tsx';
import { Button } from '../components/ui/Button.tsx';
import { LevelBadge } from '../components/ui/Badge.tsx';
import { LessonList } from '../components/course/LessonList.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { LoadingSpinner } from '../components/ui/LoadingSpinner.tsx';
import { ErrorState } from '../components/ui/ErrorState.tsx';
import { VideoPlayer } from '../components/video/VideoPlayer.tsx';
import { LessonFormModal } from '../components/course/LessonFormModal.tsx';
import { CheckoutModal } from '../components/checkout/CheckoutModal.tsx';
import { CourseQuizzesManagerModal } from '../components/quiz/CourseQuizzesManagerModal.tsx';
import { QuizTakeModal } from '../components/quiz/QuizTakeModal.tsx';
import { QuizAttemptDetailModal } from '../components/quiz/QuizAttemptDetailModal.tsx';

interface CourseDetailPageProps {
  courseId: number;
  onBack: () => void;
  onNavigate: (page: string, params?: any) => void;
}

export const CourseDetailPage: React.FC<CourseDetailPageProps> = ({
  courseId,
  onBack,
  onNavigate,
}) => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [enrollmentInfo, setEnrollmentInfo] = useState<Enrollment | null>(null);

  // Lesson preview modal
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [completedLessonIds, setCompletedLessonIds] = useState<number[]>([]);

  // Teacher lesson edit modal
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);

  // Checkout / Renewal modal
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [checkoutMode, setCheckoutMode] = useState<'PURCHASE' | 'RENEWAL'>('PURCHASE');

  // UC-4.1: Course Quizzes state
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [isQuizManagerOpen, setIsQuizManagerOpen] = useState(false);
  const [previewQuizId, setPreviewQuizId] = useState<number | null>(null);
  const [detailAttemptId, setDetailAttemptId] = useState<number | null>(null);

  const canManage = Boolean(
    user && (user.role === 'ADMIN' || (course && course.teacherId === user.id))
  );

  const fetchCourseData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await courseService.getCourseById(courseId);
      const loadedCourse = res.success && res.data ? res.data : null;
      if (loadedCourse) {
        setCourse(loadedCourse);
      }

      let matchedEnrollment: Enrollment | null = null;
      if (user) {
        try {
          const myCoursesRes = await enrollmentService.getMyCourses();
          if (myCoursesRes.success && myCoursesRes.data) {
            matchedEnrollment = myCoursesRes.data.find((e) => e.courseId === courseId) || null;
            setEnrollmentInfo(matchedEnrollment);
            setIsEnrolled(Boolean(matchedEnrollment));
          }

          const progressRes = await enrollmentService.getMyProgress();
          if (progressRes.success && progressRes.data) {
            const completed = progressRes.data
              .filter((p) => p.isCompleted)
              .map((p) => p.lessonId);
            setCompletedLessonIds(completed);
          }
        } catch (e) {
          console.warn('Could not check enrollment status:', e);
        }

        const userCanManage =
          user.role === 'ADMIN' || (loadedCourse && loadedCourse.teacherId === user.id);
        const accessInfo = matchedEnrollment || loadedCourse?.enrollmentAccess || null;
        const userCanViewQuizzes =
          userCanManage || (Boolean(matchedEnrollment) && !Boolean(accessInfo?.isExpired));

        if (userCanViewQuizzes) {
          try {
            setLoadingQuizzes(true);
            const quizRes = await quizService.getQuizzesByCourse(courseId);
            if (quizRes.success && quizRes.data) {
              setQuizzes(quizRes.data);
            }
          } catch {
            setQuizzes([]);
          } finally {
            setLoadingQuizzes(false);
          }
        } else {
          setQuizzes([]);
        }
      } else {
        setEnrollmentInfo(null);
        setIsEnrolled(false);
        setQuizzes([]);
      }
    } catch (err: any) {
      setError(err.message || 'Không thể tải chi tiết khóa học.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourseData();
  }, [courseId, user]);

  const accessState = enrollmentInfo || course?.enrollmentAccess || null;
  const isExpired = Boolean(!canManage && isEnrolled && accessState?.isExpired);
  const isLifetime = Boolean(isEnrolled && accessState?.isLifetime);
  const daysRemaining = accessState?.daysRemaining ?? null;

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return 'Không giới hạn';
    try {
      return new Date(dateStr).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return String(dateStr);
    }
  };

  const handleOpenCheckout = (mode: 'PURCHASE' | 'RENEWAL' = 'PURCHASE') => {
    if (!user) {
      addToast('Vui lòng đăng nhập tài khoản để đăng ký khóa học này.', 'info');
      onNavigate('login');
      return;
    }

    if (user.role !== 'STUDENT') {
      addToast(
        `Tài khoản của bạn (${user.role}) không phải là Học viên. Chỉ Học viên mới có thể thực hiện thanh toán khóa học.`,
        'warning'
      );
      return;
    }

    setCheckoutMode(mode);
    setIsCheckoutModalOpen(true);
  };

  const handleToggleLesson = async (lessonId: number, isCompleted: boolean) => {
    if (!user) {
      addToast('Vui lòng đăng nhập để lưu tiến độ học tập.', 'info');
      return;
    }

    if (isExpired) {
      addToast('Khóa học đã hết hạn truy cập. Vui lòng gia hạn để tiếp tục học và cập nhật tiến độ.', 'warning');
      return;
    }

    try {
      await enrollmentService.toggleLesson(lessonId, isCompleted);
      setCompletedLessonIds((prev) =>
        isCompleted ? [...prev, lessonId] : prev.filter((id) => id !== lessonId)
      );
      addToast(
        isCompleted ? 'Đã ghi nhận hoàn thành bài học!' : 'Đã bỏ đánh dấu hoàn thành.',
        'success'
      );
    } catch (err: any) {
      addToast(err.message || 'Không thể cập nhật tiến độ.', 'error');
    }
  };

  const handleDeleteLesson = async (lessonId: number) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa bài học này khỏi khóa học?')) return;
    try {
      await lessonService.deleteLesson(lessonId);
      addToast('Đã xóa bài học thành công.', 'success');
      fetchCourseData();
    } catch (err: any) {
      addToast(err.message || 'Lỗi khi xóa bài học.', 'error');
    }
  };

  if (loading) {
    return <LoadingSpinner message="Đang tải thông tin khóa học..." />;
  }

  if (error || !course) {
    return <ErrorState message={error || 'Khóa học không tồn tại.'} onRetry={fetchCourseData} />;
  }

  const formatPrice = (price: number) => {
    if (price === 0) return 'Miễn phí';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const lessons = course.lessons || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Back button */}
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại danh sách khóa học</span>
      </button>

      {/* Expired Warning Banner for Enrolled Student */}
      {isExpired && (
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-rose-100 text-rose-600 shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-rose-900">
                Thời hạn truy cập khóa học đã hết hạn
              </h3>
              <p className="text-xs sm:text-sm text-rose-700 leading-relaxed">
                Khóa học đã hết hạn vào lúc <strong>{formatDate(accessState?.expiresAt)}</strong>. Nội dung bài giảng & video tạm thời bị khóa. Tiến độ học tập đã hoàn thành ({enrollmentInfo?.progress ?? 0}%) vẫn được bảo toàn nguyên vẹn.
              </p>
            </div>
          </div>
          <Button
            className="shrink-0"
            leftIcon={<RefreshCw className="w-4 h-4" />}
            onClick={() => handleOpenCheckout('RENEWAL')}
          >
            Gia hạn khóa học
          </Button>
        </div>
      )}

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Course details & syllabus */}
        <div className="lg:col-span-8 space-y-8">
          {/* Header Info */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <LevelBadge level={course.level} size="md" />
              {course.category && (
                <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
                  {course.category.name}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                <CalendarClock className="w-3.5 h-3.5 text-indigo-600" />
                Thời hạn học: {course.accessDurationDays || 90} ngày
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight leading-snug font-['Outfit']">
              {course.title}
            </h1>

            <p className="text-base text-slate-600 leading-relaxed">
              {course.description}
            </p>

            {/* Instructor badge */}
            {course.teacher && (
              <div className="flex items-center gap-3 pt-2">
                <img
                  src={course.teacher.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${course.teacher.fullName}`}
                  alt={course.teacher.fullName}
                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <p className="text-xs text-slate-400 font-medium">Giảng viên phụ trách</p>
                  <p className="text-sm font-bold text-slate-800">{course.teacher.fullName}</p>
                </div>
              </div>
            )}
          </div>

          {/* Video preview or Course Banner */}
          <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-950 relative">
            <img
              src={course.thumbnail}
              alt={course.title}
              className="w-full h-72 sm:h-96 object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/20 to-transparent flex items-center justify-center">
              {lessons.length > 0 && (
                isExpired ? (
                  <button
                    onClick={() => handleOpenCheckout('RENEWAL')}
                    className="group flex items-center gap-3 px-5 py-3 rounded-full bg-rose-600/95 backdrop-blur-md text-white font-bold text-sm shadow-xl hover:bg-rose-700 transition cursor-pointer"
                  >
                    <Lock className="w-5 h-5" />
                    <span>Khóa học đã hết hạn — Gia hạn để mở khóa</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      if (!lessons[0].isLocked) {
                        setActiveLesson(lessons[0]);
                      } else {
                        handleOpenCheckout('PURCHASE');
                      }
                    }}
                    className="group flex items-center gap-3 px-5 py-3 rounded-full bg-white/90 backdrop-blur-md text-slate-900 font-bold text-sm shadow-xl hover:bg-white hover:scale-105 transition cursor-pointer"
                  >
                    <PlayCircle className="w-6 h-6 text-indigo-600 fill-indigo-50 group-hover:scale-110 transition-transform" />
                    <span>Xem Video Bài Giảng Mẫu</span>
                  </button>
                )
              )}
            </div>
          </div>

          {/* Learning Objectives */}
          <div className="p-6 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-3">
            <h3 className="text-base font-bold text-indigo-950">Bạn sẽ học được gì từ khóa học này?</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Nắm vững các cấu trúc ngữ pháp & từ vựng bám sát cấp độ {course.level}.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Rèn luyện phản xạ nghe - hiểu với người bản xứ qua các tình huống thực tế.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Tự tin vượt qua các bài kiểm tra đánh giá năng lực theo chuẩn CEFR.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Được cung cấp toàn bộ tài liệu giảng dạy, bài tập và đáp án giải chi tiết.</span>
              </div>
            </div>
          </div>

          {/* Syllabus / Lessons */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-slate-900 font-['Outfit']">
                  Giáo Trình Khóa Học ({lessons.length} bài học)
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  Thời lượng nội dung: {course.duration} • Thời hạn truy cập: {course.accessDurationDays || 90} ngày
                </span>
              </div>

              {canManage && (
                <Button
                  size="sm"
                  leftIcon={<PlusCircle className="w-4 h-4" />}
                  onClick={() => {
                    setEditingLesson(null);
                    setIsLessonModalOpen(true);
                  }}
                >
                  Thêm bài học mới
                </Button>
              )}
            </div>

            <LessonList
              lessons={lessons}
              completedLessonIds={completedLessonIds}
              onSelectLesson={(lesson) => setActiveLesson(lesson)}
              onLockedLessonClick={() => {
                if (isExpired) {
                  addToast('Khóa học đã hết hạn. Vui lòng gia hạn khóa học để tiếp tục xem bài giảng.', 'warning');
                  handleOpenCheckout('RENEWAL');
                } else {
                  addToast('Vui lòng đăng ký khóa học để mở khóa toàn bộ bài giảng.', 'info');
                  handleOpenCheckout('PURCHASE');
                }
              }}
              canCheck={isEnrolled}
              isCourseExpired={isExpired}
              onToggleCheck={handleToggleLesson}
              canManage={canManage}
              onEditLesson={(lesson) => {
                setEditingLesson(lesson);
                setIsLessonModalOpen(true);
              }}
              onDeleteLesson={handleDeleteLesson}
            />
          </div>

          {/* UC-4.1: Course Quizzes Section */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-slate-900 font-['Outfit']">
                  Bài Kiểm Tra Khóa Học
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {canManage
                    ? 'Quản lý đề kiểm tra trắc nghiệm (bản nháp và bản đã xuất bản)'
                    : 'Các bài kiểm tra trắc nghiệm đã xuất bản dành cho học viên trong khóa học'}
                </p>
              </div>

              {canManage && (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<ClipboardList className="w-4 h-4" />}
                  onClick={() => setIsQuizManagerOpen(true)}
                >
                  Quản lý bài kiểm tra
                </Button>
              )}
            </div>

            {!user ? (
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Đăng nhập và đăng ký khóa học để xem các bài kiểm tra trắc nghiệm.</span>
                </div>
                <Button size="sm" variant="outline" onClick={() => onNavigate('login')}>
                  Đăng nhập
                </Button>
              </div>
            ) : !canManage && !isEnrolled ? (
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Bạn cần đăng ký khóa học này để truy cập bài kiểm tra.</span>
                </div>
              </div>
            ) : isExpired ? (
              <div className="p-5 rounded-xl border border-rose-200 bg-rose-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm text-rose-800">
                  <Lock className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Bài kiểm tra đã tạm khóa vì thời hạn học của bạn đã hết.</span>
                </div>
                <Button size="sm" onClick={() => handleOpenCheckout('RENEWAL')}>
                  Gia hạn khóa học
                </Button>
              </div>
            ) : loadingQuizzes ? (
              <LoadingSpinner message="Đang tải bài kiểm tra..." />
            ) : quizzes.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center text-sm text-slate-500">
                {canManage
                  ? 'Chưa có bài kiểm tra nào. Bấm "Quản lý bài kiểm tra" để tạo đề mới.'
                  : 'Khóa học hiện chưa có bài kiểm tra nào được xuất bản.'}
              </div>
            ) : (
              <div className="space-y-3">
                {quizzes.map((quiz) => (
                  <div
                    key={quiz.id}
                    className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900">{quiz.title}</h4>
                        {canManage && (
                          <span
                            className={`text-xs font-semibold ${
                              quiz.status === 'PUBLISHED' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            · {quiz.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}
                          </span>
                        )}
                      </div>
                      {quiz.description && (
                        <p className="text-xs text-slate-500 line-clamp-2">{quiz.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span>{quiz.questionsCount ?? quiz.questions?.length ?? 0} câu hỏi</span>
                        <span aria-hidden="true">·</span>
                        <span>Tổng {quiz.totalPoints ?? 0} điểm</span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {canManage ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setIsQuizManagerOpen(true)}
                        >
                          Chỉnh sửa đề
                        </Button>
                      ) : quiz.myAttempt ? (
                        <div className="flex flex-col sm:items-end gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              <span>Đã hoàn thành</span>
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setDetailAttemptId(quiz.myAttempt!.id)}
                            >
                              Xem kết quả &amp; AI giải thích
                            </Button>
                          </div>
                          <span className="text-xs text-slate-600 font-semibold tabular-nums">
                            Điểm: {quiz.myAttempt.totalScore}/{quiz.myAttempt.maxScore} ({quiz.myAttempt.correctCount}/{quiz.myAttempt.totalQuestions} câu đúng)
                          </span>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          leftIcon={<PlayCircle className="w-4 h-4" />}
                          onClick={() => setPreviewQuizId(quiz.id)}
                        >
                          Làm bài kiểm tra
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Card: Pricing & Enrollment / Expiration Action */}
        <div className="lg:col-span-4 sticky top-24">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-6 space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                {isEnrolled ? 'Học phí / Phí gia hạn' : 'Học phí khóa học'}
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-indigo-600 font-['Outfit']">
                  {formatPrice(course.price)}
                </span>
                {course.price > 0 && !isEnrolled && (
                  <span className="text-xs text-slate-400 line-through">
                    {formatPrice(course.price * 1.3)}
                  </span>
                )}
              </div>
            </div>

            {/* Access Status Panel for Enrolled Student */}
            {isEnrolled && accessState ? (
              <div className="space-y-3">
                <div
                  className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                    isExpired
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1.5">
                      {isExpired ? (
                        <AlertTriangle className="w-4 h-4 text-rose-600" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      )}
                      <span>
                        {isExpired
                          ? 'Đã hết hạn truy cập'
                          : isLifetime
                          ? 'Còn hạn (Không giới hạn)'
                          : `Còn hạn (${daysRemaining} ngày)`}
                      </span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        isExpired
                          ? 'bg-rose-100 text-rose-800 border-rose-300'
                          : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      }`}
                    >
                      {isExpired ? 'HẾT HẠN' : 'CÒN HẠN'}
                    </span>
                  </div>

                  {accessState.startDate && (
                    <div className="flex justify-between text-[11px] opacity-90">
                      <span>Ngày bắt đầu:</span>
                      <span className="font-semibold">{formatDate(accessState.startDate)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[11px] opacity-90">
                    <span>Ngày hết hạn:</span>
                    <span className="font-semibold">
                      {isLifetime ? 'Vĩnh viễn (Ghi danh cũ)' : formatDate(accessState.expiresAt)}
                    </span>
                  </div>
                </div>

                {isExpired ? (
                  <Button
                    className="w-full"
                    size="lg"
                    leftIcon={<RefreshCw className="w-4 h-4" />}
                    onClick={() => handleOpenCheckout('RENEWAL')}
                  >
                    Gia hạn khóa học (+{course.accessDurationDays || 90} ngày)
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <Button
                      className="w-full"
                      size="lg"
                      onClick={() => onNavigate('student-dashboard')}
                    >
                      Vào Học Ngay
                    </Button>
                    <Button
                      className="w-full"
                      variant="outline"
                      size="sm"
                      leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                      onClick={() => handleOpenCheckout('RENEWAL')}
                    >
                      Gia hạn khóa học (+{course.accessDurationDays || 90} ngày)
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <Button
                className="w-full"
                size="lg"
                onClick={() => handleOpenCheckout('PURCHASE')}
              >
                Đăng ký khóa học
              </Button>
            )}

            {/* Feature checklist */}
            <div className="space-y-3 pt-4 border-t border-slate-100 text-xs text-slate-600">
              <p className="font-bold text-slate-800 text-xs uppercase tracking-wider">Khóa học bao gồm:</p>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Thời lượng nội dung: <strong>{course.duration}</strong></span>
              </div>
              <div className="flex items-center gap-2.5">
                <CalendarClock className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>Thời hạn truy cập: <strong>{course.accessDurationDays || 90} ngày</strong></span>
              </div>
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Số lượng bài học: <strong>{lessons.length} chuyên đề</strong></span>
              </div>
              <div className="flex items-center gap-2.5">
                <Video className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Video bài giảng chất lượng cao Full HD</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Theo dõi tiến độ học tập trên Student Dashboard</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Lesson Modal Viewer */}
      <Modal
        isOpen={Boolean(activeLesson)}
        onClose={() => setActiveLesson(null)}
        title={activeLesson ? activeLesson.title : ''}
        maxWidth="2xl"
      >
        {activeLesson && (
          <div className="space-y-5">
            <VideoPlayer videoUrl={activeLesson.videoUrl} title={activeLesson.title} />

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-900">Nội dung chi tiết & Ghi chú bài giảng:</h4>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {activeLesson.content}
              </div>
            </div>

            {isEnrolled && !isExpired && (
              <div className="pt-2 flex justify-between items-center border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  Trạng thái: {completedLessonIds.includes(activeLesson.id) ? '✅ Đã hoàn thành' : '⏳ Đang học'}
                </span>
                <Button
                  size="sm"
                  variant={completedLessonIds.includes(activeLesson.id) ? 'outline' : 'primary'}
                  onClick={() => {
                    const isCompleted = !completedLessonIds.includes(activeLesson.id);
                    handleToggleLesson(activeLesson.id, isCompleted);
                  }}
                >
                  {completedLessonIds.includes(activeLesson.id)
                    ? 'Bỏ đánh dấu hoàn thành'
                    : 'Đánh dấu đã hoàn thành'}
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Lesson Form Modal for Teacher/Admin */}
      {isLessonModalOpen && course && (
        <LessonFormModal
          isOpen={isLessonModalOpen}
          onClose={() => setIsLessonModalOpen(false)}
          courseId={course.id}
          lesson={editingLesson}
          onSuccess={fetchCourseData}
        />
      )}

      {/* Checkout & Course Renewal Modal */}
      {course && (
        <CheckoutModal
          isOpen={isCheckoutModalOpen}
          mode={checkoutMode}
          onClose={() => {
            setIsCheckoutModalOpen(false);
            fetchCourseData();
          }}
          courseId={course.id}
          onPaymentSuccess={(tx) => {
            addToast(
              checkoutMode === 'RENEWAL'
                ? `Gia hạn thành công (${tx.code})! Thời hạn học đã được cộng thêm.`
                : `Thanh toán thành công (${tx.code})! Khóa học đã được kích hoạt.`,
              'success'
            );
            fetchCourseData();
          }}
        />
      )}

      {/* UC-4.1: Quiz Manager Modal for Teacher / Admin */}
      {canManage && course && (
        <CourseQuizzesManagerModal
          isOpen={isQuizManagerOpen}
          onClose={() => setIsQuizManagerOpen(false)}
          course={course}
          onUpdated={fetchCourseData}
        />
      )}

      {/* UC-4.2: Interactive Quiz Taking & Auto-Grading Modal for Student */}
      <QuizTakeModal
        isOpen={Boolean(previewQuizId)}
        onClose={() => setPreviewQuizId(null)}
        quizId={previewQuizId}
        onSubmitted={() => fetchCourseData()}
        onViewDetail={(attemptId) => {
          setPreviewQuizId(null);
          setDetailAttemptId(attemptId);
        }}
      />

      {/* UC-4.3: Quiz Attempt Detail & On-Demand AI Explanation Modal */}
      <QuizAttemptDetailModal
        isOpen={Boolean(detailAttemptId)}
        onClose={() => setDetailAttemptId(null)}
        attemptId={detailAttemptId}
        canRequestAi={user?.role === 'STUDENT'}
      />
    </div>
  );
};
