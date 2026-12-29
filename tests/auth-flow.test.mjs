import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { completeOtpLogin, getLoginErrorMessage } from '../src/lib/authFlow.js';

const authContextSource = readFileSync(new URL('../src/lib/AuthContext.jsx', import.meta.url), 'utf8');
const indexHtmlSource = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const base44ClientSource = readFileSync(new URL('../src/api/base44Client.js', import.meta.url), 'utf8');
const appParamsSource = readFileSync(new URL('../src/lib/app-params.js', import.meta.url), 'utf8');
const publicAuthClientSource = readFileSync(new URL('../src/api/publicAuthClient.js', import.meta.url), 'utf8');
const useCurrentUserSource = readFileSync(new URL('../src/hooks/useCurrentUser.js', import.meta.url), 'utf8');
const pageNotFoundSource = readFileSync(new URL('../src/lib/PageNotFound.jsx', import.meta.url), 'utf8');
const planCardSource = readFileSync(new URL('../src/components/PlanCard.jsx', import.meta.url), 'utf8');
const loginSource = readFileSync(new URL('../src/pages/Login.jsx', import.meta.url), 'utf8');

test('otp verification logs in with email and password when no token is returned', async () => {
  const calls = [];
  const base44 = {
    auth: {
      async verifyOtp(params) {
        calls.push(['verifyOtp', params]);
        return { verified: true };
      },
      async loginViaEmailPassword(email, password) {
        calls.push(['loginViaEmailPassword', email, password]);
        return { access_token: 'fallback-token' };
      },
      setToken(token) {
        calls.push(['setToken', token]);
      },
    },
  };

  await completeOtpLogin(base44, {
    email: 'user@example.com',
    password: 'secret123',
    otpCode: '123456',
  });

  assert.deepEqual(calls, [
    ['verifyOtp', { email: 'user@example.com', otpCode: '123456' }],
    ['loginViaEmailPassword', 'user@example.com', 'secret123'],
  ]);
});

test('otp verification stores token immediately when token is returned', async () => {
  const calls = [];
  const base44 = {
    auth: {
      async verifyOtp(params) {
        calls.push(['verifyOtp', params]);
        return { access_token: 'verified-token' };
      },
      async loginViaEmailPassword(email, password) {
        calls.push(['loginViaEmailPassword', email, password]);
      },
      setToken(token) {
        calls.push(['setToken', token]);
      },
    },
  };

  await completeOtpLogin(base44, {
    email: 'user@example.com',
    password: 'secret123',
    otpCode: '123456',
  });

  assert.deepEqual(calls, [
    ['verifyOtp', { email: 'user@example.com', otpCode: '123456' }],
    ['setToken', 'verified-token'],
  ]);
});

test('login 401 shows a useful credential error', () => {
  assert.equal(
    getLoginErrorMessage({ status: 401, message: 'Request failed with status code 401' }),
    'E-mail ou senha invalidos. Verifique os dados ou crie uma conta.'
  );
  assert.equal(
    getLoginErrorMessage({ status: 400, message: 'Invalid email or password' }),
    'E-mail ou senha invalidos. Verifique os dados ou crie uma conta.'
  );
});

