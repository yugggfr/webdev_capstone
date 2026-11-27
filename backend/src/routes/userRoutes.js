import { Router } from 'express';
import {
  getUsers,
  createUser,
  updateUser,
  updateUserStatus
} from '../controllers/userController.js';
import auth from '../middleware/auth.js';
import roles from '../middleware/roles.js';

const router = Router();

router.use(auth, roles('admin'));

router.get('/', getUsers);
router.post('/', createUser);
router.put('/:id', updateUser);
router.patch('/:id/status', updateUserStatus);

export default router;
