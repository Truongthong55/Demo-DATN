import { Response } from 'express';
import { enrollmentService } from '../services/enrollmentService.ts';
import { AuthRequest } from '../types/index.ts';

export const enrollmentController = {
  async enroll(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const courseId = Number(req.body.courseId);
      if (!courseId || isNaN(courseId)) {
        return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
      }

      const enrollment = await enrollmentService.enrollCourse(req.user.id, courseId);
      return res.status(201).json({
        success: true,
        message: 'Đăng ký khóa học thành công!',
        data: enrollment,
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Đăng ký khóa học thất bại.',
      });
    }
  },

  async getMyEnrollments(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const list = await enrollmentService.getMyEnrollments(req.user.id);
      return res.json({
        success: true,
        data: list,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Lỗi tải danh sách khóa học của bạn.',
      });
    }
  },

  async toggleLessonProgress(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const lessonId = Number(req.params.lessonId);
      const { isCompleted } = req.body;

      const result = await enrollmentService.toggleLessonProgress(
        req.user.id,
        lessonId,
        Boolean(isCompleted)
      );

      return res.json({
        success: true,
        message: isCompleted ? 'Đã hoàn thành bài học!' : 'Đã bỏ đánh dấu hoàn thành',
        data: result,
      });
    } catch (error: any) {
      const msg: string = error.message || '';
      if (msg.startsWith('COURSE_EXPIRED:')) {
        return res.status(403).json({
          success: false,
          code: 'COURSE_EXPIRED',
          message: msg.replace('COURSE_EXPIRED: ', ''),
        });
      }
      if (msg.startsWith('FORBIDDEN:')) {
        return res.status(403).json({
          success: false,
          message: msg.replace('FORBIDDEN: ', ''),
        });
      }
      return res.status(400).json({
        success: false,
        message: msg || 'Cập nhật tiến độ thất bại.',
      });
    }
  },

  async getMyProgress(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const progress = await enrollmentService.getUserLessonProgress(req.user.id);
      return res.json({
        success: true,
        data: progress,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Lỗi tải tiến độ học tập.',
      });
    }
  },
};
