import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ClipboardList,
  Send,
  Award,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { Modal } from '../ui/Modal.tsx';
import { Button } from '../ui/Button.tsx';
import { LoadingSpinner } from '../ui/LoadingSpinner.tsx';
import { Quiz } from '../../types/index.ts';
import { quizService, QuizSubmitResult } from '../../services/quizService.ts';
import { useToast } from '../../hooks/useToast.tsx';

interface QuizTakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  quizId: number | null;
  onSubmitted?: (result: QuizSubmitResult) => void;
  onViewDetail?: (attemptId: number) => void;
}

export const QuizTakeModal: React.FC<QuizTakeModalProps> = ({
  isOpen,
  onClose,
  quizId,
  onSubmitted,
  onViewDetail,
}) => {
  const { addToast } = useToast();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmIncomplete, setConfirmIncomplete] = useState(false);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);

  const loadQuiz = async () => {
    if (!quizId) return;
    try {
      setLoading(true);
      setResult(null);
      setSelectedAnswers({});
      setConfirmIncomplete(false);
      const res = await quizService.getQuizById(quizId);
      if (res.success && res.data) {
        setQuiz(res.data);
        if (res.data.myAttempt) {
          setResult({
            ...res.data.myAttempt,
            quiz: {
              id: res.data.id,
              title: res.data.title,
              courseId: res.data.courseId,
            },
          });
        }
      }
    } catch (err: any) {
      addToast(err.message || 'Không thể tải bài kiểm tra.', 'error');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && quizId) {
      loadQuiz();
    }
  }, [isOpen, quizId]);

  const questions = quiz?.questions || [];
  const answeredCount = questions.filter((q) => selectedAnswers[q.id] !== undefined).length;
  const totalQuestions = questions.length;
  const progressPercent = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const handleSelectOption = (questionId: number, optionId: number) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
    setConfirmIncomplete(false);
  };

  const handleSubmit = async (forceSubmit = false) => {
    if (!quiz) return;
    if (answeredCount === 0) {
      addToast('Vui lòng chọn ít nhất 1 đáp án trước khi nộp bài.', 'warning');
      return;
    }

    if (!forceSubmit && answeredCount < totalQuestions) {
      setConfirmIncomplete(true);
      return;
    }

    try {
      setSubmitting(true);
      setConfirmIncomplete(false);
      const payload = questions.map((q) => ({
        questionId: q.id,
        selectedOptionId: selectedAnswers[q.id] ?? null,
      }));

      const res = await quizService.submitQuizAttempt(quiz.id, payload);
      if (res.success && res.data) {
        setResult(res.data);
        addToast('Đã hoàn thành và nộp bài kiểm tra!', 'success');
        if (onSubmitted) onSubmitted(res.data);
      }
    } catch (err: any) {
      addToast(err.message || 'Không thể nộp bài kiểm tra.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDateTime = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={quiz ? quiz.title : 'Làm bài kiểm tra'}
      maxWidth="3xl"
    >
      {loading ? (
        <LoadingSpinner message="Đang chuẩn bị đề kiểm tra..." />
      ) : !quiz ? null : result ? (
        /* VIEW: COMPLETED & AUTO-GRADED SCORE SUMMARY (UC-4.2, single completion) */
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <Award className="w-7 h-7" />
            </div>
            <h4 className="text-xl font-extrabold text-slate-900 font-['Outfit']">
              Đã Hoàn Thành Bài Kiểm Tra
            </h4>
            <p className="text-xs text-slate-500">
              Hệ thống đã tự động chấm điểm và ghi nhận kết quả hoàn thành bài kiểm tra của bạn.
            </p>
            <div className="pt-2">
              <span className="text-4xl font-extrabold text-indigo-600 tabular-nums font-['Outfit']">
                {result.totalScore} / {result.maxScore}
              </span>
              <span className="block text-xs font-semibold text-slate-500 mt-1 tabular-nums">
                Tỷ lệ đạt: {result.percentage}% · Nộp lúc {formatDateTime(result.submittedAt)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl border border-slate-200 bg-white text-center">
              <p className="text-xs text-slate-500 font-medium">Tổng số câu</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {result.totalQuestions}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 text-center">
              <p className="text-xs text-emerald-700 font-semibold flex items-center justify-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Số câu đúng</span>
              </p>
              <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                {result.correctCount}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/70 text-center">
              <p className="text-xs text-rose-700 font-semibold flex items-center justify-center gap-1">
                <XCircle className="w-3.5 h-3.5" />
                <span>Số câu sai</span>
              </p>
              <p className="text-2xl font-bold text-rose-700 mt-1 tabular-nums">
                {result.wrongCount}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Đóng
            </Button>
            {onViewDetail && (
              <Button
                leftIcon={<Sparkles className="w-4 h-4" />}
                onClick={() => onViewDetail(result.id)}
              >
                Xem chi tiết &amp; AI giải thích
              </Button>
            )}
          </div>
        </div>
      ) : (
        /* VIEW: TAKE QUIZ QUESTIONS */
        <div className="space-y-5">
          {/* Quiz metadata & progress */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            {quiz.description && (
              <p className="text-sm text-slate-700 leading-relaxed">{quiz.description}</p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
              <span>
                Đã chọn <strong>{answeredCount}</strong> / {totalQuestions} câu hỏi
              </span>
              <span>Tổng điểm: {quiz.totalPoints ?? 0} điểm</span>
            </div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {questions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              <ClipboardList className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              Bài kiểm tra chưa có câu hỏi nào.
            </div>
          ) : (
            <div className="space-y-4 max-h-[52vh] overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const chosenOptionId = selectedAnswers[q.id];
                return (
                  <div key={q.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                      <span className="font-bold text-indigo-700">Câu {idx + 1}</span>
                      <span>{q.points} điểm</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{q.questionText}</p>
                    <div className="space-y-2">
                      {(q.options || []).map((opt, optIdx) => {
                        const isSelected = chosenOptionId === opt.id;
                        return (
                          <label
                            key={opt.id}
                            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm cursor-pointer transition ${
                              isSelected
                                ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-semibold'
                                : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`quiz-question-${q.id}`}
                              checked={isSelected}
                              onChange={() => handleSelectOption(q.id, opt.id)}
                              className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                            />
                            <span>
                              {String.fromCharCode(65 + optIdx)}. {opt.optionText}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {confirmIncomplete && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2 text-xs text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Bạn vẫn còn <strong>{totalQuestions - answeredCount}</strong> câu chưa chọn đáp án (các câu bỏ trống sẽ tính là sai). Sau khi nộp bài sẽ không thể làm lại. Bạn có chắc chắn muốn nộp?
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirmIncomplete(false)}
                >
                  Làm tiếp
                </Button>
                <Button
                  size="sm"
                  isLoading={submitting}
                  onClick={() => handleSubmit(true)}
                >
                  Xác nhận nộp bài
                </Button>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <Button variant="outline" onClick={onClose}>
              Đóng
            </Button>
            {questions.length > 0 && (
              <Button
                isLoading={submitting}
                leftIcon={<Send className="w-4 h-4" />}
                onClick={() => handleSubmit(false)}
              >
                Nộp Bài Kiểm Tra
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};
