import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchCurrentUserRequest,
  loginRequest,
  registerRequest
} from '../features/auth/api/authApi.js';
import { registerUnauthorizedHandler } from '../lib/apiClient.js';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken
} from '../lib/tokenStorage.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [isInitializing, setIsInitializing] = useState(true);
  const [sessionNotice, setSessionNotice] = useState('');

  const clearSession = useCallback((notice = '') => {
    clearStoredToken();
    setToken(null);
    setUser(null);
    setSessionNotice(notice);
  }, []);

  // Register global 401 handler for expired/deactivated tokens on active sessions
  useEffect(() => {
    registerUnauthorizedHandler((message) => {
      clearSession(message);
    });

    return () => registerUnauthorizedHandler(null);
  }, [clearSession]);

  // Restore session on initial mount / page refresh via GET /api/auth/me
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      const existingToken = getStoredToken();
      if (!existingToken) {
        if (isMounted) {
          setIsInitializing(false);
        }
        return;
      }

      try {
        const data = await fetchCurrentUserRequest();
        if (isMounted) {
          setUser(data.user);
          setToken(existingToken);
        }
      } catch (err) {
        if (isMounted) {
          const status = err?.response?.status;
          if (status === 401 || status === 404) {
            clearSession('Your previous session expired or is no longer valid.');
          }
        }
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    };

    initializeAuth();

    return () => {
      isMounted = false;
    };
  }, [clearSession]);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginRequest({ email, password });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setSessionNotice('');
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await registerRequest(payload);
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setSessionNotice('');
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearSession('');
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const data = await fetchCurrentUserRequest();
    setUser(data.user);
    return data.user;
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice('');
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isInitializing,
      sessionNotice,
      login,
      register,
      logout,
      refreshUser,
      clearSessionNotice
    }),
    [
      user,
      token,
      isInitializing,
      sessionNotice,
      login,
      register,
      logout,
      refreshUser,
      clearSessionNotice
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
