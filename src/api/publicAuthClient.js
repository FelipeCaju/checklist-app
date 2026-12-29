import { appParams } from '@/lib/app-params';

const clearStoredTokens = () => {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem('base44_access_token');
  window.localStorage.removeItem('token');
};

const setToken = (token, saveToStorage = true) => {
  if (!token || !saveToStorage || typeof window === 'undefined') return;
  window.localStorage.setItem('base44_access_token', token);
  window.localStorage.setItem('token', token);
};

export const normalizeAuthPayload = (payload) => {
  if (!payload || typeof payload !== 'object') return payload;
  if (payload.data && typeof payload.data === 'object') return payload.data;
  return payload;
};

const createAuthError = (response, payload) => {
  const normalizedPayload = normalizeAuthPayload(payload);
  const message =
    normalizedPayload?.detail ||
    normalizedPayload?.message ||
    normalizedPayload?.error ||
    response.statusText ||
    'Authentication request failed';

  const error = new Error(message);
  error.status = response.status;
  error.response = {
    status: response.status,
    data: normalizedPayload,
  };
  error.data = normalizedPayload;
  return error;
};

const parseResponsePayload = async (response) => {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
};

const requestAuth = async (path, body) => {
  clearStoredTokens();

  const url = `/api/apps/${appParams.appId}/auth/${path}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-App-Id': String(appParams.appId),
    },
    body: JSON.stringify(body),
  });
  const payload = await parseResponsePayload(response);

  if (!response.ok) {
    throw createAuthError(response, payload);
  }

  return normalizeAuthPayload(payload);
};

const loginWithProvider = (provider, fromUrl = '/') => {
  const redirectUrl = new URL(fromUrl, window.location.origin).toString();
  const queryParams = `app_id=${appParams.appId}&from_url=${encodeURIComponent(redirectUrl)}`;
  const providerPath = provider === 'google' ? '' : `/${provider}`;
  window.location.href = `${appParams.appBaseUrl}/api/apps/auth${providerPath}/login?${queryParams}`;
};

export const publicBase44 = {
  auth: {
    async loginViaEmailPassword(email, password, turnstileToken) {
      const payload = await requestAuth('login', {
        email,
        password,
        ...(turnstileToken && { turnstile_token: turnstileToken }),
      });
      setToken(payload?.access_token || payload?.token);
      return payload;
    },
    async register(payload) {
      return requestAuth('register', payload);
    },
    async verifyOtp({ email, otpCode }) {
      const payload = await requestAuth('verify-otp', {
        email,
        otp_code: otpCode,
      });
      setToken(payload?.access_token || payload?.token);
      return payload;
    },
    async resendOtp(email) {
      return requestAuth('resend-otp', { email });
    },
    async resetPasswordRequest(email) {
      return requestAuth('reset-password-request', { email });
    },
    async resetPassword({ resetToken, newPassword }) {
      return requestAuth('reset-password', {
        reset_token: resetToken,
        new_password: newPassword,
      });
    },
    loginWithProvider,
    setToken,
    logout: clearStoredTokens,
  },
};
