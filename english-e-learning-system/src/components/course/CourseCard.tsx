import React from 'react';
import { Clock, BookOpen, ArrowRight, CalendarClock } from 'lucide-react';
import { Course } from '../../types/index.ts';
import { LevelBadge } from '../ui/Badge.tsx';

interface CourseCardProps {
  course: Course;
  onSelect: (course: Course) => void;
}

export const CourseCard: React.FC<CourseCardProps> = ({ course, onSelect }) => {
  const formatPrice = (price: number) => {
    if (price === 0) return 'Miễn phí';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  return (
    <div
      onClick={() => onSelect(course)}
      className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl hover:border-indigo-200 transition-all duration-300 flex flex-col cursor-pointer"
      id={`course-card-${course.id}`}
    >
      {/* Thumbnail Container */}
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        <img
          src={course.thumbnail}
          alt={course.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute top-3 left-3">
          <LevelBadge level={course.level} />
        </div>
        {course.category && (
          <div className="absolute top-3 right-3 bg-slate-900/70 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
            {course.category.name}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <h3 className="font-bold text-slate-900 text-base line-clamp-2 group-hover:text-indigo-600 transition-colors">
            {course.title}
          </h3>
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
            {course.description}
          </p>
        </div>

        {/* Teacher & Stats */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          {course.teacher && (
            <div className="flex items-center gap-2">
              <img
                src={course.teacher.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${course.teacher.fullName}`}
                alt={course.teacher.fullName}
                className="w-6 h-6 rounded-full object-cover border border-slate-200"
              />
              <span className="text-xs font-medium text-slate-700 truncate">
                {course.teacher.fullName}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-500 gap-2">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {course.duration}
            </span>
            <span className="flex items-center gap-1">
              <CalendarClock className="w-3.5 h-3.5 text-indigo-500" />
              {course.accessDurationDays || 90} ngày
            </span>
            <span className="flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-slate-400" />
              {course._count?.lessons || course.lessons?.length || 0} bài
            </span>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="font-extrabold text-base text-indigo-600">
              {formatPrice(course.price)}
            </span>
            <span className="text-xs font-semibold text-slate-700 flex items-center gap-1 group-hover:text-indigo-600 transition-colors">
              Chi tiết
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
