import { Router } from 'express';
import authRoutes from './authRoutes.ts';
import courseRoutes from './courseRoutes.ts';
import dashboardRoutes from './dashboardRoutes.ts';
import enrollmentRoutes from './enrollmentRoutes.ts';
import lessonRoutes from './lessonRoutes.ts';
import quizRoutes from './quizRoutes.ts';
import transactionRoutes from './transactionRoutes.ts';

const router = Router();

router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'English E-Learning System Backend',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/courses', courseRoutes);
router.use('/lessons', lessonRoutes);
router.use('/quizzes', quizRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/transactions', transactionRoutes);

export default router;
