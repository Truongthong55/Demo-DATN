import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  Star,
  Users,
  Award,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { Course } from '../types/index.ts';
import { CourseCard } from '../components/course/CourseCard.tsx';
import { Button } from '../components/ui/Button.tsx';

interface LandingPageProps {
  featuredCourses: Course[];
  onNavigate: (page: string, params?: any) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ featuredCourses, onNavigate }) => {
  const categoriesList = [
    {
      name: 'IELTS Preparation',
      desc: 'Chiến thuật 4 kỹ năng Listening, Reading, Writing, Speaking đạt Band 7.5+',
      count: '12 Khóa học',
      icon: <Award className="w-6 h-6 text-indigo-600" />,
      color: 'bg-indigo-50 border-indigo-100',
    },
    {
      name: 'English Communication',
      desc: 'Chuẩn hóa phát âm IPA, phản xạ đàm thoại lưu loát trong công việc & đời sống',
      count: '18 Khóa học',
      icon: <Users className="w-6 h-6 text-emerald-600" />,
      color: 'bg-emerald-50 border-emerald-100',
    },
    {
      name: 'Khung CEFR (A1 - C2)',
      desc: 'Lộ trình chuẩn hóa theo khung tham chiếu châu Âu từ mất gốc đến thành thạo',
      count: '24 Khóa học',
      icon: <GraduationCap className="w-6 h-6 text-sky-600" />,
      color: 'bg-sky-50 border-sky-100',
    },
    {
      name: 'Academic English',
      desc: 'Tiếng Anh học thuật, viết luận nghiên cứu, báo cáo chuyên ngành quốc tế',
      count: '8 Khóa học',
      icon: <BookOpen className="w-6 h-6 text-amber-600" />,
      color: 'bg-amber-50 border-amber-100',
    },
  ];

  const features = [
    {
      title: 'Lộ trình CEFR & IELTS chuẩn hóa',
      desc: 'Nội dung bài học được thiết kế bài bản bám sát Khung tham chiếu Châu Âu (A1 đến C2) và đề thi thật.',
      icon: <CheckCircle2 className="w-5 h-5 text-indigo-600" />,
    },
    {
      title: 'Hệ thống phân quyền 3 cấp độ',
      desc: 'Admin kiểm duyệt & quản trị, Giảng viên biên soạn giáo trình, Học viên theo dõi tiến độ học tập liên tục.',
      icon: <ShieldCheck className="w-5 h-5 text-indigo-600" />,
    },
    {
      title: 'Theo dõi tiến độ theo thời gian thực',
      desc: 'Đánh dấu bài học đã hoàn thành, tính toán phần trăm tiến độ từng khóa học ngay trên Dashboard.',
      icon: <TrendingUp className="w-5 h-5 text-indigo-600" />,
    },
  ];

  return (
    <div className="space-y-16 sm:space-y-24 pb-16">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-8 sm:pt-14 pb-12 sm:pb-20 border-b border-slate-200/70 bg-gradient-to-b from-indigo-50/50 via-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-semibold">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Đồ án tốt nghiệp: Hệ Thống E-Learning Dạy & Học Tiếng Anh</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15] font-['Outfit']">
                Chinh Phục Tiếng Anh Với <span className="text-indigo-600">Lộ Trình Chuẩn Quốc Tế</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                Nền tảng học trực tuyến toàn diện cung cấp các khóa học IELTS, CEFR (A1-C2) và Giao tiếp phản xạ. Quản lý giảng dạy, nội dung bài học và tiến độ thông minh cho cả Giảng viên và Học viên.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  size="lg"
                  onClick={() => onNavigate('courses')}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Khám Phá Khóa Học
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigate('login')}
                >
                  Trải Nghiệm Đăng Nhập
                </Button>
              </div>

              {/* Quick stats counter */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200/80 max-w-lg">
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">6+</div>
                  <div className="text-xs text-slate-500 font-medium">Cấp độ (A1 - C2)</div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-indigo-600">100%</div>
                  <div className="text-xs text-slate-500 font-medium">Chuẩn CEFR & IELTS</div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">3 Roles</div>
                  <div className="text-xs text-slate-500 font-medium">Admin • Teacher • Student</div>
                </div>
              </div>
            </div>

            {/* Right Hero Visual Card */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-slate-900">
                <img
                  src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=800"
                  alt="Students studying English together"
                  className="w-full h-[400px] object-cover opacity-90 hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/30 to-transparent" />
                
                {/* Floating badge inside image */}
                <div className="absolute bottom-6 left-6 right-6 p-4 rounded-2xl bg-white/95 backdrop-blur-md shadow-lg border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">IELTS Masterclass 7.5+</h4>
                      <p className="text-[11px] text-slate-500">Giảng viên ThS. Nguyễn Văn Anh</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                    Level B2
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. GIỚI THIỆU HỆ THỐNG / FEATURES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-['Outfit']">
            Nền Tảng E-Learning Tiếng Anh Chuyên Nghiệp
          </h2>
          <p className="text-sm sm:text-base text-slate-500 mt-2">
            Được xây dựng theo kiến trúc hiện đại tách biệt Frontend & Backend, chuẩn hóa quy trình dạy và học trực tuyến.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feat, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow space-y-3"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                {feat.icon}
              </div>
              <h3 className="text-base font-bold text-slate-900">{feat.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. DANH MỤC KHÓA HỌC */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-['Outfit']">
              Danh Mục Khóa Học
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Khám phá các chuyên đề học tiếng Anh theo nhu cầu thực tế
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate('courses')}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Xem Tất Cả
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categoriesList.map((cat, i) => (
            <div
              key={i}
              onClick={() => onNavigate('courses')}
              className="p-5 rounded-2xl border bg-white hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-slate-50 group-hover:scale-110 transition-transform">
                {cat.icon}
              </div>
              <h3 className="font-bold text-slate-900 text-base group-hover:text-indigo-600 transition-colors">
                {cat.name}
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                {cat.desc}
              </p>
              <span className="inline-block mt-3 text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                {cat.count}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 4. KHÓA HỌC NỔI BẬT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-['Outfit']">
              Khóa Học Nổi Bật
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Được giảng dạy bởi giảng viên có chứng chỉ sư phạm và IELTS 8.0+
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate('courses')}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Tất Cả Khóa Học
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredCourses.slice(0, 6).map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onSelect={(c) => onNavigate('course-detail', { id: c.id })}
            />
          ))}
        </div>
      </section>

      {/* 5. CALL TO ACTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl bg-indigo-600 p-8 sm:p-12 text-white overflow-hidden shadow-xl">
          {/* Decorative blur circle */}
          <div className="absolute -right-16 -bottom-16 w-64 h-64 rounded-full bg-indigo-500/50 blur-2xl" />
          
          <div className="relative z-10 max-w-2xl space-y-4">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-['Outfit']">
              Sẵn Sàng Bứt Phá Trình Độ Tiếng Anh Của Bạn?
            </h2>
            <p className="text-sm sm:text-base text-indigo-100 leading-relaxed">
              Tạo tài khoản ngay hôm nay để trải nghiệm các bài giảng chất lượng, theo dõi lộ trình CEFR và thực hành phản xạ giao tiếp mỗi ngày.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                variant="secondary"
                size="md"
                className="bg-white text-indigo-700 hover:bg-indigo-50 font-bold"
                onClick={() => onNavigate('register')}
              >
                Đăng Ký Tài Khoản Miễn Phí
              </Button>
              <Button
                variant="outline"
                size="md"
                className="border-white/40 text-white hover:bg-white/10"
                onClick={() => onNavigate('courses')}
              >
                Xem Lộ Trình Học
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
