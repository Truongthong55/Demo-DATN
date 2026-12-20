import { Router } from 'express';
import { authController } from '../controllers/authController.ts';
import { verifyToken } from '../middlewares/auth.ts';

const router = Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', verifyToken, authController.me);

export default router;
