import { Router } from 'express';
import {
  createLesson,
  getLessonById,
  updateLesson,
  deleteLesson
} from '../controllers/lessonController.js';
import auth from '../middleware/auth.js';
import roles from '../middleware/roles.js';
import { requireCourseOwnership } from '../middleware/courseOwnership.js';

const router = Router();

router.use(auth);

router.post(
  '/courses/:id/modules/:moduleId/lessons',
  roles('instructor'),
  requireCourseOwnership('course'),
  createLesson
);
router.get('/lessons/:id', getLessonById);
router.put(
  '/lessons/:id',
  roles('instructor'),
  requireCourseOwnership('lesson'),
  updateLesson
);
router.delete(
  '/lessons/:id',
  roles('instructor'),
  requireCourseOwnership('lesson'),
  deleteLesson
);

export default router;
