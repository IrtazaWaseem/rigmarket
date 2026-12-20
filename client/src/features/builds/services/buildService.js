import apiClient from '../../../lib/apiClient.js';

export const validateBuildRequest = async (listingIds, signal) => {
  const { data } = await apiClient.post(
    '/builds/validate',
    { listingIds },
    { signal }
  );
  return data;
};

export const createSavedBuildRequest = async ({ buildName, listingIds }) => {
  const { data } = await apiClient.post('/builds', {
    buildName,
    listingIds
  });
  return data;
};

export const fetchMyBuildsRequest = async (signal) => {
  const { data } = await apiClient.get('/builds/my', { signal });
  return data;
};

export const fetchSavedBuildByIdRequest = async (id, signal) => {
  const { data } = await apiClient.get(`/builds/${id}`, { signal });
  return data;
};

export const deleteSavedBuildRequest = async (id) => {
  const { data } = await apiClient.delete(`/builds/${id}`);
  return data;
};
