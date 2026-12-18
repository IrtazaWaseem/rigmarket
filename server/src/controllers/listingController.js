import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createListing,
  getListingById,
  searchListings,
  softDeleteListing,
  updateListing
} from '../services/listingService.js';

export const getListings = asyncHandler(async (req, res) => {
  res.status(200).json(await searchListings(req.query));
});

export const getListing = asyncHandler(async (req, res) => {
  const listing = await getListingById(req.params.id);
  res.status(200).json({ listing });
});

export const postListing = asyncHandler(async (req, res) => {
  const listing = await createListing(req.user.id, req.body);
  res.status(201).json({ listing });
});

export const putListing = asyncHandler(async (req, res) => {
  const listing = await updateListing(req.listing, req.body);
  res.status(200).json({ listing });
});

export const deleteListing = asyncHandler(async (req, res) => {
  res.status(200).json(await softDeleteListing(req.listing));
});
