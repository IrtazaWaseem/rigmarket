import { asyncHandler } from '../utils/asyncHandler.js';
import {
  searchListings,
  getListingById,
  createListing,
  updateListing,
  softDeleteListing
} from '../services/listingService.js';

export const getListings = asyncHandler(async (req, res) => {
  const result = await searchListings(req.query);
  res.status(200).json(result);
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
  const result = await softDeleteListing(req.listing);
  res.status(200).json(result);
});
