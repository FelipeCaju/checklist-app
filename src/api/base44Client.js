import { appParams } from '@/lib/app-params';
import { publicBase44 } from '@/api/publicAuthClient';

const { appId, token, functionsVersion, appBaseUrl } = appParams;

const isPublicAuthPage = () => {
  if (typeof window === 'undefined') return false;
  return ['/login', '/register', '/forgot-password', '/reset-password'].includes(window.location.pathname);
};

const hasStoredAccessToken = () => {
  if (typeof window === 'undefined') return false;
  return !!(token || window.localStorage.getItem('base44_access_token') || window.localStorage.getItem('token'));
};

const preparePublicAuthPageForBase44Sdk = () => {
  if (typeof window === 'undefined' || (!isPublicAuthPage() && hasStoredAccessToken())) return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has('analytics-enable')) {
    url.searchParams.set('analytics-enable', 'false');
    window.history.replaceState({}, '', url.pathname + '?' + url.searchParams.toString() + url.hash);
  }
};

preparePublicAuthPageForBase44Sdk();

let base44Client;

if (!hasStoredAccessToken()) {
  base44Client = publicBase44;
} else if (isPublicAuthPage() && !new URLSearchParams(window.location.search).has('access_token')) {
  base44Client = publicBase44;
} else {
  const { createClient } = await import('@base44/sdk');

  base44Client = createClient({
    appId,
    token,
    functionsVersion,
    serverUrl: '',
    requiresAuth: false,
    appBaseUrl
  });
}

export const base44 = base44Client;
