import apiClient from '../../../lib/apiClient.js';

export const createOfferRequest = async ({ listingId, offeredPrice, message }) => {
  const { data } = await apiClient.post('/offers', {
    listingId,
    offeredPrice,
    message
  });
  return data;
};

export const fetchSentOffersRequest = async (params = {}, signal) => {
  const cleanParams = {};
  if (params.status) {
    cleanParams.status = params.status;
  }
  const { data } = await apiClient.get('/offers/sent', {
    params: cleanParams,
    signal
  });
  return data;
};

export const fetchReceivedOffersRequest = async (params = {}, signal) => {
  const cleanParams = {};
  if (params.status) {
    cleanParams.status = params.status;
  }
  if (params.listingId) {
    cleanParams.listingId = params.listingId;
  }
  const { data } = await apiClient.get('/offers/received', {
    params: cleanParams,
    signal
  });
  return data;
};

export const respondToOfferRequest = async (offerId, action) => {
  const { data } = await apiClient.patch(`/offers/${offerId}/respond`, {
    action
  });
  return data;
};

export const withdrawOfferRequest = async (offerId) => {
  const { data } = await apiClient.patch(`/offers/${offerId}/withdraw`);
  return data;
};
