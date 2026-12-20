import { Router } from 'express';
import { verifyJWT } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { checkListingOwnershipOrAdmin } from '../middleware/ownershipMiddleware.js';
import { validateSpecsByCategory } from '../middleware/validateMiddleware.js';
import {
  getListings,
  getListing,
  postListing,
  putListing,
  deleteListing
} from '../controllers/listingController.js';

const router = Router();

router.get('/', getListings);
router.get('/:id', getListing);
router.post(
  '/',
  verifyJWT,
  authorizeRoles('seller', 'admin'),
  validateSpecsByCategory,
  postListing
);
router.put(
  '/:id',
  verifyJWT,
  checkListingOwnershipOrAdmin,
  validateSpecsByCategory,
  putListing
);
router.delete('/:id', verifyJWT, checkListingOwnershipOrAdmin, deleteListing);

export default router;
