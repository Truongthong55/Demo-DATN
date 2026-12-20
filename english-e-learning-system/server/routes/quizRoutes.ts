import { Router } from 'express';
import { quizController } from '../controllers/quizController.ts';
import { requireRole, verifyToken } from '../middlewares/auth.ts';

const router = Router();

// Management listing for Teacher (own courses) and Admin (all courses)
router.get('/manage', verifyToken, requireRole('TEACHER', 'ADMIN'), quizController.getManagedQuizzes);

// Course quizzes listing (Student sees PUBLISHED if enrolled & active; Teacher/Admin see all)
router.get('/courses/:courseId', verifyToken, quizController.getCourseQuizzes);

// Question CRUD (must precede '/:id' where needed, paths are distinct)
router.post('/:quizId/questions', verifyToken, requireRole('TEACHER', 'ADMIN'), quizController.addQuestion);
router.put('/questions/:questionId', verifyToken, requireRole('TEACHER', 'ADMIN'), quizController.updateQuestion);
router.delete('/questions/:questionId', verifyToken, requireRole('TEACHER', 'ADMIN'), quizController.deleteQuestion);

// UC-4.3: Quiz attempt history, result detail, and on-demand AI explanation
router.get('/attempts/my', verifyToken, requireRole('STUDENT'), quizController.getMyAttempts);
router.get('/attempts/manage', verifyToken, requireRole('TEACHER', 'ADMIN'), quizController.getManagedAttempts);
router.get('/attempts/:attemptId', verifyToken, quizController.getAttemptDetail);
router.post(
  '/attempts/:attemptId/questions/:questionId/ai-explain',
  verifyToken,
  requireRole('STUDENT'),
  quizController.explainWrongAnswer
);

// UC-4.2: Student quiz submission & deterministic auto-grading
router.post('/:quizId/attempts', verifyToken, requireRole('STUDENT'), quizController.submitAttempt);

// Quiz detail & CRUD
router.get('/:id', verifyToken, quizController.getQuizById);
router.post('/courses/:courseId', verifyToken, requireRole('TEACHER', 'ADMIN'), quizController.createQuiz);
router.put('/:id', verifyToken, requireRole('TEACHER', 'ADMIN'), quizController.updateQuiz);
router.delete('/:id', verifyToken, requireRole('TEACHER', 'ADMIN'), quizController.deleteQuiz);

export default router;
