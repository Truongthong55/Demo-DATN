import { db } from '../db/prisma.ts';
import { Quiz, QuizStatus } from '../types/index.ts';
import { computeEnrollmentAccessStatus } from '../utils/accessDuration.ts';
import { aiService } from './aiService.ts';

function formatAttemptSummary(attempt: any) {
  const totalQuestions =
    attempt.totalQuestions !== undefined
      ? Number(attempt.totalQuestions)
      : Number(attempt.correctCount || 0) + Number(attempt.wrongCount || 0);
  const maxScore = Number(attempt.maxScore || 0);
  const totalScore = Number(attempt.totalScore || 0);
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

  return {
    ...attempt,
    totalQuestions,
    percentage,
  };
}

function formatQuizResponse(quiz: Quiz, hideCorrectAnswers: boolean) {
  const questions = (quiz.questions || [])
    .slice()
    .sort((a, b) => (a.order ?? 1) - (b.order ?? 1))
    .map((q) => ({
      ...q,
      options: (q.options || [])
        .slice()
        .sort((a, b) => (a.order ?? 1) - (b.order ?? 1))
        .map((opt) =>
          hideCorrectAnswers
            ? {
                id: opt.id,
                questionId: opt.questionId,
                optionText: opt.optionText,
                order: opt.order,
              }
            : {
                id: opt.id,
                questionId: opt.questionId,
                optionText: opt.optionText,
                isCorrect: Boolean(opt.isCorrect),
                order: opt.order,
              }
        ),
    }));

  const totalPoints = questions.reduce((sum, q) => sum + Number(q.points || 0), 0);

  return {
    ...quiz,
    questions,
    questionsCount: questions.length,
    totalPoints: Math.round(totalPoints * 100) / 100,
  };
}

async function assertCourseManagePermission(courseId: number, user: { id: number; role: string }) {
  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course) {
    throw new Error('NOT_FOUND: Khóa học không tồn tại.');
  }

  if (user.role !== 'ADMIN' && course.teacherId !== user.id) {
    throw new Error('FORBIDDEN: Bạn không có quyền quản lý bài kiểm tra của khóa học này.');
  }

  return course;
}

async function assertStudentCourseAccess(courseId: number, user: { id: number; role: string }) {
  const enrollment = await db.enrollment.findFirst({
    where: { userId: user.id, courseId },
  });

  if (!enrollment) {
    throw new Error('FORBIDDEN: Bạn cần đăng ký khóa học để xem bài kiểm tra.');
  }

  const accessStatus = computeEnrollmentAccessStatus(enrollment);
  if (accessStatus.isExpired) {
    throw new Error(
      'COURSE_EXPIRED: Thời hạn truy cập khóa học đã hết. Vui lòng gia hạn khóa học để tiếp tục truy cập bài kiểm tra.'
    );
  }
}

function validateQuestionPayload(data: any) {
  const questionText = data?.questionText ? String(data.questionText).trim() : '';
  if (!questionText) {
    throw new Error('VALIDATION: Vui lòng nhập nội dung câu hỏi.');
  }

  const points = data?.points !== undefined && data?.points !== null ? Number(data.points) : 1;
  if (!Number.isFinite(points) || points <= 0 || points > 100) {
    throw new Error('VALIDATION: Điểm của mỗi câu hỏi phải lớn hơn 0 và không vượt quá 100.');
  }

  const rawOptions = Array.isArray(data?.options) ? data.options : [];
  if (rawOptions.length < 2) {
    throw new Error('VALIDATION: Mỗi câu hỏi trắc nghiệm phải có ít nhất 2 đáp án.');
  }
  if (rawOptions.length > 8) {
    throw new Error('VALIDATION: Mỗi câu hỏi chỉ hỗ trợ tối đa 8 đáp án.');
  }

  const normalizedOptions = rawOptions.map((opt: any, index: number) => {
    const optionText = opt?.optionText ? String(opt.optionText).trim() : '';
    if (!optionText) {
      throw new Error(`VALIDATION: Nội dung đáp án thứ ${index + 1} không được để trống.`);
    }
    return {
      optionText,
      isCorrect: Boolean(opt?.isCorrect),
      order: opt?.order !== undefined && opt?.order !== null ? Number(opt.order) : index + 1,
    };
  });

  const correctCount = normalizedOptions.filter((o) => o.isCorrect).length;
  if (correctCount !== 1) {
    throw new Error('VALIDATION: Mỗi câu hỏi phải có đúng 1 đáp án đúng.');
  }

  return {
    questionText,
    points: Math.round(points * 100) / 100,
    options: normalizedOptions,
  };
}

