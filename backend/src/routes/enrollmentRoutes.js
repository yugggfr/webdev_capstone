import { Router } from 'express';
import {
  enrollInCourse,
  getMyEnrollments,
  completeLesson,
  uncompleteLesson,
  getCourseProgress
} from '../controllers/enrollmentController.js';
import auth from '../middleware/auth.js';
import roles from '../middleware/roles.js';

const router = Router();

router.use(auth, roles('student'));

router.post('/', enrollInCourse);
router.get('/mine', getMyEnrollments);
router.post('/:courseId/lessons/:lessonId/complete', completeLesson);
router.delete('/:courseId/lessons/:lessonId/complete', uncompleteLesson);
router.get('/:courseId/progress', getCourseProgress);

export default router;
