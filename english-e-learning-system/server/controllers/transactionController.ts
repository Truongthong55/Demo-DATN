import { Response } from 'express';
import { transactionService } from '../services/transactionService.ts';
import { AuthRequest, PaymentMethod } from '../types/index.ts';

export const transactionController = {
  /**
   * GET /api/transactions/checkout/:courseId
   * Lấy thông tin Checkout xác thực từ phía backend
   */
  async getCheckout(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Vui lòng đăng nhập để tiếp tục thanh toán khóa học.',
        });
      }

      const courseId = Number(req.params.courseId);
      if (!courseId || isNaN(courseId)) {
        return res.status(400).json({
          success: false,
          message: 'Mã khóa học không hợp lệ.',
        });
      }

      const mode = req.query.mode === 'RENEWAL' ? 'RENEWAL' : 'PURCHASE';

      const checkoutData = await transactionService.getCheckoutDetails(
        req.user.id,
        req.user.role,
        courseId,
        mode
      );

      return res.json({
        success: true,
        data: checkoutData,
      });
    } catch (error: any) {
      const status = error.message?.includes('Chỉ tài khoản')
        ? 403
        : error.message?.includes('không tồn tại')
        ? 404
        : 400;

      return res.status(status).json({
        success: false,
        message: error.message || 'Lỗi khi chuẩn bị thông tin thanh toán.',
      });
    }
  },

  /**
   * POST /api/transactions/simulate-payment
   * 2.4: Xác nhận thanh toán mô phỏng và tự động ghi danh (Enrollment)
   * Backend tự xử lý thanh toán mô phỏng; không nhận kết quả SUCCESS/FAILED do client gửi lên.
   */
  async simulatePayment(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Yêu cầu đăng nhập để thực hiện thanh toán.',
        });
      }

      const courseId = Number(req.body.courseId);
      if (!courseId || isNaN(courseId)) {
        return res.status(400).json({
          success: false,
          message: 'ID khóa học không hợp lệ.',
        });
      }

      const paymentMethod = req.body.paymentMethod as PaymentMethod;

      // Bảo mật cao: Backend tự lấy req.user.id và req.user.role từ JWT.
      // Không chấp nhận userId, status SUCCESS/FAILED hay giá tiền do client gửi lên.
      const result = await transactionService.simulatePayment({
        userId: req.user.id,
        userRole: req.user.role,
        courseId,
        paymentMethod,
      });

      return res.status(201).json({
        success: true,
        message: result.message,
        data: {
          ...result.transaction,
          transaction: result.transaction,
          enrollment: result.enrollment,
        },
      });
    } catch (error: any) {
      // Phân loại lỗi database vs lỗi nghiệp vụ
      const isDbError =
        error.name === 'PrismaClientKnownRequestError' ||
        error.name === 'PrismaClientInitializationError' ||
        error.message?.includes('database') ||
        error.message?.includes('Prisma');

      const statusCode = error.message?.includes('Chỉ tài khoản')
        ? 403
        : error.message?.includes('không tồn tại')
        ? 404
        : isDbError
        ? 500
        : 400;

      return res.status(statusCode).json({
        success: false,
        message: error.message || 'Xử lý thanh toán thất bại.',
      });
    }
  },

  /**
   * POST /api/transactions/renew
   * 3.3: Gia hạn khóa học bằng thanh toán mô phỏng
   */
  async renewCourse(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Yêu cầu đăng nhập để gia hạn khóa học.',
        });
      }

      const courseId = Number(req.body.courseId);
      if (!courseId || isNaN(courseId)) {
        return res.status(400).json({
          success: false,
          message: 'ID khóa học không hợp lệ.',
        });
      }

      const paymentMethod = req.body.paymentMethod as PaymentMethod;
      const idempotencyKey =
        typeof req.body.idempotencyKey === 'string' && req.body.idempotencyKey.trim()
          ? req.body.idempotencyKey.trim()
          : undefined;

      const result = await transactionService.renewCourse({
        userId: req.user.id,
        userRole: req.user.role,
        courseId,
        paymentMethod,
        idempotencyKey,
      });

      return res.status(201).json({
        success: true,
        message: result.message,
        data: {
          ...result.transaction,
          transaction: result.transaction,
          enrollment: result.enrollment,
          renewalDays: result.renewalDays,
        },
      });
    } catch (error: any) {
      const isDbError =
        error.name === 'PrismaClientKnownRequestError' ||
        error.name === 'PrismaClientInitializationError' ||
        error.message?.includes('database') ||
        error.message?.includes('Prisma');

      const statusCode = error.message?.includes('Chỉ tài khoản')
        ? 403
        : error.message?.includes('không tồn tại')
        ? 404
        : error.message?.includes('đang được xử lý') || error.message?.includes('đã được xử lý')
        ? 409
        : isDbError
        ? 500
        : 400;

      return res.status(statusCode).json({
        success: false,
        message: error.message || 'Gia hạn khóa học thất bại.',
      });
    }
  },

  /**
   * GET /api/transactions/my-transactions
   * 2.5: Lấy lịch sử giao dịch của Student
   * Bảo mật: Lấy userId từ JWT, không tin userId từ frontend.
   */
  async getMyTransactions(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Yêu cầu đăng nhập để xem lịch sử giao dịch.',
        });
      }

      const transactions = await transactionService.getMyTransactions(req.user.id);
      return res.json({
        success: true,
        data: transactions,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi tải lịch sử giao dịch.',
      });
    }
  },

  /**
   * GET /api/transactions/admin/all
   * 2.6: Quản lý danh sách toàn bộ giao dịch cho Admin
   * Bảo mật: Bắt buộc kiểm tra role ADMIN.
   */
  async getAllTransactions(req: AuthRequest, res: Response) {
    try {
      if (!req.user || req.user.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Bạn không có quyền truy cập thông tin quản lý giao dịch hệ thống.',
        });
      }

      const { status, search } = req.query as { status?: any; search?: string };
      const transactions = await transactionService.getAllTransactions({ status, search });

      return res.json({
        success: true,
        data: transactions,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi tải danh sách giao dịch cho quản trị viên.',
      });
    }
  },
};

