import mongoose from 'mongoose';
import Listing, { LISTING_CATEGORIES } from '../models/Listing.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const CATEGORY_LOOKUP = new Map(LISTING_CATEGORIES.map((item) => [item.toLowerCase(), item]));
const normalizeCategory = (value) => CATEGORY_LOOKUP.get(String(value).trim().toLowerCase());
const allowedFields = ['title', 'category', 'brand', 'condition', 'price', 'description', 'specs', 'status'];

export const validateListingSpecs = (listing) => {
  const category = normalizeCategory(listing.category);
  if (!category) throw new AppError('Unsupported hardware category', 400);
  const specs = listing.specs || {};
  const memory = String(specs.memoryType || '').toUpperCase();
  if (category === 'CPU') {
    if (!String(specs.socket || '').trim()) throw new AppError('CPU requires specs.socket', 400);
    if (!(Number(specs.tdpWatts) > 0)) throw new AppError('CPU requires specs.tdpWatts greater than 0', 400);
  } else if (category === 'Motherboard') {
    if (!String(specs.socket || '').trim()) throw new AppError('Motherboard requires specs.socket', 400);
    if (!['DDR4', 'DDR5'].includes(memory)) throw new AppError('Motherboard memoryType must be DDR4 or DDR5', 400);
  } else if (category === 'RAM') {
    if (!['DDR4', 'DDR5'].includes(memory)) throw new AppError('RAM memoryType must be DDR4 or DDR5', 400);
  } else if (category === 'GPU') {
    if (!(Number(specs.tdpWatts) > 0)) throw new AppError('GPU requires specs.tdpWatts greater than 0', 400);
  } else if (category === 'PSU') {
    if (!(Number(specs.wattage) >= 300)) throw new AppError('PSU requires specs.wattage of at least 300W', 400);
  }
  return true;
};

const toNumber = (value, name) => {
  if (value === undefined || value === '') return undefined;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new AppError(`${name} must be a non-negative number`, 400);
  return number;
};

export const searchListings = async (query = {}) => {
  const page = Math.max(1, Math.floor(Number(query.page) || 1));
  const limit = Math.min(100, Math.max(1, Math.floor(Number(query.limit) || 12)));
  const filter = { status: 'available' };
  if (query.category) {
    const category = normalizeCategory(query.category);
    if (!category) throw new AppError('Unsupported category value', 400);
    filter.category = category;
  }
  if (query.condition) filter.condition = query.condition;
  const minPrice = toNumber(query.minPrice, 'minPrice');
  const maxPrice = toNumber(query.maxPrice, 'maxPrice');
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new AppError('minPrice cannot be greater than maxPrice', 400);
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }
  if (query.socket) filter['specs.socket'] = String(query.socket).trim().toUpperCase();
  if (query.memoryType) filter['specs.memoryType'] = String(query.memoryType).trim().toUpperCase();
  if (query.keyword) {
    const escaped = String(query.keyword).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (escaped) {
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ title: regex }, { brand: regex }, { description: regex }];
    }
  }
  if (query.city) {
    const sellers = await User.find({ city: new RegExp(`^${String(query.city).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).select('_id');
    filter.sellerId = { $in: sellers.map((seller) => seller._id) };
  }

  const [count, listings] = await Promise.all([
    Listing.countDocuments(filter),
    Listing.find(filter)
      .populate('sellerId', 'fullName city')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
  ]);
  return { count, page, limit, totalPages: Math.ceil(count / limit), listings };
};

export const getListingById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new AppError('Invalid listing id', 400);
  const listing = await Listing.findById(id).populate('sellerId', 'fullName city');
  if (!listing || listing.status === 'removed') throw new AppError('Listing not found', 404);
  return listing;
};

const pickListingFields = (input) => Object.fromEntries(
  Object.entries(input || {}).filter(([key, value]) => allowedFields.includes(key) && value !== undefined)
);

export const createListing = async (sellerId, input) => {
  const data = pickListingFields(input);
  if (data.category) data.category = normalizeCategory(data.category);
  if (data.specs) data.specs = { ...data.specs };
  validateListingSpecs(data);
  const listing = await Listing.create({ ...data, sellerId });
  return Listing.findById(listing._id).populate('sellerId', 'fullName city');
};

export const updateListing = async (existing, input) => {
  const changes = pickListingFields(input);
  if (changes.category) changes.category = normalizeCategory(changes.category);
  const merged = existing.toObject();
  for (const [key, value] of Object.entries(changes)) {
    if (key === 'specs') merged.specs = { ...(merged.specs || {}), ...(value || {}) };
    else merged[key] = value;
  }
  validateListingSpecs(merged);
  Object.assign(existing, { ...changes, ...(changes.specs ? { specs: merged.specs } : {}) });
  await existing.save();
  return existing.populate('sellerId', 'fullName city');
};

export const softDeleteListing = async (listing) => {
  listing.status = 'removed';
  await listing.save();
  return { message: 'Listing removed successfully' };
};
