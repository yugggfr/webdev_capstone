import { Router } from 'express';
import {
  getCourses,
  getMyCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  submitCourse
} from '../controllers/courseController.js';
import auth from '../middleware/auth.js';
import roles from '../middleware/roles.js';
import { requireCourseOwnership } from '../middleware/courseOwnership.js';

const router = Router();

router.use(auth);

router.get('/', getCourses);
router.get('/mine', roles('instructor'), getMyCourses);
router.get('/:id', getCourseById);
router.post('/', roles('instructor'), createCourse);
router.put('/:id', roles('instructor'), requireCourseOwnership('course'), updateCourse);
router.delete(
  '/:id',
  roles('instructor', 'admin'),
  requireCourseOwnership('course', { allowAdminDelete: true }),
  deleteCourse
);
router.patch(
  '/:id/submit',
  roles('instructor'),
  requireCourseOwnership('course'),
  submitCourse
);

export default router;
