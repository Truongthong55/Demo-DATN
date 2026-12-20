import { Router } from 'express';
import { dashboardController } from '../controllers/dashboardController.ts';
import { requireRole, verifyToken } from '../middlewares/auth.ts';

const router = Router();

router.use(verifyToken);

router.get('/admin', requireRole('ADMIN'), dashboardController.getAdminStats);
router.get('/teacher', requireRole('TEACHER', 'ADMIN'), dashboardController.getTeacherStats);
router.get('/student', requireRole('STUDENT', 'ADMIN', 'TEACHER'), dashboardController.getStudentStats);

export default router;
