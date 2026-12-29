export const PUBLIC_AUTH_PATHS = ['/login', '/register', '/forgot-password', '/reset-password'];

export const isPublicAuthPage = () => {
  if (typeof window === 'undefined') return false;
  return PUBLIC_AUTH_PATHS.includes(window.location.pathname);
};

export const hasStoredAccessToken = () => {
  if (typeof window === 'undefined') return false;
  return !!(window.localStorage.getItem('base44_access_token') || window.localStorage.getItem('token'));
};

export const canQueryCurrentUser = () => !isPublicAuthPage() && hasStoredAccessToken();
