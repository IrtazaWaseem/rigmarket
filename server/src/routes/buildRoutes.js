import { Router } from 'express';
import { verifyJWT } from '../middleware/authMiddleware.js';
import {
  validateBuild,
  createBuild,
  getMyBuilds,
  getBuildById,
  deleteBuild
} from '../controllers/buildController.js';

const router = Router();

// Specific routes MUST be registered before parameterized /:id routes
router.post('/validate', validateBuild);
router.post('/', verifyJWT, createBuild);
router.get('/my', verifyJWT, getMyBuilds);

// Parameterized routes
router.get('/:id', verifyJWT, getBuildById);
router.delete('/:id', verifyJWT, deleteBuild);

export default router;
