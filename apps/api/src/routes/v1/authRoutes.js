import { Router } from 'express';
import { uploadMiddleware } from '../../middlewares/upload.js';
import { uploadMedia } from '../../controllers/adminCmsController.js';
import {
  login,
  refresh,
  logout,
  me,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  loginSchema,
  refreshSchema,
  updateProfileSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../../controllers/authController.js';
import { authenticate } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { authLimiter } from '../../middlewares/rateLimit.js';

const router = Router();

router.post('/login', authLimiter, validateBody(loginSchema), login);
router.post('/refresh', authLimiter, validateBody(refreshSchema), refresh);
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), resetPassword);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, me);
router.put('/profile', authenticate, validateBody(updateProfileSchema), updateProfile);
function requireImageUpload(req, res, next) {
  if (!req.file) return next();
  if (!String(req.file.mimetype || '').startsWith('image/')) {
    return res.status(400).json({ success: false, message: 'Avatar must be an image file' });
  }
  return next();
}

router.post('/avatar', authenticate, uploadMiddleware.single('file'), requireImageUpload, uploadMedia);
router.put('/password', authLimiter, authenticate, validateBody(changePasswordSchema), changePassword);

export default router;
