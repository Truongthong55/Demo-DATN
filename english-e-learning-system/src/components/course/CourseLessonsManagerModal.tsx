import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal.tsx';
import { Button } from '../ui/Button.tsx';
import { Lesson, Course } from '../../types/index.ts';
import { lessonService } from '../../services/lessonService.ts';
import { courseService } from '../../services/courseService.ts';
import { useToast } from '../../hooks/useToast.tsx';
import { PlusCircle, Video, Edit2, Trash2, Clock, BookOpen, AlertCircle } from 'lucide-react';
import { LessonFormModal } from './LessonFormModal.tsx';
import { LoadingSpinner } from '../ui/LoadingSpinner.tsx';

interface CourseLessonsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
  onCourseUpdated?: () => void;
}

export const CourseLessonsManagerModal: React.FC<CourseLessonsManagerModalProps> = ({
  isOpen,
  onClose,
  course,
  onCourseUpdated,
}) => {
  const { addToast } = useToast();
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(false);

  // Lesson sub-modal for create/edit
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const fetchLessons = async () => {
    if (!course) return;
    try {
      setLoading(true);
      const res = await lessonService.getLessonsByCourse(course.id);
      if (res.success && res.data) {
        setLessons(res.data);
      }
    } catch (e: any) {
      addToast(e.message || 'Lỗi tải danh sách bài học.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && course) {
      fetchLessons();
    }
  }, [isOpen, course]);

  const handleOpenCreate = () => {
    setEditingLesson(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setIsFormOpen(true);
  };

  const handleDelete = async (lessonId: number) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa bài học này?')) return;
    try {
      await lessonService.deleteLesson(lessonId);
      addToast('Đã xóa bài học.', 'success');
      fetchLessons();
      if (onCourseUpdated) onCourseUpdated();
    } catch (e: any) {
      addToast(e.message || 'Lỗi khi xóa bài học.', 'error');
    }
  };

  if (!course) return null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Quản Lý Bài Học: ${course.title}`}
        maxWidth="2xl"
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <p className="text-xs text-slate-500 font-medium">Khóa học: <span className="font-bold text-slate-800">{course.title}</span></p>
              <p className="text-xs text-slate-500 mt-0.5">Tổng số bài học hiện có: <strong className="text-indigo-600">{lessons.length} bài</strong></p>
            </div>
            <Button
              size="sm"
              leftIcon={<PlusCircle className="w-4 h-4" />}
              onClick={handleOpenCreate}
            >
              Thêm Bài Học Mới
            </Button>
          </div>

          {loading ? (
            <LoadingSpinner message="Đang tải danh sách bài học..." />
          ) : lessons.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-3">
              <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">Khóa học chưa có bài học nào</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Bấm vào nút "Thêm Bài Học Mới" ở trên để nhập bài giảng và video YouTube cho học viên.
              </p>
              <Button size="sm" onClick={handleOpenCreate}>
                Thêm bài học đầu tiên
              </Button>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {lessons.map((lesson, index) => (
                <div
                  key={lesson.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                      {lesson.order || index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h5 className="text-sm font-bold text-slate-900 truncate">
                          {lesson.title}
                        </h5>
                        {lesson.videoUrl ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                            <Video className="w-2.5 h-2.5 text-emerald-600" />
                            <span>Có Video</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                            Chưa có video
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {lesson.duration}
                        </span>
                        {lesson.videoUrl && (
                          <span className="text-slate-400 font-mono text-[11px] truncate max-w-xs">
                            {lesson.videoUrl}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleOpenEdit(lesson)}
                      className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                      title="Chỉnh sửa bài học & Video"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(lesson.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Xóa bài học"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Đóng
            </Button>
          </div>
        </div>
      </Modal>

      {/* Sub-modal: Form create/edit lesson */}
      {isFormOpen && (
        <LessonFormModal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          courseId={course.id}
          lesson={editingLesson}
          onSuccess={() => {
            fetchLessons();
            if (onCourseUpdated) onCourseUpdated();
          }}
        />
      )}
    </>
  );
};
