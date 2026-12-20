  import React, { useState, useEffect } from 'react';
  import { BookOpen, Users, PlusCircle, Trash2, Clock, Award, Video, Edit2, CalendarClock, ClipboardList, ClipboardCheck, Search, Eye } from 'lucide-react';
  import { dashboardService } from '../../services/dashboardService.ts';
  import { courseService } from '../../services/courseService.ts';
  import { quizService } from '../../services/quizService.ts';
  import { Category, Course, Level, QuizAttempt, TeacherStats } from '../../types/index.ts';
  import { useToast } from '../../hooks/useToast.tsx';
  import { LevelBadge } from '../../components/ui/Badge.tsx';
  import { Button } from '../../components/ui/Button.tsx';
  import { Input } from '../../components/ui/Input.tsx';
  import { LoadingSpinner } from '../../components/ui/LoadingSpinner.tsx';
  import { ErrorState } from '../../components/ui/ErrorState.tsx';
  import { EmptyState } from '../../components/ui/EmptyState.tsx';
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table.tsx';
  import { CourseLessonsManagerModal } from '../../components/course/CourseLessonsManagerModal.tsx';
  import { CourseEditModal } from '../../components/course/CourseEditModal.tsx';
  import { CourseQuizzesManagerModal } from '../../components/quiz/CourseQuizzesManagerModal.tsx';
  import { QuizAttemptDetailModal } from '../../components/quiz/QuizAttemptDetailModal.tsx';

  interface TeacherDashboardProps {
    activeTab: string;
    onTabChange: (tab: string) => void;
    onSelectCourse: (course: Course) => void;
  }

  const ALL_LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
    activeTab,
    onTabChange,
    onSelectCourse,
  }) => {
    const { addToast } = useToast();
    const [data, setData] = useState<TeacherStats | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Form states for creating new course
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [level, setLevel] = useState<Level>('B1');
    const [categoryId, setCategoryId] = useState<number>(1);
    const [price, setPrice] = useState<number>(1500000);
    const [duration, setDuration] = useState('8 tuần (32 giờ học)');
    const [accessDurationDays, setAccessDurationDays] = useState<number>(90);
    const [thumbnail, setThumbnail] = useState(
      'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&q=80&w=800'
    );
    const [starterVideoUrl, setStarterVideoUrl] = useState('');
    const [creating, setCreating] = useState(false);

    // Lesson manager modal state
    const [managingCourse, setManagingCourse] = useState<Course | null>(null);
    const [isLessonsManagerOpen, setIsLessonsManagerOpen] = useState(false);

    // Course edit modal state (3.1)
    const [editingCourse, setEditingCourse] = useState<Course | null>(null);
    const [isEditCourseOpen, setIsEditCourseOpen] = useState(false);

    // Quiz manager modal state (UC-4.1)
    const [quizManagingCourse, setQuizManagingCourse] = useState<Course | null>(null);
    const [isQuizManagerOpen, setIsQuizManagerOpen] = useState(false);

    // UC-4.3: Student quiz results in teacher's courses
    const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
    const [loadingAttempts, setLoadingAttempts] = useState(false);
    const [attemptsError, setAttemptsError] = useState<string | null>(null);
    const [attemptCourseFilter, setAttemptCourseFilter] = useState<string>('');
    const [attemptSearch, setAttemptSearch] = useState('');
    const [selectedAttemptId, setSelectedAttemptId] = useState<number | null>(null);

    const fetchQuizAttempts = async () => {
      try {
        setLoadingAttempts(true);
        setAttemptsError(null);
        const res = await quizService.getManagedQuizAttempts({
          courseId: attemptCourseFilter ? Number(attemptCourseFilter) : undefined,
          search: attemptSearch || undefined,
        });
        if (res.success && res.data) {
          setQuizAttempts(res.data);
        }
      } catch (err: any) {
        setAttemptsError(err.message || 'Lỗi tải kết quả kiểm tra của học viên.');
      } finally {
        setLoadingAttempts(false);
      }
    };

    const fetchTeacherData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [statsRes, catsRes] = await Promise.all([
          dashboardService.getTeacherStats(),
          courseService.getCategories(),
        ]);

        if (statsRes.success && statsRes.data) {
          setData(statsRes.data);
        }
        if (catsRes.success && catsRes.data) {
          setCategories(catsRes.data);
          if (catsRes.data.length > 0) {
            setCategoryId(catsRes.data[0].id);
          }
        }
      } catch (err: any) {
        setError(err.message || 'Lỗi tải dữ liệu giảng viên.');
      } finally {
        setLoading(false);
      }
    };

    useEffect(() => {
      fetchTeacherData();
    }, []);

    useEffect(() => {
      if (activeTab === 'quiz-results' || activeTab === 'overview') {
        fetchQuizAttempts();
      }
    }, [activeTab, attemptCourseFilter, attemptSearch]);

    const handleCreateCourse = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!title || !description) {
        addToast('Vui lòng điền tiêu đề và mô tả khóa học.', 'error');
        return;
      }

      const parsedAccessDays = Number(accessDurationDays);
      if (!Number.isInteger(parsedAccessDays) || parsedAccessDays <= 0 || parsedAccessDays > 3650) {
        addToast('Thời hạn truy cập khóa học phải là số nguyên dương từ 1 đến 3650 ngày.', 'error');
        return;
      }

      try {
        setCreating(true);
        const res = await courseService.createCourse({
          title,
          description,
          level,
          categoryId: Number(categoryId),
          price: Number(price),
          duration,
          accessDurationDays: parsedAccessDays,
          thumbnail,
          lessons: [
            {
              title: 'Bài 1: Giới thiệu khóa học & Lộ trình',
              content: 'Nội dung mở đầu hướng dẫn học viên phương pháp học tập hiệu quả.',
              duration: '15 phút',
              videoUrl: starterVideoUrl.trim() || null,
              order: 1,
            },
          ],
        } as any);

        if (res.success) {
          addToast('Tạo khóa học mới thành công!', 'success');
          setTitle('');
          setDescription('');
          setStarterVideoUrl('');
          setAccessDurationDays(90);
          onTabChange('my-courses');
          fetchTeacherData();
        }
      } catch (err: any) {
        addToast(err.message || 'Không thể tạo khóa học.', 'error');
      } finally {
        setCreating(false);
      }
    };

    const handleDeleteCourse = async (id: number) => {
      if (!window.confirm('Bạn có chắc chắn muốn xóa khóa học này?')) return;
      try {
        await courseService.deleteCourse(id);
        addToast('Đã xóa khóa học thành công.', 'success');
        fetchTeacherData();
      } catch (err: any) {
        addToast(err.message || 'Lỗi khi xóa khóa học.', 'error');
      }
    };

    if (loading) return <LoadingSpinner message="Đang tải dữ liệu giảng viên..." />;
    if (error || !data) return <ErrorState message={error || 'Không có dữ liệu'} onRetry={fetchTeacherData} />;

    const { stats, myCourses } = data;

    return (
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-['Outfit']">
              Bảng Quản Lý Giảng Viên (Teacher)
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Quản lý giáo án, thời hạn truy cập khóa học, danh sách bài học và theo dõi số lượng học viên đăng ký.
            </p>
          </div>
          <Button
            onClick={() => onTabChange('create-course')}
            leftIcon={<PlusCircle className="w-4 h-4" />}
            size="sm"
          >
            Thêm Khóa Học Mới
          </Button>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">Khóa Học Đã Tạo</span>
              <BookOpen className="w-5 h-5 text-indigo-600" />
            </div>
            <p className="text-3xl font-extrabold text-slate-900 font-['Outfit']">{stats.totalCourses}</p>
            <p className="text-[11px] text-slate-500">Đang hoạt động trên hệ thống</p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">Tổng Học Viên</span>
              <Users className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-3xl font-extrabold text-slate-900 font-['Outfit']">{stats.totalStudents}</p>
            <p className="text-[11px] text-slate-500">Đã đăng ký tham gia lớp học</p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">Tiêu Chuẩn Giảng Dạy</span>
              <Award className="w-5 h-5 text-purple-600" />
            </div>
            <p className="text-xl font-bold text-slate-800 pt-1">CEFR & IELTS 8.0+</p>
            <p className="text-[11px] text-slate-500">Giáo trình chuẩn hóa quốc tế</p>
          </div>
        </div>

        {/* Tab 1: Khóa học của tôi */}
        {(activeTab === 'overview' || activeTab === 'my-courses') && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900 font-['Outfit']">
              Danh Sách Khóa Học Của Tôi ({myCourses.length})
            </h3>

            {myCourses.length === 0 ? (
              <EmptyState
                title="Chưa có khóa học nào"
                description="Bạn chưa tạo khóa học nào trên hệ thống. Hãy bắt đầu bằng cách thêm khóa học đầu tiên!"
                actionText="Tạo khóa học ngay"
                onAction={() => onTabChange('create-course')}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myCourses.map((course) => (
                  <div
                    key={course.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-40 relative bg-slate-100">
                        <img
                          src={course.thumbnail}
                          alt={course.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-3 left-3">
                          <LevelBadge level={course.level} />
                        </div>
                        <div className="absolute top-3 right-3">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/95 text-indigo-700 border border-indigo-200 shadow-xs">
                            <CalendarClock className="w-3 h-3" />
                            {course.accessDurationDays || 90} ngày
                          </span>
                        </div>
                      </div>
                      <div className="p-5 space-y-2">
                        <h4 className="font-bold text-slate-900 line-clamp-1">{course.title}</h4>
                        <p className="text-xs text-slate-500 line-clamp-2">{course.description}</p>
                        <div className="pt-2 text-xs text-slate-600 flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {course.duration}
                          </span>
                          <span className="font-bold text-indigo-600">
                            {course.price === 0
                              ? 'Miễn phí'
                              : new Intl.NumberFormat('vi-VN', {
                                  style: 'currency',
                                  currency: 'VND',
                                }).format(course.price)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => onSelectCourse(course)}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition cursor-pointer"
                      >
                        Xem trang →
                      </button>
                      <div className="flex items-center gap-1.5">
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
                          onClick={() => {
                            setManagingCourse(course);
                            setIsLessonsManagerOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 transition flex items-center gap-1 cursor-pointer shadow-2xs"
                        >
                          <Video className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Bài học ({course._count?.lessons || course.lessons?.length || 0})</span>
                        </button>
                        <button
                          onClick={() => {
                            setQuizManagingCourse(course);
                            setIsQuizManagerOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 transition flex items-center gap-1 cursor-pointer shadow-2xs"
                          title="Quản lý bài kiểm tra khóa học"
                        >
                          <ClipboardList className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Bài kiểm tra</span>
                        </button>
                        <button
                          onClick={() => handleDeleteCourse(course.id)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Xóa khóa học"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Thêm khóa học mới */}
        {activeTab === 'create-course' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl mx-auto shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="text-xl font-bold text-slate-900 font-['Outfit']">
                Soạn Giáo Trình Khóa Học Mới
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Điền thông tin chi tiết về khóa học và thiết lập thời hạn truy cập cho học viên
              </p>
            </div>

            <form onSubmit={handleCreateCourse} className="space-y-4">
              <Input
                label="Tên khóa học"
                placeholder="VD: Luyện Thi IELTS Writing & Speaking 7.5+"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">Mô tả khóa học</label>
                <textarea
                  rows={3}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Mô tả mục tiêu, đối tượng và kết quả đầu ra của khóa học..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">Cấp độ (CEFR Level)</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as Level)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    {ALL_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Level {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">Danh mục</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Học phí (VND)"
                  type="number"
                  placeholder="1500000"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                />

                <Input
                  label="Thời lượng nội dung"
                  placeholder="VD: 8 tuần (32 giờ học)"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />

                <Input
                  label="Thời hạn truy cập (ngày)"
                  type="number"
                  min={1}
                  max={3650}
                  placeholder="90"
                  value={accessDurationDays}
                  onChange={(e) => setAccessDurationDays(Number(e.target.value))}
                  required
                />
              </div>

              <Input
                label="Ảnh bìa (URL Thumbnail)"
                placeholder="https://..."
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
              />

              <Input
                label="Video URL bài học mở đầu (YouTube - không bắt buộc)"
                placeholder="https://www.youtube.com/watch?v=... hoặc https://youtu.be/..."
                value={starterVideoUrl}
                onChange={(e) => setStarterVideoUrl(e.target.value)}
              />

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onTabChange('my-courses')}
                >
                  Hủy bỏ
                </Button>
                <Button type="submit" isLoading={creating}>
                  Tạo Khóa Học Ngay
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Tab 3: UC-4.3 Kết quả kiểm tra của học viên trong các khóa học phụ trách */}
        {(activeTab === 'quiz-results' || activeTab === 'overview') && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 font-['Outfit']">
                    Kết Quả Bài Kiểm Tra Của Học Viên
                  </h3>
                  <p className="text-xs text-slate-500">
                    Theo dõi điểm số và bài làm chi tiết của học viên trong các khóa học bạn phụ trách
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchQuizAttempts}
                isLoading={loadingAttempts}
              >
                Làm mới
              </Button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={attemptCourseFilter}
                onChange={(e) => setAttemptCourseFilter(e.target.value)}
                className="sm:w-64 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Tất cả khóa học phụ trách</option>
                {myCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>

              <div className="relative flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm học viên, email hoặc tên bài kiểm tra..."
                  value={attemptSearch}
                  onChange={(e) => setAttemptSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {loadingAttempts ? (
              <div className="py-10 text-center">
                <LoadingSpinner message="Đang tải kết quả bài kiểm tra..." />
              </div>
            ) : attemptsError ? (
              <ErrorState message={attemptsError} onRetry={fetchQuizAttempts} />
            ) : quizAttempts.length === 0 ? (
              <EmptyState
                title="Chưa có kết quả bài kiểm tra nào"
                description="Chưa có học viên nào nộp bài kiểm tra trong các khóa học bạn phụ trách."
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

        {/* Course Lessons Manager Modal */}
        {isLessonsManagerOpen && managingCourse && (
          <CourseLessonsManagerModal
            isOpen={isLessonsManagerOpen}
            onClose={() => setIsLessonsManagerOpen(false)}
            course={managingCourse}
            onCourseUpdated={fetchTeacherData}
          />
        )}

        {/* Course Edit Modal (3.1) */}
        <CourseEditModal
          isOpen={isEditCourseOpen}
          onClose={() => {
            setIsEditCourseOpen(false);
            setEditingCourse(null);
          }}
          course={editingCourse}
          categories={categories}
          onSuccess={fetchTeacherData}
        />

        {/* Course Quizzes Manager Modal (UC-4.1) */}
        <CourseQuizzesManagerModal
          isOpen={isQuizManagerOpen}
          onClose={() => {
            setIsQuizManagerOpen(false);
            setQuizManagingCourse(null);
          }}
          course={quizManagingCourse}
          onUpdated={fetchTeacherData}
        />

        {/* UC-4.3: Student Quiz Attempt Detail Modal */}
        <QuizAttemptDetailModal
          isOpen={Boolean(selectedAttemptId)}
          onClose={() => setSelectedAttemptId(null)}
          attemptId={selectedAttemptId}
          canRequestAi={false}
        />
      </div>
    );
  };
