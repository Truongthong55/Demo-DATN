import { Response } from 'express';
import { dashboardService } from '../services/dashboardService.ts';
import { AuthRequest } from '../types/index.ts';

export const dashboardController = {
  async getAdminStats(req: AuthRequest, res: Response) {
    try {
      const data = await dashboardService.getAdminStats();
      return res.json({
        success: true,
        data,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Lỗi tải số liệu Admin.',
      });
    }
  },

  async getTeacherStats(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const data = await dashboardService.getTeacherStats(req.user.id);
      return res.json({
        success: true,
        data,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Lỗi tải số liệu Giảng viên.',
      });
    }
  },

  async getStudentStats(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập.' });
      }
      const data = await dashboardService.getStudentStats(req.user.id);
      return res.json({
        success: true,
        data,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Lỗi tải số liệu Học viên.',
      });
    }
  },
};
