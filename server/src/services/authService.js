import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User, { USER_ROLES } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const BCRYPT_SALT_ROUNDS = 10;
const PUBLIC_REGISTER_ROLES = ['buyer', 'seller'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OBJECT_ID_HEX_REGEX = /^[a-fA-F0-9]{24}$/;
const DEFAULT_USER_PAGE = 1;
const DEFAULT_USER_LIMIT = 12;
const MAX_USER_LIMIT = 100;

const sanitizeUser = (user) => {
  const plain = user.toJSON ? user.toJSON() : { ...user };
  delete plain.passwordHash;
  return plain;
};

const signAuthToken = (user) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new AppError('JWT configuration error', 500);
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    jwtSecret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePositiveInt = (rawValue, fallback, max) => {
  if (
    rawValue === undefined ||
    rawValue === null ||
    String(rawValue).trim() === ''
  ) {
    return fallback;
  }
  const num = Number(rawValue);
  if (!Number.isInteger(num) || num < 1) {
    return fallback;
  }
  return max ? Math.min(num, max) : num;
};

export const registerUser = async (payload = {}) => {
  const {
    fullName,
    email,
    password,
    role = 'buyer',
    phone,
    city
  } = payload;

  const errors = [];

  if (
    typeof fullName !== 'string' ||
    fullName.trim().length < 3 ||
    fullName.trim().length > 80
  ) {
    errors.push('fullName must be between 3 and 80 characters');
  }

  const normalizedEmail =
    typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    errors.push('A valid email address is required');
  }

  if (typeof password !== 'string' || password.length < 8) {
    errors.push('password must be at least 8 characters');
  }

  if (typeof role !== 'string' || !PUBLIC_REGISTER_ROLES.includes(role)) {
    errors.push('Public registration allows only buyer or seller roles');
  }

  if (typeof phone !== 'string' || phone.trim().length === 0) {
    errors.push('phone is required');
  }

  if (typeof city !== 'string' || city.trim().length === 0) {
    errors.push('city is required');
  }

  if (errors.length > 0) {
    throw new AppError('Validation failed', 400, errors);
  }

  const existingUser = await User.exists({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('Email already registered', 409, ['email already exists']);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  try {
    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
      phone: phone.trim(),
      city: city.trim()
    });

    return {
      token: signAuthToken(user),
      user: sanitizeUser(user)
    };
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('Email already registered', 409, ['email already exists']);
    }
    throw err;
  }
};

export const loginUser = async (payload = {}) => {
  const { email, password } = payload;

  if (
    typeof email !== 'string' ||
    email.trim().length === 0 ||
    typeof password !== 'string' ||
    password.length === 0
  ) {
    throw new AppError('Email and password are required', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password', 401);
  }

  if (user.isActive !== true) {
    throw new AppError('User account is deactivated', 401);
  }

  return {
    token: signAuthToken(user),
    user: sanitizeUser(user)
  };
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User account no longer exists', 404);
  }
  return sanitizeUser(user);
};

/**
 * Additional admin-only endpoint beyond the original assignment specification:
 * Supports paginated user discovery for the admin moderation UI.
 */
export const listUsersForAdmin = async (query = {}) => {
  const page = parsePositiveInt(query.page, DEFAULT_USER_PAGE);
  const limit = parsePositiveInt(query.limit, DEFAULT_USER_LIMIT, MAX_USER_LIMIT);

  const filter = {};

  if (query.role !== undefined && String(query.role).trim() !== '') {
    const role = String(query.role).trim().toLowerCase();
    if (!USER_ROLES.includes(role)) {
      throw new AppError('Invalid role filter', 400, [
        `role must be one of: ${USER_ROLES.join(', ')}`
      ]);
    }
    filter.role = role;
  }

  if (query.isActive !== undefined && String(query.isActive).trim() !== '') {
    const raw = String(query.isActive).trim().toLowerCase();
    if (raw !== 'true' && raw !== 'false') {
      throw new AppError('isActive filter must be true or false', 400);
    }
    filter.isActive = raw === 'true';
  }

  if (query.city !== undefined && String(query.city).trim() !== '') {
    filter.city = new RegExp(`^${escapeRegex(String(query.city).trim())}$`, 'i');
  }

  if (query.keyword !== undefined && String(query.keyword).trim() !== '') {
    const regex = new RegExp(escapeRegex(String(query.keyword).trim()), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }];
  }

  const [count, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
  ]);

  const totalPages = count === 0 ? 0 : Math.ceil(count / limit);

  return {
    count,
    page,
    limit,
    totalPages,
    users: users.map(sanitizeUser)
  };
};

export const updateUserActiveStatus = async ({
  targetUserId,
  actingAdminId,
  isActive
}) => {
  if (
    typeof targetUserId !== 'string' ||
    !OBJECT_ID_HEX_REGEX.test(targetUserId.trim())
  ) {
    throw new AppError('Invalid user ID', 400);
  }

  if (typeof isActive !== 'boolean') {
    throw new AppError('isActive must be a boolean value', 400);
  }

  const normalizedTargetId = targetUserId.trim().toLowerCase();
  const normalizedAdminId = String(actingAdminId).trim().toLowerCase();

  if (normalizedTargetId === normalizedAdminId && isActive === false) {
    throw new AppError('Admins cannot deactivate their own account', 400);
  }

  const updated = await User.findByIdAndUpdate(
    normalizedTargetId,
    { $set: { isActive } },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new AppError('User not found', 404);
  }

  return sanitizeUser(updated);
};
