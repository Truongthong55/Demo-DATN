import { Request, Response } from 'express';
import { lessonService } from '../services/lessonService.ts';
import { AuthRequest } from '../types/index.ts';

export const lessonController = {
  async getCourseLessons(req: AuthRequest, res: Response) {
    try {
      const courseId = Number(req.params.courseId);
      if (isNaN(courseId)) {
        return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
      }
      const lessons = await lessonService.getLessonsByCourseId(courseId, req.user);
      return res.json({
        success: true,
        data: lessons,
      });
    } catch (error: any) {
      const msg: string = error.message || '';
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
      return res.status(500).json({
        success: false,
        message: msg || 'Lỗi tải danh sách bài học.',
      });
    }
  },

  async getLessonById(req: AuthRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'ID bài học không hợp lệ.' });
      }
      const lesson = await lessonService.getLessonById(id, req.user);
      return res.json({
        success: true,
        data: lesson,
      });
    } catch (error: any) {
      const msg: string = error.message || '';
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
      return res.status(404).json({
        success: false,
        message: msg || 'Không tìm thấy bài học.',
      });
    }
  },

  async createLesson(req: AuthRequest, res: Response) {
    try {
      const courseId = Number(req.params.courseId);
      if (isNaN(courseId)) {
        return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
      }
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const lesson = await lessonService.createLesson(courseId, req.body, req.user);
      return res.status(201).json({
        success: true,
        message: 'Thêm bài học mới thành công!',
        data: lesson,
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Thêm bài học thất bại.',
      });
    }
  },

  async updateLesson(req: AuthRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'ID bài học không hợp lệ.' });
      }
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const lesson = await lessonService.updateLesson(id, req.body, req.user);
      return res.json({
        success: true,
        message: 'Cập nhật bài học thành công!',
        data: lesson,
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Cập nhật bài học thất bại.',
      });
    }
  },

  async deleteLesson(req: AuthRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'ID bài học không hợp lệ.' });
      }
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      await lessonService.deleteLesson(id, req.user);
      return res.json({
        success: true,
        message: 'Đã xóa bài học thành công!',
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Xóa bài học thất bại.',
      });
    }
  },
};
