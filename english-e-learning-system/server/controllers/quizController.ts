import { Response } from 'express';
import { quizService } from '../services/quizService.ts';
import { AuthRequest } from '../types/index.ts';

function handleQuizError(res: Response, error: any, fallbackMsg: string) {
  const msg: string = error?.message || fallbackMsg;
  if (msg.startsWith('UNAUTHORIZED:')) {
    return res.status(401).json({ success: false, message: msg.replace('UNAUTHORIZED: ', '') });
  }
  if (msg.startsWith('COURSE_EXPIRED:')) {
    return res.status(403).json({
      success: false,
      code: 'COURSE_EXPIRED',
      message: msg.replace('COURSE_EXPIRED: ', ''),
    });
  }
  if (msg.startsWith('FORBIDDEN:')) {
    return res.status(403).json({ success: false, message: msg.replace('FORBIDDEN: ', '') });
  }
  if (msg.startsWith('NOT_FOUND:')) {
    return res.status(404).json({ success: false, message: msg.replace('NOT_FOUND: ', '') });
  }
  if (msg.startsWith('VALIDATION:')) {
    return res.status(400).json({ success: false, message: msg.replace('VALIDATION: ', '') });
  }
  if (msg.startsWith('CONFLICT:')) {
    return res.status(409).json({ success: false, message: msg.replace('CONFLICT: ', '') });
  }
  if (msg.startsWith('AI_QUOTA:')) {
    return res.status(429).json({ success: false, message: msg.replace('AI_QUOTA: ', '') });
  }
  if (msg.startsWith('AI_CONFIG:')) {
    return res.status(503).json({ success: false, message: msg.replace('AI_CONFIG: ', '') });
  }
  if (msg.startsWith('AI_ERROR:')) {
    return res.status(502).json({ success: false, message: msg.replace('AI_ERROR: ', '') });
  }
  return res.status(500).json({ success: false, message: msg || fallbackMsg });
}

