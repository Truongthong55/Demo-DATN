import { Router } from 'express';
import { transactionController } from '../controllers/transactionController.ts';
import { requireRole, verifyToken } from '../middlewares/auth.ts';

const router = Router();

// Toàn bộ route giao dịch và thanh toán đều bắt buộc đăng nhập
router.use(verifyToken);

// 2.1 Checkout & 2.4 Thanh toán mô phỏng và tự động ghi danh (Student)
router.get('/checkout/:courseId', requireRole('STUDENT'), transactionController.getCheckout);
router.post('/simulate-payment', requireRole('STUDENT'), transactionController.simulatePayment);
// 3.3 Gia hạn khóa học (Student)
router.post('/renew', requireRole('STUDENT'), transactionController.renewCourse);

// 2.5 Lịch sử giao dịch của Student (lấy userId từ token JWT)
router.get('/my-transactions', requireRole('STUDENT'), transactionController.getMyTransactions);

// 2.6 Quản lý giao dịch dành riêng cho Admin (Bảo mật kiểm tra role ADMIN)
router.get('/admin/all', requireRole('ADMIN'), transactionController.getAllTransactions);

export default router;

