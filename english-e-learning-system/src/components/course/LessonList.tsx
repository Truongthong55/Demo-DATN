import React from 'react';
import { PlayCircle, CheckCircle, Clock, Video, Edit2, Trash2, Lock } from 'lucide-react';
import { Lesson } from '../../types/index.ts';

interface LessonListProps {
  lessons: Lesson[];
  completedLessonIds?: number[];
  onSelectLesson?: (lesson: Lesson) => void;
  onLockedLessonClick?: (lesson: Lesson) => void;
  activeLessonId?: number;
  canCheck?: boolean;
  isCourseExpired?: boolean;
  onToggleCheck?: (lessonId: number, isCompleted: boolean) => void;
  canManage?: boolean;
  onEditLesson?: (lesson: Lesson) => void;
  onDeleteLesson?: (lessonId: number) => void;
}

export const LessonList: React.FC<LessonListProps> = ({
  lessons,
  completedLessonIds = [],
  onSelectLesson,
  onLockedLessonClick,
  activeLessonId,
  canCheck = false,
  isCourseExpired = false,
  onToggleCheck,
  canManage = false,
  onEditLesson,
  onDeleteLesson,
}) => {
  if (!lessons || lessons.length === 0) {
    return (
      <div className="text-center py-8 text-sm text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
        Khóa học chưa cập nhật danh sách bài học chi tiết.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {lessons.map((lesson, idx) => {
        const isCompleted = completedLessonIds.includes(lesson.id);
        const isActive = activeLessonId === lesson.id;
        const isLocked = !canManage && (isCourseExpired || Boolean(lesson.isLocked));

        const handleOpenLesson = () => {
          if (isLocked) {
            if (onLockedLessonClick) onLockedLessonClick(lesson);
            return;
          }
          if (onSelectLesson) onSelectLesson(lesson);
        };

        return (
          <div
            key={lesson.id}
            className={`flex items-center justify-between p-3.5 sm:p-4 rounded-xl border transition-all ${
              isLocked
                ? 'bg-slate-50/80 border-slate-200 opacity-90'
                : isActive
                ? 'bg-indigo-50/80 border-indigo-200 shadow-xs'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-3.5 flex-1 min-w-0 mr-3">
              {canCheck ? (
                <button
                  type="button"
                  disabled={isCourseExpired}
                  onClick={() => {
                    if (!isCourseExpired && onToggleCheck) {
                      onToggleCheck(lesson.id, !isCompleted);
                    }
                  }}
                  className={`transition ${
                    isCourseExpired
                      ? 'text-slate-300 cursor-not-allowed'
                      : 'text-slate-400 hover:text-emerald-600 cursor-pointer'
                  }`}
                  title={
                    isCourseExpired
                      ? 'Khóa học đã hết hạn - không thể thay đổi tiến độ'
                      : isCompleted
                      ? 'Đánh dấu chưa hoàn thành'
                      : 'Đánh dấu đã hoàn thành'
                  }
                >
                  <CheckCircle
                    className={`w-5 h-5 ${
                      isCompleted ? 'text-emerald-600 fill-emerald-100' : 'text-slate-300'
                    }`}
                  />
                </button>
              ) : (
                <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                  {idx + 1}
                </div>
              )}

              <div
                className="cursor-pointer flex-1 min-w-0"
                onClick={handleOpenLesson}
              >
                <div className="flex items-center gap-2">
                  <h4
                    className={`text-sm font-semibold truncate ${
                      isCompleted ? 'text-slate-500 line-through' : 'text-slate-800'
                    }`}
                  >
                    {lesson.title}
                  </h4>
                  {lesson.videoUrl && !isLocked && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 shrink-0">
                      <Video className="w-2.5 h-2.5 text-rose-500" />
                      <span>Video</span>
                    </span>
                  )}
                  {isLocked && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 shrink-0">
                      <Lock className="w-2.5 h-2.5 text-amber-600" />
                      <span>Đã khóa</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    {lesson.duration}
                  </span>
                  {isCompleted && (
                    <span className="text-emerald-600 font-medium">Đã hoàn thành</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canManage && onEditLesson && (
                <button
                  type="button"
                  onClick={() => onEditLesson(lesson)}
                  className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                  title="Chỉnh sửa bài học & Video"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              )}

              {canManage && onDeleteLesson && (
                <button
                  type="button"
                  onClick={() => onDeleteLesson(lesson.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                  title="Xóa bài học"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}

              {(onSelectLesson || onLockedLessonClick) && (
                <button
                  type="button"
                  onClick={handleOpenLesson}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                    isLocked
                      ? 'text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200'
                      : 'text-indigo-600 hover:bg-indigo-50'
                  }`}
                >
                  {isLocked ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">
                        {isCourseExpired ? 'Hết hạn' : 'Mở khóa'}
                      </span>
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-4 h-4" />
                      <span className="hidden sm:inline">Học bài</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
