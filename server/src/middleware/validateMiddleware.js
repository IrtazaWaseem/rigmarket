import { LISTING_CATEGORIES } from '../models/Listing.js';
import { AppError } from '../utils/AppError.js';

const CATEGORY_LOOKUP = new Map(
  LISTING_CATEGORIES.map((category) => [category.toLowerCase(), category])
);

const SYSTEM_MEMORY_TYPES = ['DDR4', 'DDR5'];

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isFiniteNumber = (value) =>
  typeof value === 'number' && Number.isFinite(value);

export const normalizeCategory = (rawCategory) => {
  if (typeof rawCategory !== 'string') {
    return null;
  }
  return CATEGORY_LOOKUP.get(rawCategory.trim().toLowerCase()) || null;
};

export const validateSpecsForCategory = (rawCategory, specs = {}) => {
  const category = normalizeCategory(rawCategory);
  if (!category) {
    throw new AppError('Unsupported hardware category', 400, [
      `category must be one of: ${LISTING_CATEGORIES.join(', ')}`
    ]);
  }

  if (!isPlainObject(specs)) {
    throw new AppError('Invalid specs format', 400, ['specs must be an object']);
  }

  const errors = [];
  const socket = typeof specs.socket === 'string' ? specs.socket.trim() : '';
  const memoryType =
    typeof specs.memoryType === 'string'
      ? specs.memoryType.trim().toUpperCase()
      : '';
  const tdpWatts = specs.tdpWatts;
  const wattage = specs.wattage;

  if (category === 'CPU') {
    if (!socket) {
      errors.push('CPU requires specs.socket');
    }
    if (!isFiniteNumber(tdpWatts) || tdpWatts <= 0) {
      errors.push('CPU requires specs.tdpWatts greater than 0');
    }
  } else if (category === 'Motherboard') {
    if (!socket) {
      errors.push('Motherboard requires specs.socket');
    }
    if (!SYSTEM_MEMORY_TYPES.includes(memoryType)) {
      errors.push('Motherboard requires specs.memoryType to be DDR4 or DDR5');
    }
  } else if (category === 'RAM') {
    if (!SYSTEM_MEMORY_TYPES.includes(memoryType)) {
      errors.push('RAM requires specs.memoryType to be DDR4 or DDR5');
    }
  } else if (category === 'GPU') {
    if (!isFiniteNumber(tdpWatts) || tdpWatts <= 0) {
      errors.push('GPU requires specs.tdpWatts greater than 0');
    }
  } else if (category === 'PSU') {
    if (!isFiniteNumber(wattage) || wattage < 300) {
      errors.push('PSU requires specs.wattage of at least 300');
    }
  }
  // Storage has no mandatory category-specific technical rules

  if (errors.length > 0) {
    throw new AppError('Invalid hardware specifications', 400, errors);
  }

  return category;
};

export const validateSpecsByCategory = (req, res, next) => {
  try {
    const body = isPlainObject(req.body) ? req.body : {};

    if (body.specs !== undefined && !isPlainObject(body.specs)) {
      throw new AppError('Invalid specs format', 400, ['specs must be an object']);
    }

    const existing = req.listing;
    const rawCategory =
      body.category !== undefined ? body.category : existing?.category;

    const canonicalCategory = normalizeCategory(rawCategory);
    if (!canonicalCategory) {
      throw new AppError('Unsupported hardware category', 400, [
        `category must be one of: ${LISTING_CATEGORIES.join(', ')}`
      ]);
    }

    if (body.category !== undefined) {
      req.body.category = canonicalCategory;
    }

    if (
      body.specs !== undefined &&
      typeof body.specs.memoryType === 'string'
    ) {
      req.body.specs.memoryType = body.specs.memoryType.trim().toUpperCase();
    }

    const baseSpecs = existing?.specs?.toObject
      ? existing.specs.toObject()
      : existing?.specs || {};

    const incomingDefinedSpecs = {};
    if (body.specs) {
      for (const [key, value] of Object.entries(body.specs)) {
        if (value !== undefined) {
          incomingDefinedSpecs[key] = value;
        }
      }
    }

    const mergedSpecs = {
      ...baseSpecs,
      ...incomingDefinedSpecs
    };

    validateSpecsForCategory(canonicalCategory, mergedSpecs);
    next();
  } catch (err) {
    next(err);
  }
};
