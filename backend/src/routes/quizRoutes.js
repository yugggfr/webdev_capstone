import { Router } from 'express';
import {
  createQuiz,
  updateQuiz,
  deleteQuiz,
  getCourseQuizzes,
  getQuizById
} from '../controllers/quizController.js';
import auth from '../middleware/auth.js';
import roles from '../middleware/roles.js';
import { requireCourseOwnership } from '../middleware/courseOwnership.js';

const router = Router();

router.use(auth);

router.post(
  '/courses/:id/quizzes',
  roles('instructor'),
  requireCourseOwnership('course'),
  createQuiz
);
router.get('/courses/:id/quizzes', getCourseQuizzes);
router.get('/quizzes/:id', getQuizById);
router.put(
  '/quizzes/:id',
  roles('instructor'),
  requireCourseOwnership('quiz'),
  updateQuiz
);
router.delete(
  '/quizzes/:id',
  roles('instructor'),
  requireCourseOwnership('quiz'),
  deleteQuiz
);

export default router;
