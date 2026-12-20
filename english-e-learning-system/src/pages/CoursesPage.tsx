import React, { useState, useEffect } from 'react';
import { courseService } from '../services/courseService.ts';
import { Category, Course, Level } from '../types/index.ts';
import { CourseFilter } from '../components/course/CourseFilter.tsx';
import { CourseCard } from '../components/course/CourseCard.tsx';
import { LoadingSpinner } from '../components/ui/LoadingSpinner.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { ErrorState } from '../components/ui/ErrorState.tsx';

interface CoursesPageProps {
  onSelectCourse: (course: Course) => void;
}

const ALL_LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const CoursesPage: React.FC<CoursesPageProps> = ({ onSelectCourse }) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedLevel, setSelectedLevel] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError(null);
      const [coursesRes, catRes] = await Promise.all([
        courseService.getAllCourses({
          level: selectedLevel,
          categoryId: selectedCategory,
          search: searchQuery,
        }),
        courseService.getCategories(),
      ]);

      if (coursesRes.success && coursesRes.data) {
        setCourses(coursesRes.data);
      }
      if (catRes.success && catRes.data) {
        setCategories(catRes.data);
      }
    } catch (err: any) {
      setError(err.message || 'Không thể tải danh sách khóa học.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, [selectedLevel, selectedCategory, searchQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight font-['Outfit']">
          Khám Phá Các Khóa Học Tiếng Anh
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Hệ thống đào tạo từ căn bản (A1) đến nâng cao (C2) và luyện thi chứng chỉ quốc tế.
        </p>
      </div>

      {/* Filter Component */}
      <CourseFilter
        levels={ALL_LEVELS}
        selectedLevel={selectedLevel}
        onSelectLevel={setSelectedLevel}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Content Area */}
      {loading ? (
        <LoadingSpinner message="Đang tìm kiếm khóa học..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchCourses} />
      ) : courses.length === 0 ? (
        <EmptyState
          title="Không tìm thấy khóa học phù hợp"
          description="Hãy thử thay đổi bộ lọc cấp độ (Level) hoặc xóa từ khóa tìm kiếm để xem các khóa học khác."
          actionText="Xóa tất cả bộ lọc"
          onAction={() => {
            setSelectedLevel('ALL');
            setSelectedCategory('ALL');
            setSearchQuery('');
          }}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Hiển thị <strong>{courses.length}</strong> khóa học</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} onSelect={onSelectCourse} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
