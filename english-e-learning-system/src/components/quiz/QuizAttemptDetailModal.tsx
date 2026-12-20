import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  Award,
  AlertCircle,
  RotateCcw,
  User as UserIcon,
  BookOpen,
} from 'lucide-react';
import { Modal } from '../ui/Modal.tsx';
import { Button } from '../ui/Button.tsx';
import { LoadingSpinner } from '../ui/LoadingSpinner.tsx';
import { QuizAttempt, QuizAttemptAnswer } from '../../types/index.ts';
import { quizService } from '../../services/quizService.ts';
import { useToast } from '../../hooks/useToast.tsx';

interface QuizAttemptDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  attemptId: number | null;
  canRequestAi?: boolean;
}

export const QuizAttemptDetailModal: React.FC<QuizAttemptDetailModalProps> = ({
  isOpen,
  onClose,
  attemptId,
  canRequestAi = false,
}) => {
  const { addToast } = useToast();

  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Per-question AI loading & error states (strictly triggered on click)
  const [aiLoadingMap, setAiLoadingMap] = useState<Record<number, boolean>>({});
  const [aiErrorMap, setAiErrorMap] = useState<Record<number, string>>({});

  const fetchDetail = async () => {
    if (!attemptId) return;
    try {
      setLoading(true);
      setError(null);
      setAiLoadingMap({});
      setAiErrorMap({});
      const res = await quizService.getQuizAttemptDetail(attemptId);
      if (res.success && res.data) {
        setAttempt(res.data);
      }
    } catch (err: any) {
      setError(err.message || 'Không thể tải chi tiết bài làm.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && attemptId) {
      fetchDetail();
    } else {
      setAttempt(null);
    }
  }, [isOpen, attemptId]);

  const handleRequestAiExplain = async (questionId: number, force = false) => {
    if (!attempt) return;
    try {
      setAiLoadingMap((prev) => ({ ...prev, [questionId]: true }));
      setAiErrorMap((prev) => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });

      const res = await quizService.requestAiExplanation(attempt.id, questionId, force);
      if (res.success && res.data) {
        const explanationText = res.data.explanation;
        setAttempt((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            answers: (prev.answers || []).map((ans) =>
              ans.questionId === questionId
                ? { ...ans, aiExplanation: explanationText }
                : ans
            ),
          };
        });
      }
    } catch (err: any) {
      const msg = err.message || 'Không thể lấy giải thích từ AI.';
      setAiErrorMap((prev) => ({ ...prev, [questionId]: msg }));
      addToast(msg, 'error');
    } finally {
      setAiLoadingMap((prev) => ({ ...prev, [questionId]: false }));
    }
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return '';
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

  const answers: QuizAttemptAnswer[] = attempt?.answers || [];
  const totalQuestions = attempt?.totalQuestions ?? answers.length;
  const percentage =
    attempt?.percentage ??
    (attempt && attempt.maxScore > 0
      ? Math.round((attempt.totalScore / attempt.maxScore) * 100)
      : 0);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={attempt?.quiz?.title ? `Kết quả: ${attempt.quiz.title}` : 'Chi tiết kết quả bài kiểm tra'}
      maxWidth="5xl"
    >
      {loading ? (
        <LoadingSpinner message="Đang tải chi tiết bài làm..." />
      ) : error ? (
        <div className="p-6 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <p className="text-sm text-rose-700 font-medium">{error}</p>
          <div className="flex justify-center gap-2">
            <Button size="sm" variant="outline" onClick={onClose}>
              Đóng
            </Button>
            <Button size="sm" onClick={fetchDetail}>
              Thử lại
            </Button>
          </div>
        </div>
      ) : !attempt ? null : (
        <div className="space-y-5">
          {/* Summary Banner */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              {attempt.quiz?.course?.title && (
                <p className="text-xs font-semibold text-indigo-700 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>{attempt.quiz.course.title}</span>
                </p>
              )}
              {attempt.user && (
                <p className="text-xs text-slate-600 flex items-center gap-1.5">
                  <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    Học viên: <strong>{attempt.user.fullName}</strong>
                    {attempt.user.email ? ` (${attempt.user.email})` : ''}
                  </span>
                </p>
              )}
              <p className="text-xs text-slate-500 tabular-nums">
                Nộp lúc: {formatDateTime(attempt.submittedAt)}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
              <div className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-center min-w-[105px]">
                <p className="text-[11px] font-semibold text-slate-500 uppercase whitespace-nowrap">Điểm số</p>
                <p className="text-xl font-extrabold text-indigo-600 tabular-nums font-['Outfit']">
                  {attempt.totalScore} / {attempt.maxScore}
                </p>
              </div>
              <div className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-center min-w-[100px]">
                <p className="text-[11px] font-semibold text-slate-500 uppercase whitespace-nowrap">Tỷ lệ đạt</p>
                <p className="text-xl font-extrabold text-slate-900 tabular-nums font-['Outfit']">
                  {percentage}%
                </p>
              </div>
              <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center min-w-[90px]">
                <p className="text-[11px] font-semibold text-emerald-700 uppercase whitespace-nowrap">Đúng</p>
                <p className="text-xl font-extrabold text-emerald-700 tabular-nums font-['Outfit']">
                  {attempt.correctCount}/{totalQuestions}
                </p>
              </div>
              <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-center min-w-[85px]">
                <p className="text-[11px] font-semibold text-rose-700 uppercase whitespace-nowrap">Sai</p>
                <p className="text-xl font-extrabold text-rose-700 tabular-nums font-['Outfit']">
                  {attempt.wrongCount}
                </p>
              </div>
            </div>
          </div>

          {/* Questions Breakdown */}
          <div className="space-y-4">
            {answers.map((ans, idx) => {
              const question = ans.question;
              if (!question) return null;
              const options = (question.options || [])
                .slice()
                .sort((a, b) => (a.order ?? 1) - (b.order ?? 1));
              const isAiLoading = Boolean(aiLoadingMap[ans.questionId]);
              const aiError = aiErrorMap[ans.questionId];

              return (
                <div
                  key={ans.id}
                  className={`p-4 rounded-xl border space-y-3 ${
                    ans.isCorrect
                      ? 'border-emerald-200 bg-white'
                      : 'border-rose-200 bg-rose-50/20'
                  }`}
                >
                  {/* Question Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-indigo-700">Câu {idx + 1}</span>
                      {ans.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Trả lời đúng
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                          <XCircle className="w-3.5 h-3.5" />
                          {ans.selectedOptionId ? 'Trả lời sai' : 'Bỏ trống (Sai)'}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-slate-600 tabular-nums">
                      +{ans.earnedPoints} / {question.points} điểm
                    </span>
                  </div>

                  {/* Question Text */}
                  <p className="text-sm font-semibold text-slate-900">{question.questionText}</p>

                  {/* Options List */}
                  <div className="space-y-1.5">
                    {options.map((opt, optIdx) => {
                      const isChosen = ans.selectedOptionId === opt.id;
                      const isRight = Boolean(opt.isCorrect);

                      let boxStyle = 'bg-slate-50/70 border-slate-200 text-slate-700';
                      if (isRight) {
                        boxStyle = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold';
                      } else if (isChosen && !isRight) {
                        boxStyle = 'bg-rose-50 border-rose-400 text-rose-950 font-semibold';
                      }

                      return (
                        <div
                          key={opt.id}
                          className={`px-3.5 py-2 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-2 ${boxStyle}`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {isRight ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : isChosen ? (
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            ) : (
                              <span className="w-4 h-4 inline-block shrink-0" />
                            )}
                            <span>
                              {String.fromCharCode(65 + optIdx)}. {opt.optionText}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-bold">
                            {isChosen && (
                              <span
                                className={
                                  isRight ? 'text-emerald-700' : 'text-rose-700'
                                }
                              >
                                Bạn đã chọn
                              </span>
                            )}
                            {isRight && (
                              <span className="text-emerald-700">
                                {isChosen ? '· Đáp án đúng' : 'Đáp án đúng'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* UC-4.3: AI Explanation strictly for WRONG answers */}
                  {!ans.isCorrect && (
                    <div className="pt-2 border-t border-slate-200/70 space-y-2.5">
                      {ans.aiExplanation ? (
                        <div className="p-3.5 rounded-xl bg-indigo-50/80 border border-indigo-200 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800">
                              <Sparkles className="w-4 h-4 text-indigo-600" />
                              AI Giải Thích Lỗi Sai
                            </span>
                            {canRequestAi && (
                              <button
                                type="button"
                                onClick={() => handleRequestAiExplain(ans.questionId, true)}
                                disabled={isAiLoading}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer disabled:opacity-50"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>{isAiLoading ? 'Đang tạo lại...' : 'Giải thích lại'}</span>
                              </button>
                            )}
                          </div>
                          <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                            {ans.aiExplanation}
                          </div>
                        </div>
                      ) : canRequestAi ? (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            isLoading={isAiLoading}
                            leftIcon={<Sparkles className="w-4 h-4 text-indigo-600" />}
                            onClick={() => handleRequestAiExplain(ans.questionId)}
                          >
                            {isAiLoading ? 'AI đang phân tích lỗi sai...' : 'AI giải thích lỗi sai'}
                          </Button>
                          {aiError && (
                            <span className="text-xs text-rose-600 font-medium">{aiError}</span>
                          )}
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Award className="w-4 h-4 text-indigo-600" />
              <span>
                {canRequestAi
                  ? 'Bấm "AI giải thích lỗi sai" ở các câu làm sai để xem phân tích chi tiết bằng tiếng Việt.'
                  : 'Chế độ xem chi tiết kết quả bài làm của học viên.'}
              </span>
            </div>
            <Button onClick={onClose}>Đóng</Button>
          </div>
        </div>
      )}
    </Modal>
  );
};
