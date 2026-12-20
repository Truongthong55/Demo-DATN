import { Request, Response } from 'express';
import { courseService } from '../services/courseService.ts';
import { AuthRequest } from '../types/index.ts';

export const courseController = {
  async getAllCourses(req: Request, res: Response) {
    try {
      const courses = await courseService.getAllCourses(req.query);
      return res.json({
        success: true,
        data: courses,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Lỗi tải danh sách khóa học.',
      });
    }
  },

  async getCourseById(req: AuthRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
      }
      const course = await courseService.getCourseById(id, req.user);
      return res.json({
        success: true,
        data: course,
      });
    } catch (error: any) {
      return res.status(404).json({
        success: false,
        message: error.message || 'Không tìm thấy khóa học.',
      });
    }
  },

  async createCourse(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const course = await courseService.createCourse(req.body, req.user.id);
      return res.status(201).json({
        success: true,
        message: 'Tạo khóa học thành công!',
        data: course,
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Tạo khóa học thất bại.',
      });
    }
  },

  async updateCourse(req: AuthRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const course = await courseService.updateCourse(id, req.body, req.user);
      return res.json({
        success: true,
        message: 'Cập nhật khóa học thành công!',
        data: course,
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Cập nhật khóa học thất bại.',
      });
    }
  },

  async deleteCourse(req: AuthRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      await courseService.deleteCourse(id, req.user);
      return res.json({
        success: true,
        message: 'Đã xóa khóa học thành công!',
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Xóa khóa học thất bại.',
      });
    }
  },

  async getCategories(req: Request, res: Response) {
    try {
      const categories = await courseService.getCategories();
      return res.json({
        success: true,
        data: categories,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Lỗi tải danh mục khóa học.',
      });
    }
  },
};
