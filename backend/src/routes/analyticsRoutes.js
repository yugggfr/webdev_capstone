import { Router } from 'express';
import {
  getEnrollmentsPerCourse,
  getQuizScores,
  getInstructorSummary,
  getCourseProgressDistribution
} from '../controllers/analyticsController.js';
import auth from '../middleware/auth.js';
import roles from '../middleware/roles.js';
import { requireCourseOwnership } from '../middleware/courseOwnership.js';

const router = Router();

router.use(auth, roles('instructor'));

router.get('/enrollments-per-course', getEnrollmentsPerCourse);
router.get('/quiz-scores', getQuizScores);
router.get('/summary', getInstructorSummary);
router.get(
  '/course/:id/progress',
  requireCourseOwnership('course'),
  getCourseProgressDistribution
);

export default router;