test('login page can show inactive-account message after forced logout', () => {
  assert.match(loginSource, /account_status'\) === 'inactive'/);
  assert.match(loginSource, /Sua conta foi desativada/);
});

test('inactive-account login message clears when the user edits credentials', () => {
  assert.match(loginSource, /const clearInactiveAccountMessage = \(\) =>/);
  assert.match(loginSource, /url\.searchParams\.delete\('account_status'\)/);
  assert.match(loginSource, /window\.history\.replaceState/);
  assert.match(loginSource, /setError\(\(currentError\) =>/);
  assert.match(loginSource, /onChange=\{\(e\) => \{ clearInactiveAccountMessage\(\); setEmail\(e\.target\.value\); \}\}/);
  assert.match(loginSource, /onChange=\{\(e\) => \{ clearInactiveAccountMessage\(\); setPassword\(e\.target\.value\); \}\}/);
});

test('auth check clears an invalid session token on 401', () => {
  assert.match(
    authContextSource,
    /if \(error\.status === 401 \|\| error\.status === 403\) \{[\s\S]*await base44\.auth\.logout\(\);[\s\S]*type: 'auth_required'/
  );
});

test('inactive users are logged out without rendering the restricted-access page first', () => {
  assert.match(authContextSource, /currentUser\?\.status === 'inativo'/);
  assert.match(authContextSource, /base44\.auth\.logout\('\/login\?account_status=inactive'\)/);
  const inactiveBlockStart = authContextSource.indexOf("currentUser?.status === 'inativo'");
  const inactiveBlockEnd = authContextSource.indexOf('return;', inactiveBlockStart);
  const inactiveBlock = authContextSource.slice(inactiveBlockStart, inactiveBlockEnd);

  assert.doesNotMatch(inactiveBlock, /user_not_registered/);
});

test('public auth pages do not call user me during initial app state check', () => {
  assert.match(authContextSource, /const isPublicAuthPage = \(\) =>/);
  assert.match(authContextSource, /isPublicAuthPage\(\)/);
  assert.match(authContextSource, /if \(appParams\.token && !isPublicAuthPage\(\)\) \{/);
});

test('protected routes without a saved token do not call user me before redirecting to login', () => {
  assert.match(authContextSource, /const hasStoredAccessToken = \(\) =>/);
  assert.match(authContextSource, /if \(!hasStoredAccessToken\(\)\) \{/);
  assert.ok(
    authContextSource.indexOf('if (!hasStoredAccessToken()) {') < authContextSource.indexOf('const currentUser = await base44.auth.me()'),
    'token guard should run before auth.me'
  );
});

test('public auth pages disable Base44 analytics before the SDK loads', () => {
  assert.match(indexHtmlSource, /analytics-enable/);
  assert.match(indexHtmlSource, /publicAuthPaths/);
  assert.ok(
    indexHtmlSource.indexOf('analytics-enable') < indexHtmlSource.indexOf('/src/main.jsx'),
    'analytics bootstrap should run before the app bundle loads'
  );
});

test('base44 client disables analytics before dynamically importing the SDK on public auth pages', () => {
  assert.doesNotMatch(base44ClientSource, /import \{ createClient \} from '@base44\/sdk'/);
  assert.match(base44ClientSource, /preparePublicAuthPageForBase44Sdk\(\);/);
  assert.match(base44ClientSource, /const hasStoredAccessToken = \(\) =>/);
  assert.match(base44ClientSource, /if \(isPublicAuthPage\(\) && !new URLSearchParams\(window\.location\.search\)\.has\('access_token'\)\) \{/);
  assert.match(base44ClientSource, /await import\('@base44\/sdk'\)/);
  assert.ok(
    base44ClientSource.indexOf('preparePublicAuthPageForBase44Sdk();') < base44ClientSource.indexOf("await import('@base44/sdk')"),
    'public auth preparation must happen before importing the SDK'
  );
});

test('public auth pages use a lightweight auth client without importing the sdk', () => {
  assert.match(base44ClientSource, /import \{ publicBase44 \}/);
  assert.match(base44ClientSource, /base44Client = publicBase44/);
  assert.ok(
    base44ClientSource.indexOf('base44Client = publicBase44') < base44ClientSource.indexOf("await import('@base44/sdk')"),
    'public auth client must be selected before the SDK import path'
  );
  assert.doesNotMatch(publicAuthClientSource, /import .*@base44\/sdk/);
  assert.doesNotMatch(publicAuthClientSource, /auth\.me\(/);
});

test('base44 client does not import the sdk when no access token exists', () => {
  assert.match(base44ClientSource, /if \(!hasStoredAccessToken\(\)\) \{/);
  assert.ok(
    base44ClientSource.indexOf('if (!hasStoredAccessToken()) {') < base44ClientSource.indexOf("await import('@base44/sdk')"),
    'no-token guard must run before importing the SDK'
  );
  assert.match(base44ClientSource, /base44Client = publicBase44/);
});

test('public auth actions use direct auth endpoints without importing the sdk', () => {
  assert.doesNotMatch(publicAuthClientSource, /@base44\/sdk/);
  assert.doesNotMatch(publicAuthClientSource, /createClient\(/);
  assert.match(publicAuthClientSource, /fetch\(url,/);
  assert.match(publicAuthClientSource, /normalizeAuthPayload/);
  assert.match(publicAuthClientSource, /\/api\/apps\/\$\{appParams\.appId\}\/auth\/\$\{path\}/);
  assert.match(publicAuthClientSource, /requestAuth\('login'/);
  assert.match(publicAuthClientSource, /requestAuth\('register'/);
  assert.match(publicAuthClientSource, /requestAuth\('verify-otp'/);
  assert.match(publicAuthClientSource, /loginViaEmailPassword\(email, password/);
  assert.match(publicAuthClientSource, /register\(payload\)/);
  assert.match(publicAuthClientSource, /verifyOtp\(\{ email, otpCode \}\)/);
});

test('public login failure does not call sdk logout redirect', () => {
  assert.doesNotMatch(publicAuthClientSource, /api\/apps\/auth\/logout/);
  assert.doesNotMatch(publicAuthClientSource, /window\.location\.href = .*logout/);
});

test('public auth pages clear stale stored tokens before sdk initialization', () => {
  assert.match(appParamsSource, /const publicAuthPaths =/);
  assert.match(appParamsSource, /const isPublicAuthPage = \(\) =>/);
  assert.match(appParamsSource, /const shouldClearAccessToken =/);
  assert.match(appParamsSource, /shouldClearAccessToken[\s\S]*storage\.removeItem\('base44_access_token'\)/);
  assert.match(appParamsSource, /shouldClearAccessToken[\s\S]*storage\.removeItem\('token'\)/);
  assert.match(indexHtmlSource, /localStorage\.removeItem\('base44_access_token'\)/);
  assert.match(indexHtmlSource, /localStorage\.removeItem\('token'\)/);
});

test('direct current-user queries are disabled on public auth pages', () => {
  assert.match(useCurrentUserSource, /canQueryCurrentUser/);
  assert.match(useCurrentUserSource, /enabled: canQueryCurrentUser\(\)/);
  assert.match(useCurrentUserSource, /retry: false/);

  assert.match(pageNotFoundSource, /canQueryCurrentUser/);
  assert.match(pageNotFoundSource, /enabled: canQueryCurrentUser\(\)/);
  assert.match(pageNotFoundSource, /retry: false/);

  assert.match(planCardSource, /canQueryCurrentUser/);
  assert.match(planCardSource, /enabled: canQueryCurrentUser\(\)/);
  assert.match(planCardSource, /retry: false/);
});
