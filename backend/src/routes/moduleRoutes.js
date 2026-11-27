import { Router } from 'express';
import {
  addModule,
  updateModule,
  deleteModule
} from '../controllers/moduleController.js';
import auth from '../middleware/auth.js';
import roles from '../middleware/roles.js';
import { requireCourseOwnership } from '../middleware/courseOwnership.js';

const router = Router();

router.use(auth, roles('instructor'));

router.post('/:id/modules', requireCourseOwnership('course'), addModule);
router.put(
  '/:id/modules/:moduleId',
  requireCourseOwnership('course'),
  updateModule
);
router.delete(
  '/:id/modules/:moduleId',
  requireCourseOwnership('course'),
  deleteModule
);

export default router;
