import { Router } from 'express';
import {
  getAdminCourses,
  approveCourse,
  blockCourse,
  getPlatformSummary
} from '../controllers/adminController.js';
import auth from '../middleware/auth.js';
import roles from '../middleware/roles.js';

const router = Router();

router.use(auth, roles('admin'));

router.get('/courses', getAdminCourses);
router.patch('/courses/:id/approve', approveCourse);
router.patch('/courses/:id/block', blockCourse);
router.get('/summary', getPlatformSummary);

export default router;
