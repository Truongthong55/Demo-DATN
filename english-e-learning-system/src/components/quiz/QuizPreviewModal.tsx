import React, { useEffect, useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { Modal } from '../ui/Modal.tsx';
import { Button } from '../ui/Button.tsx';
import { LoadingSpinner } from '../ui/LoadingSpinner.tsx';
import { Quiz } from '../../types/index.ts';
import { quizService } from '../../services/quizService.ts';
import { useToast } from '../../hooks/useToast.tsx';

interface QuizPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  quizId: number | null;
}

export const QuizPreviewModal: React.FC<QuizPreviewModalProps> = ({
  isOpen,
  onClose,
  quizId,
}) => {
  const { addToast } = useToast();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !quizId) return;
    const loadQuiz = async () => {
      try {
        setLoading(true);
        const res = await quizService.getQuizById(quizId);
        if (res.success && res.data) {
          setQuiz(res.data);
        }
      } catch (err: any) {
        addToast(err.message || 'Không thể tải nội dung bài kiểm tra.', 'error');
        onClose();
      } finally {
        setLoading(false);
      }
    };
    loadQuiz();
  }, [isOpen, quizId]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={quiz ? quiz.title : 'Chi tiết bài kiểm tra'}
      maxWidth="2xl"
    >
      {loading ? (
        <LoadingSpinner message="Đang tải câu hỏi bài kiểm tra..." />
      ) : !quiz ? null : (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            {quiz.description && (
              <p className="text-sm text-slate-700 leading-relaxed">{quiz.description}</p>
            )}
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{quiz.questionsCount ?? quiz.questions?.length ?? 0} câu hỏi trắc nghiệm</span>
              <span aria-hidden="true">·</span>
              <span>Tổng điểm: {quiz.totalPoints ?? 0}</span>
              <span aria-hidden="true">·</span>
              <span>Đã xuất bản</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-900">
            Đây là giao diện xem trước đề bài kiểm tra thuộc UC-4.1. Tính năng chọn đáp án, nộp bài và tự động chấm điểm sẽ được bổ sung ở bước UC-4.2 tiếp theo.
          </div>

          {(quiz.questions || []).length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              <ClipboardList className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              Bài kiểm tra chưa có câu hỏi.
            </div>
          ) : (
            <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
              {(quiz.questions || []).map((q, idx) => (
                <div key={q.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                    <span className="font-bold text-indigo-700">Câu {idx + 1}</span>
                    <span>{q.points} điểm</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{q.questionText}</p>
                  <div className="space-y-2">
                    {(q.options || []).map((opt, optIdx) => (
                      <div
                        key={opt.id}
                        className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50/60 text-xs text-slate-700"
                      >
                        {String.fromCharCode(65 + optIdx)}. {opt.optionText}
                      </div>
                    ))}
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
      )}
    </Modal>
  );
};
