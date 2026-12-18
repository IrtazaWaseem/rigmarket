import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const publicUser = (user) => {
  const value = user.toObject ? user.toObject() : { ...user };
  delete value.passwordHash;
  return value;
};

const createToken = (user) => {
  if (!process.env.JWT_SECRET) throw new AppError('JWT configuration error', 500);
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

export const registerUser = async ({ fullName, email, password, role = 'buyer', phone, city }) => {
  if (!fullName || !email || !password || !phone || !city) {
    throw new AppError('fullName, email, password, phone and city are required', 400);
  }
  if (!['buyer', 'seller'].includes(role)) {
    throw new AppError('Registration is only available for buyer and seller roles', 400);
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError('Password must contain at least 8 characters', 400);
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    throw new AppError('Email already registered', 409);
  }
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await User.create({
      fullName, email: normalizedEmail, passwordHash, role, phone, city
    });
    return { token: createToken(user), user: publicUser(user) };
  } catch (error) {
    if (error.code === 11000) throw new AppError('Email already registered', 409);
    throw error;
  }
};

export const loginUser = async ({ email, password }) => {
  if (!email || !password) throw new AppError('Email and password are required', 400);
  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError('Invalid email or password', 401);
  }
  if (!user.isActive) throw new AppError('User account is deactivated', 401);
  return { token: createToken(user), user: publicUser(user) };
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User account no longer exists', 404);
  return publicUser(user);
};
