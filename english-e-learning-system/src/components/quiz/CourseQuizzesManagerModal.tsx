import React, { useState, useEffect } from 'react';
import {
  PlusCircle,
  Edit2,
  Trash2,
  CheckCircle2,
  ClipboardList,
  ArrowLeft,
  Save,
  Send,
  FileEdit,
  Plus,
  X,
} from 'lucide-react';
import { Modal } from '../ui/Modal.tsx';
import { Button } from '../ui/Button.tsx';
import { Input } from '../ui/Input.tsx';
import { LoadingSpinner } from '../ui/LoadingSpinner.tsx';
import { Course, Quiz, QuizQuestion, QuizStatus } from '../../types/index.ts';
import { quizService, QuestionOptionInput } from '../../services/quizService.ts';
import { useToast } from '../../hooks/useToast.tsx';

interface CourseQuizzesManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
  onUpdated?: () => void;
}

const DEFAULT_OPTIONS: QuestionOptionInput[] = [
  { optionText: '', isCorrect: true },
  { optionText: '', isCorrect: false },
  { optionText: '', isCorrect: false },
  { optionText: '', isCorrect: false },
];

export const CourseQuizzesManagerModal: React.FC<CourseQuizzesManagerModalProps> = ({
  isOpen,
  onClose,
  course,
  onUpdated,
}) => {
  const { addToast } = useToast();

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedQuizId, setSelectedQuizId] = useState<number | null>(null);

  // Quiz form state (create or edit metadata)
  const [quizFormOpen, setQuizFormOpen] = useState(false);
  const [editingQuizId, setEditingQuizId] = useState<number | null>(null);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDescription, setQuizDescription] = useState('');
  const [savingQuiz, setSavingQuiz] = useState(false);

  // Question form state (add or edit)
  const [questionFormOpen, setQuestionFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuizQuestion | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [points, setPoints] = useState<number>(1);
  const [order, setOrder] = useState<number>(1);
  const [options, setOptions] = useState<QuestionOptionInput[]>(DEFAULT_OPTIONS);
  const [savingQuestion, setSavingQuestion] = useState(false);

  const selectedQuiz = quizzes.find((q) => q.id === selectedQuizId) || null;

  const fetchQuizzes = async (keepSelectedId?: number | null) => {
    if (!course) return;
    try {
      setLoading(true);
      const res = await quizService.getQuizzesByCourse(course.id);
      if (res.success && res.data) {
        setQuizzes(res.data);
        if (keepSelectedId !== undefined) {
          const stillExists = res.data.some((q) => q.id === keepSelectedId);
          setSelectedQuizId(stillExists ? keepSelectedId : null);
        }
      }
    } catch (err: any) {
      addToast(err.message || 'Không thể tải danh sách bài kiểm tra.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && course) {
      setSelectedQuizId(null);
      setQuizFormOpen(false);
      setQuestionFormOpen(false);
      fetchQuizzes(null);
    }
  }, [isOpen, course?.id]);

  const openCreateQuizForm = () => {
    setEditingQuizId(null);
    setQuizTitle('');
    setQuizDescription('');
    setQuizFormOpen(true);
  };

  const openEditQuizForm = (quiz: Quiz) => {
    setEditingQuizId(quiz.id);
    setQuizTitle(quiz.title);
    setQuizDescription(quiz.description || '');
    setQuizFormOpen(true);
  };

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;
    if (!quizTitle.trim()) {
      addToast('Vui lòng nhập tiêu đề bài kiểm tra.', 'error');
      return;
    }

    try {
      setSavingQuiz(true);
      if (editingQuizId) {
        await quizService.updateQuiz(editingQuizId, {
          title: quizTitle.trim(),
          description: quizDescription.trim() || null,
        });
        addToast('Đã cập nhật thông tin bài kiểm tra.', 'success');
        await fetchQuizzes(selectedQuizId);
      } else {
        const res = await quizService.createQuiz(course.id, {
          title: quizTitle.trim(),
          description: quizDescription.trim() || undefined,
          status: 'DRAFT',
        });
        addToast('Đã tạo bài kiểm tra nháp. Hãy thêm câu hỏi trước khi xuất bản.', 'success');
        const createdId = res.data?.id ?? null;
        await fetchQuizzes(createdId);
      }
      setQuizFormOpen(false);
      if (onUpdated) onUpdated();
    } catch (err: any) {
      addToast(err.message || 'Không thể lưu bài kiểm tra.', 'error');
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleToggleStatus = async (quiz: Quiz) => {
    const nextStatus: QuizStatus = quiz.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await quizService.updateQuiz(quiz.id, { status: nextStatus });
      addToast(
        nextStatus === 'PUBLISHED'
          ? 'Đã xuất bản bài kiểm tra cho học viên!'
          : 'Đã chuyển bài kiểm tra về bản nháp.',
        'success'
      );
      await fetchQuizzes(selectedQuizId);
      if (onUpdated) onUpdated();
    } catch (err: any) {
      addToast(err.message || 'Không thể cập nhật trạng thái bài kiểm tra.', 'error');
    }
  };

  const handleDeleteQuiz = async (quizId: number) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa bài kiểm tra này cùng toàn bộ câu hỏi?')) return;
    try {
      await quizService.deleteQuiz(quizId);
      addToast('Đã xóa bài kiểm tra thành công.', 'success');
      await fetchQuizzes(selectedQuizId === quizId ? null : selectedQuizId);
      if (onUpdated) onUpdated();
    } catch (err: any) {
      addToast(err.message || 'Không thể xóa bài kiểm tra.', 'error');
    }
  };

  const openCreateQuestionForm = () => {
    if (!selectedQuiz) return;
    setEditingQuestion(null);
    setQuestionText('');
    setPoints(1);
    setOrder((selectedQuiz.questions?.length || 0) + 1);
    setOptions([
      { optionText: '', isCorrect: true },
      { optionText: '', isCorrect: false },
      { optionText: '', isCorrect: false },
      { optionText: '', isCorrect: false },
    ]);
    setQuestionFormOpen(true);
  };

  const openEditQuestionForm = (question: QuizQuestion) => {
    setEditingQuestion(question);
    setQuestionText(question.questionText);
    setPoints(question.points);
    setOrder(question.order);
    const existingOpts = (question.options || []).map((o) => ({
      optionText: o.optionText,
      isCorrect: Boolean(o.isCorrect),
      order: o.order,
    }));
    setOptions(
      existingOpts.length >= 2
        ? existingOpts
        : [
            { optionText: '', isCorrect: true },
            { optionText: '', isCorrect: false },
          ]
    );
    setQuestionFormOpen(true);
  };

  const handleAddOptionRow = () => {
    if (options.length >= 8) {
      addToast('Mỗi câu hỏi tối đa 8 đáp án.', 'warning');
      return;
    }
    setOptions((prev) => [...prev, { optionText: '', isCorrect: false }]);
  };

  const handleRemoveOptionRow = (index: number) => {
    if (options.length <= 2) {
      addToast('Mỗi câu hỏi trắc nghiệm phải có ít nhất 2 đáp án.', 'warning');
      return;
    }
    setOptions((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (!next.some((o) => o.isCorrect) && next.length > 0) {
        next[0] = { ...next[0], isCorrect: true };
      }
      return next;
    });
  };

  const handleSelectCorrectOption = (index: number) => {
    setOptions((prev) =>
      prev.map((opt, idx) => ({
        ...opt,
        isCorrect: idx === index,
      }))
    );
  };

  const handleOptionTextChange = (index: number, value: string) => {
    setOptions((prev) =>
      prev.map((opt, idx) => (idx === index ? { ...opt, optionText: value } : opt))
    );
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuiz) return;

    if (!questionText.trim()) {
      addToast('Vui lòng nhập nội dung câu hỏi.', 'error');
      return;
    }
    if (!Number.isFinite(Number(points)) || Number(points) <= 0) {
      addToast('Điểm của câu hỏi phải lớn hơn 0.', 'error');
      return;
    }
    if (options.some((o) => !o.optionText.trim())) {
      addToast('Vui lòng điền đầy đủ nội dung tất cả các đáp án.', 'error');
      return;
    }
    if (options.filter((o) => o.isCorrect).length !== 1) {
      addToast('Mỗi câu hỏi phải có đúng 1 đáp án đúng.', 'error');
      return;
    }

    const payload = {
      questionText: questionText.trim(),
      points: Number(points),
      order: Number(order) || 1,
      options: options.map((o, idx) => ({
        optionText: o.optionText.trim(),
        isCorrect: o.isCorrect,
        order: idx + 1,
      })),
    };

    try {
      setSavingQuestion(true);
      if (editingQuestion) {
        await quizService.updateQuestion(editingQuestion.id, payload);
        addToast('Cập nhật câu hỏi thành công!', 'success');
      } else {
        await quizService.addQuestion(selectedQuiz.id, payload);
        addToast('Đã thêm câu hỏi mới!', 'success');
      }
      setQuestionFormOpen(false);
      await fetchQuizzes(selectedQuiz.id);
      if (onUpdated) onUpdated();
    } catch (err: any) {
      addToast(err.message || 'Không thể lưu câu hỏi.', 'error');
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (questionId: number) => {
    if (!selectedQuiz) return;
    if (!window.confirm('Bạn có chắc chắn muốn xóa câu hỏi này khỏi bài kiểm tra?')) return;
    try {
      await quizService.deleteQuestion(questionId);
      addToast('Đã xóa câu hỏi.', 'success');
      await fetchQuizzes(selectedQuiz.id);
      if (onUpdated) onUpdated();
    } catch (err: any) {
      addToast(err.message || 'Không thể xóa câu hỏi.', 'error');
    }
  };

  if (!course) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Quản Lý Bài Kiểm Tra — ${course.title}`}
      maxWidth="3xl"
    >
      <div className="space-y-5">
        {loading ? (
          <LoadingSpinner message="Đang tải danh sách bài kiểm tra..." />
        ) : !selectedQuiz ? (
          /* VIEW 1: COURSE QUIZZES LIST */
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Danh sách bài kiểm tra ({quizzes.length})
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tạo bài kiểm tra nháp, thêm câu hỏi trắc nghiệm và xuất bản để học viên làm bài.
                </p>
              </div>
              <Button
                size="sm"
                leftIcon={<PlusCircle className="w-4 h-4" />}
                onClick={openCreateQuizForm}
              >
                Tạo Bài Kiểm Tra Mới
              </Button>
            </div>

            {quizFormOpen && (
              <form
                onSubmit={handleSaveQuiz}
                className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900">
                    {editingQuizId ? 'Chỉnh sửa thông tin bài kiểm tra' : 'Tạo bài kiểm tra mới (Lưu nháp)'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setQuizFormOpen(false)}
                    className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <Input
                  label="Tiêu đề bài kiểm tra"
                  placeholder="VD: Kiểm tra Ngữ pháp Unit 1"
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  required
                />

                <div className="space-y-1">
                  <label className="block text-sm font-medium text-slate-700">
                    Mô tả ngắn (không bắt buộc)
                  </label>
                  <textarea
                    rows={2}
                    value={quizDescription}
                    onChange={(e) => setQuizDescription(e.target.value)}
                    placeholder="Nội dung trọng tâm hoặc hướng dẫn cho học viên..."
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setQuizFormOpen(false)}
                  >
                    Hủy
                  </Button>
                  <Button type="submit" size="sm" isLoading={savingQuiz} leftIcon={<Save className="w-4 h-4" />}>
                    {editingQuizId ? 'Lưu Thay Đổi' : 'Tạo Bài Kiểm Tra'}
                  </Button>
                </div>
              </form>
            )}

            {quizzes.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-3">
                <ClipboardList className="w-10 h-10 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-700">
                  Khóa học chưa có bài kiểm tra nào
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Hãy bấm "Tạo Bài Kiểm Tra Mới" để soạn câu hỏi trắc nghiệm và thiết lập điểm số.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                {quizzes.map((quiz) => {
                  const isPublished = quiz.status === 'PUBLISHED';
                  const qCount = quiz.questionsCount ?? quiz.questions?.length ?? 0;
                  return (
                    <div
                      key={quiz.id}
                      className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900">{quiz.title}</h4>
                          <span
                            className={`text-xs font-semibold ${
                              isPublished ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            · {isPublished ? 'Đã xuất bản' : 'Bản nháp'}
                          </span>
                        </div>
                        {quiz.description && (
                          <p className="text-xs text-slate-500 line-clamp-2">{quiz.description}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-0.5 tabular-nums">
                          <span>{qCount} câu hỏi</span>
                          <span aria-hidden="true">·</span>
                          <span>Tổng {quiz.totalPoints ?? 0} điểm</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedQuizId(quiz.id);
                            setQuizFormOpen(false);
                            setQuestionFormOpen(false);
                          }}
                        >
                          Soạn câu hỏi ({qCount})
                        </Button>

                        <Button
                          size="sm"
                          variant={isPublished ? 'outline' : 'primary'}
                          leftIcon={isPublished ? <FileEdit className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                          onClick={() => handleToggleStatus(quiz)}
                        >
                          {isPublished ? 'Chuyển nháp' : 'Xuất bản'}
                        </Button>

                        <button
                          onClick={() => openEditQuizForm(quiz)}
                          className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                          title="Sửa tiêu đề & mô tả"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleDeleteQuiz(quiz.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Xóa bài kiểm tra"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* VIEW 2: QUESTION BUILDER FOR SELECTED QUIZ */
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="space-y-1">
                <button
                  onClick={() => {
                    setSelectedQuizId(null);
                    setQuestionFormOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Quay lại danh sách bài kiểm tra</span>
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-base font-bold text-slate-900">{selectedQuiz.title}</h4>
                  <span
                    className={`text-xs font-semibold ${
                      selectedQuiz.status === 'PUBLISHED' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    · {selectedQuiz.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 tabular-nums">
                  {selectedQuiz.questions?.length || 0} câu hỏi · Tổng {selectedQuiz.totalPoints ?? 0} điểm
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant={selectedQuiz.status === 'PUBLISHED' ? 'outline' : 'secondary'}
                  leftIcon={
                    selectedQuiz.status === 'PUBLISHED' ? (
                      <FileEdit className="w-3.5 h-3.5" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )
                  }
                  onClick={() => handleToggleStatus(selectedQuiz)}
                >
                  {selectedQuiz.status === 'PUBLISHED' ? 'Chuyển về nháp' : 'Xuất bản đề'}
                </Button>
                <Button
                  size="sm"
                  leftIcon={<PlusCircle className="w-4 h-4" />}
                  onClick={openCreateQuestionForm}
                >
                  Thêm Câu Hỏi
                </Button>
              </div>
            </div>

            {questionFormOpen && (
              <form
                onSubmit={handleSaveQuestion}
                className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h5 className="text-sm font-bold text-slate-900">
                    {editingQuestion ? 'Chỉnh sửa câu hỏi trắc nghiệm' : 'Thêm câu hỏi trắc nghiệm mới'}
                  </h5>
                  <button
                    type="button"
                    onClick={() => setQuestionFormOpen(false)}
                    className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="block text-sm font-medium text-slate-700">Nội dung câu hỏi</label>
                  <textarea
                    rows={2}
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    placeholder="VD: Choose the correct form of the verb..."
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Điểm câu hỏi"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="100"
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                    required
                  />
                  <Input
                    label="Thứ tự hiển thị"
                    type="number"
                    min="1"
                    value={order}
                    onChange={(e) => setOrder(Number(e.target.value))}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-700">
                      Các đáp án (chọn đúng 1 đáp án đúng)
                    </label>
                    <button
                      type="button"
                      onClick={handleAddOptionRow}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm đáp án</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {options.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="correct-option-radio"
                          checked={opt.isCorrect}
                          onChange={() => handleSelectCorrectOption(idx)}
                          className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                          title="Đánh dấu là đáp án đúng"
                        />
                        <input
                          type="text"
                          value={opt.optionText}
                          onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                          placeholder={`Đáp án ${String.fromCharCode(65 + idx)}`}
                          className={`flex-1 rounded-xl border px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                            opt.isCorrect ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-slate-300'
                          }`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveOptionRow(idx)}
                          className="p-2 text-slate-400 hover:text-rose-600 rounded-lg transition cursor-pointer shrink-0"
                          title="Xóa đáp án này"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-indigo-100">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setQuestionFormOpen(false)}
                  >
                    Hủy
                  </Button>
                  <Button type="submit" size="sm" isLoading={savingQuestion} leftIcon={<Save className="w-4 h-4" />}>
                    {editingQuestion ? 'Cập Nhật Câu Hỏi' : 'Lưu Câu Hỏi'}
                  </Button>
                </div>
              </form>
            )}

            {(selectedQuiz.questions || []).length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-2">
                <p className="text-sm font-semibold text-slate-700">Bài kiểm tra chưa có câu hỏi nào</p>
                <p className="text-xs text-slate-500">
                  Hãy thêm ít nhất 1 câu hỏi trắc nghiệm trước khi xuất bản bài kiểm tra.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
                {(selectedQuiz.questions || []).map((q, qIndex) => (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl border border-slate-200 bg-white space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                          <span className="font-bold text-indigo-700">Câu {qIndex + 1}</span>
                          <span aria-hidden="true">·</span>
                          <span>{q.points} điểm</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{q.questionText}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => openEditQuestionForm(q)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                          title="Sửa câu hỏi"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Xóa câu hỏi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(q.options || []).map((opt, optIdx) => (
                        <div
                          key={opt.id}
                          className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                            opt.isCorrect
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <span>
                            {String.fromCharCode(65 + optIdx)}. {opt.optionText}
                          </span>
                          {opt.isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </Modal>
  );
};