export const quizController = {
  async getManagedQuizzes(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const courseId = req.query.courseId ? Number(req.query.courseId) : undefined;
      if (req.query.courseId && isNaN(courseId!)) {
        return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
      }
      const quizzes = await quizService.getManagedQuizzes(req.user, courseId);
      return res.json({ success: true, data: quizzes });
    } catch (error: any) {
      return handleQuizError(res, error, 'Lỗi tải danh sách bài kiểm tra.');
    }
  },

  async getCourseQuizzes(req: AuthRequest, res: Response) {
    try {
      const courseId = Number(req.params.courseId);
      if (isNaN(courseId)) {
        return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
      }
      const quizzes = await quizService.getQuizzesByCourse(courseId, req.user);
      return res.json({ success: true, data: quizzes });
    } catch (error: any) {
      return handleQuizError(res, error, 'Lỗi tải danh sách bài kiểm tra của khóa học.');
    }
  },

  async getQuizById(req: AuthRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'ID bài kiểm tra không hợp lệ.' });
      }
      const quiz = await quizService.getQuizById(id, req.user);
      return res.json({ success: true, data: quiz });
    } catch (error: any) {
      return handleQuizError(res, error, 'Lỗi tải chi tiết bài kiểm tra.');
    }
  },

  async createQuiz(req: AuthRequest, res: Response) {
    try {
      const courseId = Number(req.params.courseId);
      if (isNaN(courseId)) {
        return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
      }
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const quiz = await quizService.createQuiz(courseId, req.body, req.user);
      return res.status(201).json({
        success: true,
        message: 'Tạo bài kiểm tra mới thành công!',
        data: quiz,
      });
    } catch (error: any) {
      return handleQuizError(res, error, 'Không thể tạo bài kiểm tra.');
    }
  },

  async updateQuiz(req: AuthRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'ID bài kiểm tra không hợp lệ.' });
      }
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const quiz = await quizService.updateQuiz(id, req.body, req.user);
      return res.json({
        success: true,
        message: 'Cập nhật bài kiểm tra thành công!',
        data: quiz,
      });
    } catch (error: any) {
      return handleQuizError(res, error, 'Không thể cập nhật bài kiểm tra.');
    }
  },

  async deleteQuiz(req: AuthRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'ID bài kiểm tra không hợp lệ.' });
      }
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      await quizService.deleteQuiz(id, req.user);
      return res.json({
        success: true,
        message: 'Đã xóa bài kiểm tra thành công!',
      });
    } catch (error: any) {
      return handleQuizError(res, error, 'Không thể xóa bài kiểm tra.');
    }
  },

  async addQuestion(req: AuthRequest, res: Response) {
    try {
      const quizId = Number(req.params.quizId);
      if (isNaN(quizId)) {
        return res.status(400).json({ success: false, message: 'ID bài kiểm tra không hợp lệ.' });
      }
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const question = await quizService.addQuestion(quizId, req.body, req.user);
      return res.status(201).json({
        success: true,
        message: 'Đã thêm câu hỏi mới vào bài kiểm tra!',
        data: question,
      });
    } catch (error: any) {
      return handleQuizError(res, error, 'Không thể thêm câu hỏi.');
    }
  },

  async updateQuestion(req: AuthRequest, res: Response) {
    try {
      const questionId = Number(req.params.questionId);
      if (isNaN(questionId)) {
        return res.status(400).json({ success: false, message: 'ID câu hỏi không hợp lệ.' });
      }
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const question = await quizService.updateQuestion(questionId, req.body, req.user);
      return res.json({
        success: true,
        message: 'Cập nhật câu hỏi thành công!',
        data: question,
      });
    } catch (error: any) {
      return handleQuizError(res, error, 'Không thể cập nhật câu hỏi.');
    }
  },

  async deleteQuestion(req: AuthRequest, res: Response) {
    try {
      const questionId = Number(req.params.questionId);
      if (isNaN(questionId)) {
        return res.status(400).json({ success: false, message: 'ID câu hỏi không hợp lệ.' });
      }
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      await quizService.deleteQuestion(questionId, req.user);
      return res.json({
        success: true,
        message: 'Đã xóa câu hỏi khỏi bài kiểm tra!',
      });
    } catch (error: any) {
      return handleQuizError(res, error, 'Không thể xóa câu hỏi.');
    }
  },

  async submitAttempt(req: AuthRequest, res: Response) {
    try {
      const quizId = Number(req.params.quizId);
      if (isNaN(quizId)) {
        return res.status(400).json({ success: false, message: 'ID bài kiểm tra không hợp lệ.' });
      }
      const result = await quizService.submitQuizAttempt(quizId, req.body, req.user);
      return res.status(201).json({
        success: true,
        message: 'Nộp bài và chấm điểm thành công!',
        data: result,
      });
    } catch (error: any) {
      return handleQuizError(res, error, 'Không thể nộp bài kiểm tra.');
    }
  },

  async getMyAttempts(req: AuthRequest, res: Response) {
    try {
      const attempts = await quizService.getMyQuizAttempts(req.user);
      return res.json({ success: true, data: attempts });
    } catch (error: any) {
      return handleQuizError(res, error, 'Không thể tải lịch sử làm bài kiểm tra.');
    }
  },

  async getManagedAttempts(req: AuthRequest, res: Response) {
    try {
      const courseId = req.query.courseId ? Number(req.query.courseId) : undefined;
      const quizId = req.query.quizId ? Number(req.query.quizId) : undefined;
      const search = req.query.search ? String(req.query.search) : undefined;

      if (req.query.courseId && isNaN(courseId!)) {
        return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
      }
      if (req.query.quizId && isNaN(quizId!)) {
        return res.status(400).json({ success: false, message: 'ID bài kiểm tra không hợp lệ.' });
      }

      const attempts = await quizService.getManagedQuizAttempts(req.user, {
        courseId,
        quizId,
        search,
      });
      return res.json({ success: true, data: attempts });
    } catch (error: any) {
      return handleQuizError(res, error, 'Không thể tải danh sách kết quả bài kiểm tra.');
    }
  },

  async getAttemptDetail(req: AuthRequest, res: Response) {
    try {
      const attemptId = Number(req.params.attemptId);
      if (isNaN(attemptId)) {
        return res.status(400).json({ success: false, message: 'ID kết quả bài làm không hợp lệ.' });
      }
      const detail = await quizService.getQuizAttemptDetail(attemptId, req.user);
      return res.json({ success: true, data: detail });
    } catch (error: any) {
      return handleQuizError(res, error, 'Không thể tải chi tiết kết quả bài kiểm tra.');
    }
  },

  async explainWrongAnswer(req: AuthRequest, res: Response) {
    try {
      const attemptId = Number(req.params.attemptId);
      const questionId = Number(req.params.questionId);
      if (isNaN(attemptId) || isNaN(questionId)) {
        return res.status(400).json({ success: false, message: 'Tham số không hợp lệ.' });
      }
      const force = Boolean(req.body?.force);
      const result = await quizService.explainWrongAnswer(attemptId, questionId, req.user, force);
      return res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      return handleQuizError(res, error, 'Không thể tạo giải thích AI cho câu hỏi này.');
    }
  },
};
