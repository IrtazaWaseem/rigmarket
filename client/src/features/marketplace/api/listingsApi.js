import apiClient from '../../../lib/apiClient.js';

export const fetchListingsRequest = async (params = {}, signal) => {
  const cleanParams = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      cleanParams[key] = value;
    }
  }

  const { data } = await apiClient.get('/listings', {
    params: cleanParams,
    signal
  });
  return data;
};

export const fetchListingByIdRequest = async (id, signal) => {
  const { data } = await apiClient.get(`/listings/${id}`, { signal });
  return data;
};

export const createListingRequest = async (payload) => {
  const { data } = await apiClient.post('/listings', payload);
  return data;
};

export const updateListingRequest = async (id, payload) => {
  const { data } = await apiClient.put(`/listings/${id}`, payload);
  return data;
};

export const deleteListingRequest = async (id) => {
  const { data } = await apiClient.delete(`/listings/${id}`);
  return data;
};
