import apiClient from '../../../lib/apiClient.js';

/**
 * Consumes the additional admin-only endpoint GET /api/auth/users.
 */
export const fetchAdminUsersRequest = async (params = {}, signal) => {
  const cleanParams = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      cleanParams[key] = value;
    }
  }
  const { data } = await apiClient.get('/auth/users', {
    params: cleanParams,
    signal
  });
  return data;
};

export const updateUserStatusRequest = async (userId, isActive) => {
  const { data } = await apiClient.patch(`/auth/users/${userId}/status`, {
    isActive
  });
  return data;
};

/**
 * Admin listing moderation via existing PUT /api/listings/:id ownership override.
 */
export const moderateListingStatusRequest = async (listingId, status) => {
  const { data } = await apiClient.put(`/listings/${listingId}`, { status });
  return data;
};
