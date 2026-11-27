import { Router } from 'express';
import {
  submitAttempt,
  getMyQuizAttempts,
  getMyAttempts,
  getQuizAttempts
} from '../controllers/attemptController.js';
import auth from '../middleware/auth.js';
import roles from '../middleware/roles.js';
import { requireCourseOwnership } from '../middleware/courseOwnership.js';

const router = Router();

router.use(auth);

router.get('/attempts/mine', roles('student'), getMyAttempts);
router.post('/quizzes/:id/attempts', roles('student'), submitAttempt);
router.get('/quizzes/:id/attempts/mine', roles('student'), getMyQuizAttempts);
router.get(
  '/quizzes/:id/attempts',
  roles('instructor', 'admin'),
  requireCourseOwnership('quiz'),
  getQuizAttempts
);

export default router;
