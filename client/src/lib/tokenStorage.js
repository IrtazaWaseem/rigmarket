const TOKEN_KEY = 'rigmarket_auth_token';

export const getStoredToken = () => {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setStoredToken = (token) => {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
};

export const clearStoredToken = () => {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage access errors
  }
};