export const quizService = {
  async getManagedQuizzes(user: { id: number; role: string }, courseId?: number) {
    if (user.role !== 'ADMIN' && user.role !== 'TEACHER') {
      throw new Error('FORBIDDEN: Chỉ Giảng viên và Admin mới có quyền quản lý bài kiểm tra.');
    }

    const list = await db.quiz.findMany({
      where: {
        ...(courseId !== undefined ? { courseId } : {}),
        ...(user.role === 'TEACHER' ? { teacherId: user.id } : {}),
      },
    });

    return list.map((q) => formatQuizResponse(q as Quiz, false));
  },

  async getQuizzesByCourse(courseId: number, user?: { id: number; role: string }) {
    if (!user) {
      throw new Error('UNAUTHORIZED: Yêu cầu đăng nhập để xem bài kiểm tra.');
    }

    const course = await db.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new Error('NOT_FOUND: Khóa học không tồn tại.');
    }

    if (user.role === 'STUDENT') {
      await assertStudentCourseAccess(courseId, user);
      const published = await db.quiz.findMany({
        where: { courseId, status: 'PUBLISHED' },
      });
      const userAttempts = await db.quizAttempt.findMany({
        where: { userId: user.id },
      });
      return published.map((q) => {
        const formatted = formatQuizResponse(q as Quiz, true);
        const match = userAttempts.find((a) => a.quizId === q.id);
        return {
          ...formatted,
          myAttempt: match
            ? {
                id: match.id,
                quizId: match.quizId,
                userId: match.userId,
                totalScore: match.totalScore,
                maxScore: match.maxScore,
                correctCount: match.correctCount,
                wrongCount: match.wrongCount,
                totalQuestions: formatted.questionsCount,
                percentage:
                  match.maxScore > 0 ? Math.round((match.totalScore / match.maxScore) * 100) : 0,
                submittedAt: match.submittedAt,
              }
            : null,
        };
      });
    }

    if (user.role === 'TEACHER' && course.teacherId !== user.id) {
      throw new Error('FORBIDDEN: Bạn không có quyền xem danh sách bài kiểm tra nháp của khóa học này.');
    }

    const allQuizzes = await db.quiz.findMany({ where: { courseId } });
    return allQuizzes.map((q) => formatQuizResponse(q as Quiz, false));
  },

  async getQuizById(quizId: number, user?: { id: number; role: string }) {
    if (!user) {
      throw new Error('UNAUTHORIZED: Yêu cầu đăng nhập để xem chi tiết bài kiểm tra.');
    }

    const quiz = await db.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) {
      throw new Error('NOT_FOUND: Không tìm thấy bài kiểm tra.');
    }

    if (user.role === 'STUDENT') {
      if (quiz.status !== 'PUBLISHED') {
        throw new Error('FORBIDDEN: Bài kiểm tra này chưa được xuất bản.');
      }
      await assertStudentCourseAccess(quiz.courseId, user);
      const formatted = formatQuizResponse(quiz as Quiz, true);
      const existingAttempt = await db.quizAttempt.findFirst({
        where: { quizId, userId: user.id },
      });
      return {
        ...formatted,
        myAttempt: existingAttempt
          ? {
              id: existingAttempt.id,
              quizId: existingAttempt.quizId,
              userId: existingAttempt.userId,
              totalScore: existingAttempt.totalScore,
              maxScore: existingAttempt.maxScore,
              correctCount: existingAttempt.correctCount,
              wrongCount: existingAttempt.wrongCount,
              totalQuestions: formatted.questionsCount,
              percentage:
                existingAttempt.maxScore > 0
                  ? Math.round((existingAttempt.totalScore / existingAttempt.maxScore) * 100)
                  : 0,
              submittedAt: existingAttempt.submittedAt,
            }
          : null,
      };
    }

    await assertCourseManagePermission(quiz.courseId, user);
    return formatQuizResponse(quiz as Quiz, false);
  },

  async createQuiz(courseId: number, data: any, user: { id: number; role: string }) {
    await assertCourseManagePermission(courseId, user);

    const title = data?.title ? String(data.title).trim() : '';
    if (!title) {
      throw new Error('VALIDATION: Vui lòng nhập tiêu đề bài kiểm tra.');
    }

    const description = data?.description ? String(data.description).trim() : null;
    const requestedStatus: QuizStatus = data?.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';

    if (requestedStatus === 'PUBLISHED') {
      throw new Error('VALIDATION: Vui lòng lưu nháp và thêm ít nhất 1 câu hỏi trước khi xuất bản bài kiểm tra.');
    }

    const created = await db.quiz.create({
      data: {
        title,
        description,
        status: requestedStatus,
        courseId,
        createdById: user.id,
      },
    });

    return formatQuizResponse(created as Quiz, false);
  },

  async updateQuiz(quizId: number, data: any, user: { id: number; role: string }) {
    const existing = await db.quiz.findUnique({ where: { id: quizId } });
    if (!existing) {
      throw new Error('NOT_FOUND: Không tìm thấy bài kiểm tra.');
    }

    await assertCourseManagePermission(existing.courseId, user);

    const updateData: { title?: string; description?: string | null; status?: QuizStatus } = {};

    if (data?.title !== undefined) {
      const title = String(data.title).trim();
      if (!title) {
        throw new Error('VALIDATION: Tiêu đề bài kiểm tra không được để trống.');
      }
      updateData.title = title;
    }

    if (data?.description !== undefined) {
      updateData.description = data.description ? String(data.description).trim() : null;
    }

    if (data?.status !== undefined) {
      if (data.status !== 'DRAFT' && data.status !== 'PUBLISHED') {
        throw new Error('VALIDATION: Trạng thái bài kiểm tra không hợp lệ (DRAFT hoặc PUBLISHED).');
      }
      if (data.status === 'PUBLISHED') {
        const questions = await db.quizQuestion.findMany({ where: { quizId } });
        if (questions.length === 0) {
          throw new Error('VALIDATION: Bài kiểm tra cần có ít nhất 1 câu hỏi trước khi xuất bản.');
        }
      }
      updateData.status = data.status;
    }

    const updated = await db.quiz.update({
      where: { id: quizId },
      data: updateData,
    });

    return formatQuizResponse(updated as Quiz, false);
  },

  async deleteQuiz(quizId: number, user: { id: number; role: string }) {
    const existing = await db.quiz.findUnique({ where: { id: quizId } });
    if (!existing) {
      throw new Error('NOT_FOUND: Không tìm thấy bài kiểm tra để xóa.');
    }

    await assertCourseManagePermission(existing.courseId, user);
    await db.quiz.delete({ where: { id: quizId } });
    return { id: quizId };
  },

  async addQuestion(quizId: number, data: any, user: { id: number; role: string }) {
    const quiz = await db.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) {
      throw new Error('NOT_FOUND: Không tìm thấy bài kiểm tra.');
    }

    await assertCourseManagePermission(quiz.courseId, user);
    const validated = validateQuestionPayload(data);

    const existingQuestions = await db.quizQuestion.findMany({ where: { quizId } });
    const order =
      data?.order !== undefined && data?.order !== null && Number.isFinite(Number(data.order))
        ? Number(data.order)
        : existingQuestions.length + 1;

    return await db.quizQuestion.create({
      data: {
        quizId,
        questionText: validated.questionText,
        points: validated.points,
        order,
        options: validated.options,
      },
    });
  },

  async updateQuestion(questionId: number, data: any, user: { id: number; role: string }) {
    const existing = await db.quizQuestion.findUnique({ where: { id: questionId } });
    if (!existing || !existing.quiz) {
      throw new Error('NOT_FOUND: Không tìm thấy câu hỏi cần cập nhật.');
    }

    await assertCourseManagePermission(existing.quiz.courseId, user);
    const validated = validateQuestionPayload(data);
    const order =
      data?.order !== undefined && data?.order !== null && Number.isFinite(Number(data.order))
        ? Number(data.order)
        : existing.order;

    return await db.quizQuestion.update({
      where: { id: questionId },
      data: {
        questionText: validated.questionText,
        points: validated.points,
        order,
        options: validated.options,
      },
    });
  },

  async deleteQuestion(questionId: number, user: { id: number; role: string }) {
    const existing = await db.quizQuestion.findUnique({ where: { id: questionId } });
    if (!existing || !existing.quiz) {
      throw new Error('NOT_FOUND: Không tìm thấy câu hỏi để xóa.');
    }

    await assertCourseManagePermission(existing.quiz.courseId, user);
    await db.quizQuestion.delete({ where: { id: questionId } });

    const remaining = await db.quizQuestion.findMany({ where: { quizId: existing.quizId } });
    if (remaining.length === 0 && existing.quiz.status === 'PUBLISHED') {
      await db.quiz.update({
        where: { id: existing.quizId },
        data: { status: 'DRAFT' },
      });
    }

    return { id: questionId, quizId: existing.quizId };
  },

  async submitQuizAttempt(
    quizId: number,
    data: { answers?: Array<{ questionId: number; selectedOptionId?: number | null }> },
    user?: { id: number; role: string }
  ) {
    if (!user) {
      throw new Error('UNAUTHORIZED: Yêu cầu đăng nhập để làm bài kiểm tra.');
    }

    if (user.role !== 'STUDENT') {
      throw new Error('FORBIDDEN: Chỉ Học viên mới được phép làm và nộp bài kiểm tra.');
    }

    const quiz = await db.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) {
      throw new Error('NOT_FOUND: Không tìm thấy bài kiểm tra.');
    }

    if (quiz.status !== 'PUBLISHED') {
      throw new Error('FORBIDDEN: Bài kiểm tra này chưa được xuất bản.');
    }

    await assertStudentCourseAccess(quiz.courseId, user);

    const existingAttempt = await db.quizAttempt.findFirst({
      where: { quizId, userId: user.id },
    });
    if (existingAttempt) {
      throw new Error('CONFLICT: Bạn đã hoàn thành bài kiểm tra này rồi, không thể làm lại.');
    }

    const questions = (quiz.questions || []).slice().sort((a, b) => (a.order ?? 1) - (b.order ?? 1));
    if (questions.length === 0) {
      throw new Error('VALIDATION: Bài kiểm tra chưa có câu hỏi nào.');
    }

    const rawAnswers = Array.isArray(data?.answers) ? data.answers : [];
    const submittedMap = new Map<number, number | null>();

    for (const item of rawAnswers) {
      const qId = Number(item?.questionId);
      if (!Number.isInteger(qId) || qId <= 0) {
        throw new Error('VALIDATION: Dữ liệu câu hỏi nộp bài không hợp lệ.');
      }
      if (submittedMap.has(qId)) {
        throw new Error('VALIDATION: Phát hiện câu hỏi bị trùng lặp trong bài nộp.');
      }
      const targetQuestion = questions.find((q) => q.id === qId);
      if (!targetQuestion) {
        throw new Error('VALIDATION: Câu hỏi không thuộc bài kiểm tra này.');
      }

      let selectedOptionId: number | null = null;
      if (item.selectedOptionId !== undefined && item.selectedOptionId !== null) {
        const optId = Number(item.selectedOptionId);
        const validOption = (targetQuestion.options || []).find((o) => o.id === optId);
        if (!validOption) {
          throw new Error('VALIDATION: Đáp án được chọn không thuộc câu hỏi tương ứng.');
        }
        selectedOptionId = optId;
      }

      submittedMap.set(qId, selectedOptionId);
    }

    const answeredCount = Array.from(submittedMap.values()).filter((v) => v !== null).length;
    if (answeredCount === 0) {
      throw new Error('VALIDATION: Vui lòng chọn ít nhất 1 đáp án trước khi nộp bài.');
    }

    let totalScore = 0;
    let maxScore = 0;
    let correctCount = 0;
    let wrongCount = 0;

    const gradedAnswers = questions.map((question) => {
      const qPoints = Number(question.points || 0);
      maxScore += qPoints;

      const selectedOptionId = submittedMap.get(question.id) ?? null;
      const correctOption = (question.options || []).find((o) => Boolean(o.isCorrect));
      const isCorrect = Boolean(
        selectedOptionId !== null && correctOption && selectedOptionId === correctOption.id
      );
      const earnedPoints = isCorrect ? qPoints : 0;

      if (isCorrect) {
        correctCount += 1;
        totalScore += qPoints;
      } else {
        wrongCount += 1;
      }

      return {
        questionId: question.id,
        selectedOptionId,
        isCorrect,
        earnedPoints: Math.round(earnedPoints * 100) / 100,
      };
    });

    const roundedTotalScore = Math.round(totalScore * 100) / 100;
    const roundedMaxScore = Math.round(maxScore * 100) / 100;

    const created = await db.quizAttempt.createWithAnswers({
      data: {
        quizId,
        userId: user.id,
        totalScore: roundedTotalScore,
        maxScore: roundedMaxScore,
        correctCount,
        wrongCount,
        answers: gradedAnswers,
      },
    });

    if (!created) {
      throw new Error('Không thể lưu kết quả bài kiểm tra.');
    }

    return {
      id: created.id,
      quizId: created.quizId,
      userId: created.userId,
      totalScore: created.totalScore,
      maxScore: created.maxScore,
      correctCount: created.correctCount,
      wrongCount: created.wrongCount,
      totalQuestions: questions.length,
      percentage: roundedMaxScore > 0 ? Math.round((roundedTotalScore / roundedMaxScore) * 100) : 0,
      submittedAt: created.submittedAt,
      quiz: created.quiz,
    };
  },

  async getMyQuizAttempts(user?: { id: number; role: string }) {
    if (!user) {
      throw new Error('UNAUTHORIZED: Yêu cầu đăng nhập để xem lịch sử làm bài.');
    }
    if (user.role !== 'STUDENT') {
      throw new Error('FORBIDDEN: Chỉ Học viên mới có lịch sử làm bài cá nhân.');
    }

    const list = await db.quizAttempt.findMany({
      where: { userId: user.id },
    });

    return list.map(formatAttemptSummary);
  },

  async getManagedQuizAttempts(
    user?: { id: number; role: string },
    filters?: { courseId?: number; quizId?: number; search?: string }
  ) {
    if (!user) {
      throw new Error('UNAUTHORIZED: Yêu cầu đăng nhập.');
    }
    if (user.role !== 'TEACHER' && user.role !== 'ADMIN') {
      throw new Error('FORBIDDEN: Chỉ Giảng viên và Admin mới có quyền xem kết quả bài kiểm tra của học viên.');
    }

    if (filters?.courseId !== undefined && user.role === 'TEACHER') {
      const course = await db.course.findUnique({ where: { id: filters.courseId } });
      if (!course) {
        throw new Error('NOT_FOUND: Khóa học không tồn tại.');
      }
      if (course.teacherId !== user.id) {
        throw new Error('FORBIDDEN: Bạn không phụ trách khóa học này.');
      }
    }

    const list = await db.quizAttempt.findMany({
      where: {
        ...(user.role === 'TEACHER' ? { teacherId: user.id } : {}),
        ...(filters?.courseId !== undefined ? { courseId: filters.courseId } : {}),
        ...(filters?.quizId !== undefined ? { quizId: filters.quizId } : {}),
        ...(filters?.search ? { search: filters.search } : {}),
      },
    });

    return list.map(formatAttemptSummary);
  },

  async getQuizAttemptDetail(attemptId: number, user?: { id: number; role: string }) {
    if (!user) {
      throw new Error('UNAUTHORIZED: Yêu cầu đăng nhập để xem chi tiết kết quả.');
    }

    const attempt = await db.quizAttempt.findUnique({ where: { id: attemptId } });
    if (!attempt) {
      throw new Error('NOT_FOUND: Không tìm thấy kết quả bài kiểm tra.');
    }

    if (user.role === 'STUDENT') {
      if (attempt.userId !== user.id) {
        throw new Error('FORBIDDEN: Bạn không có quyền xem bài làm của học viên khác.');
      }
    } else if (user.role === 'TEACHER') {
      const teacherId = attempt.quiz?.course?.teacherId;
      if (teacherId !== user.id) {
        throw new Error('FORBIDDEN: Bạn chỉ được xem kết quả bài kiểm tra thuộc khóa học mình phụ trách.');
      }
    } else if (user.role !== 'ADMIN') {
      throw new Error('FORBIDDEN: Không có quyền truy cập kết quả bài kiểm tra.');
    }

    return formatAttemptSummary(attempt);
  },

  async explainWrongAnswer(
    attemptId: number,
    questionId: number,
    user?: { id: number; role: string },
    force = false
  ) {
    if (!user) {
      throw new Error('UNAUTHORIZED: Yêu cầu đăng nhập để sử dụng AI giải thích.');
    }
    if (user.role !== 'STUDENT') {
      throw new Error('FORBIDDEN: Chỉ Học viên mới được sử dụng tính năng AI giải thích lỗi sai.');
    }

    const attempt = await db.quizAttempt.findUnique({ where: { id: attemptId } });
    if (!attempt) {
      throw new Error('NOT_FOUND: Không tìm thấy lượt làm bài kiểm tra.');
    }
    if (attempt.userId !== user.id) {
      throw new Error('FORBIDDEN: Bạn chỉ có thể yêu cầu AI giải thích cho bài làm của chính mình.');
    }

    const answer = (attempt.answers || []).find((a: any) => a.questionId === questionId);
    if (!answer || !answer.question) {
      throw new Error('NOT_FOUND: Không tìm thấy câu hỏi trong lượt làm bài này.');
    }

    if (answer.isCorrect) {
      throw new Error('VALIDATION: Chỉ hỗ trợ AI giải thích cho các câu trả lời sai.');
    }

    if (answer.aiExplanation && !force) {
      return {
        attemptId,
        questionId,
        explanation: answer.aiExplanation,
        cached: true,
      };
    }

    const options = (answer.question.options || [])
      .slice()
      .sort((a: any, b: any) => (a.order ?? 1) - (b.order ?? 1));
    const correctOption = options.find((o: any) => Boolean(o.isCorrect));

    if (!correctOption) {
      throw new Error('VALIDATION: Câu hỏi chưa có đáp án đúng để AI đối chiếu.');
    }

    const selectedOptionText = answer.selectedOption?.optionText || null;

    const explanation = await aiService.explainWrongQuizAnswer({
      quizTitle: attempt.quiz?.title,
      questionText: answer.question.questionText,
      options: options.map((o: any) => ({
        optionText: o.optionText,
        isCorrect: Boolean(o.isCorrect),
      })),
      selectedOptionText,
      correctOptionText: correctOption.optionText,
    });

    await db.quizAttempt.saveAiExplanation(attemptId, questionId, explanation);

    return {
      attemptId,
      questionId,
      explanation,
      cached: false,
    };
  },
};
