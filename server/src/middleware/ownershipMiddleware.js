import Listing from '../models/Listing.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const checkListingOwnershipOrAdmin = asyncHandler(
  async (req, res, next) => {
    if (!req.user || !req.user.id) {
      throw new AppError('Authentication required', 401);
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      throw new AppError('Listing not found', 404);
    }

    const isOwner = listing.sellerId.equals(req.user.id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      throw new AppError(
        'Forbidden: you do not have permission to access or modify this listing',
        403
      );
    }

    req.listing = listing;
    next();
  }
);
