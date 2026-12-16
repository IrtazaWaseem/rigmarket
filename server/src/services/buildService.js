import Listing from '../models/Listing.js';
import SavedBuild from '../models/SavedBuild.js';
import {
  evaluateBuildCompatibility,
  MIN_BUILD_LISTINGS,
  MAX_BUILD_LISTINGS
} from './compatibilityEngine.js';
import { AppError } from '../utils/AppError.js';

const OBJECT_ID_HEX_REGEX = /^[a-fA-F0-9]{24}$/;

const validateAndNormalizeListingIds = (listingIds) => {
  if (!Array.isArray(listingIds)) {
    throw new AppError('Invalid build input', 400, [
      'listingIds must be an array of listing IDs'
    ]);
  }

  if (
    listingIds.length < MIN_BUILD_LISTINGS ||
    listingIds.length > MAX_BUILD_LISTINGS
  ) {
    throw new AppError('Invalid build input', 400, [
      `A build must include between ${MIN_BUILD_LISTINGS} and ${MAX_BUILD_LISTINGS} listings`
    ]);
  }

  const normalizedIds = [];
  const invalidIds = [];

  for (const rawId of listingIds) {
    if (typeof rawId !== 'string' || !OBJECT_ID_HEX_REGEX.test(rawId.trim())) {
      invalidIds.push(String(rawId));
    } else {
      normalizedIds.push(rawId.trim());
    }
  }

  if (invalidIds.length > 0) {
    throw new AppError('Invalid listing ID format', 400, [
      `Invalid MongoDB ObjectId(s): ${invalidIds.join(', ')}`
    ]);
  }

  const seen = new Set();
  const duplicateIds = new Set();
  for (const id of normalizedIds) {
    if (seen.has(id)) {
      duplicateIds.add(id);
    } else {
      seen.add(id);
    }
  }

  if (duplicateIds.size > 0) {
    throw new AppError('Duplicate listing IDs are not allowed', 400, [
      `Duplicate listing ID(s): ${Array.from(duplicateIds).join(', ')}`
    ]);
  }

  return normalizedIds;
};

export const validateBuildListings = async (listingIds) => {
  const normalizedIds = validateAndNormalizeListingIds(listingIds);

  const fetchedListings = await Listing.find({
    _id: { $in: normalizedIds }
  }).populate('sellerId', 'fullName city');

  const listingMap = new Map(
    fetchedListings.map((doc) => [doc._id.toString(), doc])
  );

  const missingIds = normalizedIds.filter((id) => !listingMap.has(id));
  if (missingIds.length > 0) {
    throw new AppError('One or more selected listings were not found', 404, [
      `Missing listing ID(s): ${missingIds.join(', ')}`
    ]);
  }

  // Preserve requested ordering
  const orderedParts = normalizedIds.map((id) => listingMap.get(id));

  // Treat sold, removed, and reserved listings as unavailable (409 Conflict)
  const unavailableParts = orderedParts.filter(
    (part) => part.status !== 'available'
  );
  if (unavailableParts.length > 0) {
    throw new AppError(
      'One or more selected listings are no longer available',
      409,
      unavailableParts.map(
        (part) =>
          `Listing '${part.title}' (${part._id.toString()}) is currently ${part.status}`
      )
    );
  }

  // Delegate duplicate-category validation and all 4 hardware rules to pure engine
  const compatibilityReport = evaluateBuildCompatibility(orderedParts);
  const totalPrice = orderedParts.reduce((sum, part) => sum + part.price, 0);

  return {
    parts: orderedParts,
    totalPrice,
    compatibilityReport
  };
};

export const createSavedBuild = async ({ userId, buildName, listingIds }) => {
  if (typeof buildName !== 'string' || buildName.trim().length === 0) {
    throw new AppError('Build name is required', 400, [
      'buildName must be a non-empty string'
    ]);
  }

  const trimmedBuildName = buildName.trim();
  if (trimmedBuildName.length > 80) {
    throw new AppError('Build name is too long', 400, [
      'buildName cannot exceed 80 characters'
    ]);
  }

  const { parts, totalPrice, compatibilityReport } =
    await validateBuildListings(listingIds);

  const savedBuild = await SavedBuild.create({
    userId,
    buildName: trimmedBuildName,
    listingIds: parts.map((part) => part._id),
    totalPrice,
    compatibilityReport
  });

  return savedBuild;
};

export const getUserBuilds = async (userId) => {
  const builds = await SavedBuild.find({ userId })
    .populate('listingIds', 'title category brand condition price status specs')
    .sort({ createdAt: -1 });

  return builds;
};

export const getSavedBuildById = async (buildId, userId) => {
  const savedBuild = await SavedBuild.findById(buildId).populate({
    path: 'listingIds',
    populate: {
      path: 'sellerId',
      select: 'fullName city'
    }
  });

  if (!savedBuild) {
    throw new AppError('Saved build not found', 404);
  }

  if (!savedBuild.userId.equals(userId)) {
    throw new AppError(
      'Forbidden: you do not have permission to access this saved build',
      403
    );
  }

  // Return stored compatibilityReport and totalPrice snapshot as-is
  return savedBuild;
};

export const deleteSavedBuild = async (buildId, userId) => {
  const savedBuild = await SavedBuild.findById(buildId);

  if (!savedBuild) {
    throw new AppError('Saved build not found', 404);
  }

  if (!savedBuild.userId.equals(userId)) {
    throw new AppError(
      'Forbidden: you do not have permission to delete this saved build',
      403
    );
  }

  await savedBuild.deleteOne();
  return { message: 'Saved build removed' };
};
