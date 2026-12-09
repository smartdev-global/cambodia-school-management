import { Router } from 'express';
import { uploadMiddleware } from '../../middlewares/upload.js';
import { uploadMedia } from '../../controllers/adminCmsController.js';
import {
  login,
  refresh,
  me,
  updateProfile,
  changePassword,
  loginSchema,
  refreshSchema,
  updateProfileSchema,
  changePasswordSchema,
} from '../../controllers/authController.js';
import { authenticate } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { authLimiter } from '../../middlewares/rateLimit.js';

const router = Router();

router.post('/login', authLimiter, validateBody(loginSchema), login);
router.post('/refresh', validateBody(refreshSchema), refresh);
router.get('/me', authenticate, me);
router.put('/profile', authenticate, validateBody(updateProfileSchema), updateProfile);
router.post('/avatar', authenticate, uploadMiddleware.single('file'), uploadMedia);
router.put('/password', authenticate, validateBody(changePasswordSchema), changePassword);

export default router;
