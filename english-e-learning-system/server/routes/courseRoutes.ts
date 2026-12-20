import { Router } from 'express';
import { courseController } from '../controllers/courseController.ts';
import { optionalVerifyToken, requireRole, verifyToken } from '../middlewares/auth.ts';

const router = Router();

// Public routes
router.get('/', courseController.getAllCourses);
router.get('/categories', courseController.getCategories);
router.get('/:id', optionalVerifyToken, courseController.getCourseById);

// Protected routes (Teacher and Admin)
router.post('/', verifyToken, requireRole('TEACHER', 'ADMIN'), courseController.createCourse);
router.put('/:id', verifyToken, requireRole('TEACHER', 'ADMIN'), courseController.updateCourse);
router.delete('/:id', verifyToken, requireRole('TEACHER', 'ADMIN'), courseController.deleteCourse);

export default router;
