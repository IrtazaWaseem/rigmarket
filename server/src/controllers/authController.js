import { asyncHandler } from '../utils/asyncHandler.js';
import {
  registerUser,
  loginUser,
  getCurrentUser,
  listUsersForAdmin,
  updateUserActiveStatus
} from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);
  res.status(201).json(result);
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  res.status(200).json(result);
});

export const me = asyncHandler(async (req, res) => {
  const user = await getCurrentUser(req.user.id);
  res.status(200).json({ user });
});

export const getUsers = asyncHandler(async (req, res) => {
  const result = await listUsersForAdmin(req.query);
  res.status(200).json(result);
});

export const patchUserStatus = asyncHandler(async (req, res) => {
  const user = await updateUserActiveStatus({
    targetUserId: req.params.id,
    actingAdminId: req.user.id,
    isActive: req.body?.isActive
  });
  res.status(200).json({ user });
});
