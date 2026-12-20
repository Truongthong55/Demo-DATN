import { Router } from 'express';
import { enrollmentController } from '../controllers/enrollmentController.ts';
import { verifyToken } from '../middlewares/auth.ts';

const router = Router();

router.use(verifyToken);

router.post('/', enrollmentController.enroll);
router.get('/my-courses', enrollmentController.getMyEnrollments);
router.get('/my-progress', enrollmentController.getMyProgress);
router.post('/lessons/:lessonId/toggle', enrollmentController.toggleLessonProgress);

export default router;
