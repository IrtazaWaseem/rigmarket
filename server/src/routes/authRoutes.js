import { Router } from 'express';
import { createAuthRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { verifyJWT } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import {
  register,
  login,
  me,
  getUsers,
  patchUserStatus
} from '../controllers/authController.js';

const router = Router();

const registerRateLimiter = createAuthRateLimiter();
const loginRateLimiter = createAuthRateLimiter();

router.post('/register', registerRateLimiter, register);
router.post('/login', loginRateLimiter, login);
router.get('/me', verifyJWT, me);

// Admin moderation endpoints
// Note: GET /api/auth/users is an additional admin-only endpoint beyond the original assignment
router.get('/users', verifyJWT, authorizeRoles('admin'), getUsers);
router.patch('/users/:id/status', verifyJWT, authorizeRoles('admin'), patchUserStatus);

export default router;
