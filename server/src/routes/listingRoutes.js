import { Router } from 'express';
import { deleteListing, getListing, getListings, postListing, putListing } from '../controllers/listingController.js';
import { verifyJWT } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { checkListingOwnershipOrAdmin } from '../middleware/ownershipMiddleware.js';

const router = Router();
router.get('/', getListings);
router.get('/:id', getListing);
router.post('/', verifyJWT, authorizeRoles('seller', 'admin'), postListing);
router.put('/:id', verifyJWT, checkListingOwnershipOrAdmin, putListing);
router.delete('/:id', verifyJWT, checkListingOwnershipOrAdmin, deleteListing);

export default router;
