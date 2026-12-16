import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const extractBearerToken = (authHeader) => {
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }

  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    return null;
  }

  return parts[1];
};

export const verifyJWT = asyncHandler(async (req, res, next) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new AppError('JWT configuration error', 500);
  }

  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    throw new AppError('Authentication required: missing or malformed Bearer token', 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Authentication token has expired', 401);
    }
    throw new AppError('Invalid authentication token', 401);
  }

  const userId = decoded?.id || decoded?.sub;
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    throw new AppError('Invalid authentication token payload', 401);
  }

  // Explicitly select only required auth fields; passwordHash is never fetched
  const user = await User.findById(userId).select('_id role isActive');
  if (!user) {
    throw new AppError('User account no longer exists', 401);
  }

  if (user.isActive !== true) {
    throw new AppError('User account is deactivated', 401);
  }

  req.user = {
    id: user._id.toString(),
    role: user.role
  };

  next();
});
