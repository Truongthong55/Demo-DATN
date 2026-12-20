import { Request, Response } from 'express';
import { authService } from '../services/authService.ts';
import { AuthRequest } from '../types/index.ts';

export const authController = {
  async register(req: Request, res: Response) {
    try {
      const { email, password, fullName, role } = req.body;
      if (!email || !password || !fullName) {
        return res.status(400).json({
          success: false,
          message: 'Vui lòng điền đầy đủ họ tên, email và mật khẩu.',
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Mật khẩu phải có ít nhất 6 ký tự.',
        });
      }

      const result = await authService.register({ email, password, fullName, role });
      return res.status(201).json({
        success: true,
        message: 'Đăng ký tài khoản thành công!',
        data: result,
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Đăng ký thất bại.',
      });
    }
  },

  async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Vui lòng cung cấp email và mật khẩu.',
        });
      }

      const result = await authService.login({ email, password });
      return res.json({
        success: true,
        message: 'Đăng nhập thành công!',
        data: result,
      });
    } catch (error: any) {
      return res.status(401).json({
        success: false,
        message: error.message || 'Đăng nhập thất bại.',
      });
    }
  },

  async me(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Chưa xác thực.' });
      }
      const user = await authService.getMe(req.user.id);
      return res.json({
        success: true,
        data: user,
      });
    } catch (error: any) {
      return res.status(404).json({
        success: false,
        message: error.message || 'Không tìm thấy người dùng.',
      });
    }
  },
};
