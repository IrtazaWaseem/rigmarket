import {
  createSavedBuild,
  deleteSavedBuild,
  getSavedBuildById,
  getUserBuilds,
  validateBuildListings
} from '../services/buildService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const validateBuild = asyncHandler(async (req, res) => {
  const { listingIds } = req.body || {};
  const result = await validateBuildListings(listingIds);

  res.status(200).json(result);
});

export const createBuild = asyncHandler(async (req, res) => {
  const { buildName, listingIds } = req.body || {};
  const savedBuild = await createSavedBuild({
    userId: req.user.id,
    buildName,
    listingIds
  });

  res.status(201).json({ savedBuild });
});

export const getMyBuilds = asyncHandler(async (req, res) => {
  const builds = await getUserBuilds(req.user.id);

  res.status(200).json({ builds });
});

export const getBuildById = asyncHandler(async (req, res) => {
  const savedBuild = await getSavedBuildById(req.params.id, req.user.id);

  res.status(200).json({ savedBuild });
});

export const deleteBuild = asyncHandler(async (req, res) => {
  const result = await deleteSavedBuild(req.params.id, req.user.id);

  res.status(200).json(result);
});
