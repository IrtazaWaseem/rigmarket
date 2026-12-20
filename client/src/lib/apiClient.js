import axios from 'axios';
import { getStoredToken } from './tokenStorage.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

let unauthorizedHandler = null;

export const registerUnauthorizedHandler = (handler) => {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

apiClient.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const AUTH_CREDENTIAL_ENDPOINTS = ['/auth/login', '/auth/register'];

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isCredentialCall = AUTH_CREDENTIAL_ENDPOINTS.some((path) =>
      requestUrl.includes(path)
    );

    if (status === 401 && !isCredentialCall && unauthorizedHandler) {
      unauthorizedHandler(
        error.response?.data?.message ||
          'Your session has expired. Please sign in again.'
      );
    }

    return Promise.reject(error);
  }
);

export const extractApiError = (
  error,
  fallbackMessage = 'Something went wrong. Please try again.'
) => {
  if (error?.response?.data) {
    const { message, errors } = error.response.data;
    return {
      status: error.response.status,
      message: message || fallbackMessage,
      errors: Array.isArray(errors) ? errors : []
    };
  }

  if (error?.request) {
    return {
      status: 0,
      message: 'Unable to reach RigMarket API. Check that the backend server is running.',
      errors: []
    };
  }

  return {
    status: 0,
    message: error?.message || fallbackMessage,
    errors: []
  };
};

export default apiClient;
