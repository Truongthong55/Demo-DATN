import { Router } from 'express';
import { lessonController } from '../controllers/lessonController.ts';
import { requireRole, verifyToken } from '../middlewares/auth.ts';

const router = Router();

// Authenticated routes (Enforces expiration check for Students, full access for Teacher/Admin)
router.get('/courses/:courseId', verifyToken, lessonController.getCourseLessons);
router.get('/:id', verifyToken, lessonController.getLessonById);

// Protected routes (Teacher and Admin)
router.post('/courses/:courseId', verifyToken, requireRole('TEACHER', 'ADMIN'), lessonController.createLesson);
router.put('/:id', verifyToken, requireRole('TEACHER', 'ADMIN'), lessonController.updateLesson);
router.delete('/:id', verifyToken, requireRole('TEACHER', 'ADMIN'), lessonController.deleteLesson);

export default router;
