# Login troubleshooting

Use this file before changing the login/auth flow. The project already hit these issues multiple times, so do not start by guessing or changing unrelated employee/status code.

## Rule

When debugging login:

1. Separate browser-extension console noise from application requests.
2. Treat `GET /api/apps/.../entities/User/me 401` on public auth pages as an app regression.
3. Treat `Uncaught (in promise) Error: A listener indicated an asynchronous response by returning true, but the message channel closed before a response was received` as browser/extension noise unless it has an app stack trace or causes a broken workflow.
4. Reproduce with Playwright using an invalid stored token before claiming the login is fixed.
5. Run `node --test tests\*.test.mjs`, `npm.cmd run lint`, and `npm.cmd run build` before publishing.
6. If the site changed, publish with `npm.cmd exec base44 -- site deploy -y` and verify the production URL.

## Known Error: `/entities/User/me 401` on `/login`

Console/network symptom:

```text
GET https://meticulous-field-check-pro.base44.app/api/apps/.../entities/User/me 401 (Unauthorized)
```

Root cause:

- Public auth pages were loading the full Base44 SDK through app-level imports.
- The SDK can restore `base44_access_token` or `token` from Local Storage and call `auth.me()` during initialization.
- If the stored token is old/invalid, the public login page shows a `User/me 401` before the user even submits credentials.

Implemented protection:

- `index.html` clears stale `base44_access_token` and `token` before React loads on public auth paths.
- `src/lib/app-params.js` also clears stale auth tokens on public auth paths.
- `src/api/base44Client.js` uses `src/api/publicAuthClient.js` on public auth pages.
- `src/api/base44Client.js` also uses `src/api/publicAuthClient.js` whenever there is no stored access token, even on a protected route. This avoids importing the SDK during the anonymous redirect-to-login path.
- `src/api/publicAuthClient.js` must not import `@base44/sdk`, including dynamic imports. It calls only the public auth HTTP endpoints directly. This prevents SDK analytics or initialization from calling `/entities/User/me` before login.
- If a logged-in user is returned with `status: inativo`, `src/lib/AuthContext.jsx` must clear auth and call `base44.auth.logout('/login?account_status=inactive')` without setting `authError.type = 'user_not_registered'`. Otherwise the app briefly renders the restricted-access page before returning to login.
- Regression coverage lives in `tests/auth-flow.test.mjs`.

## Incident Log: August 18, 2026

### 1. Login page called `/entities/User/me` before login

Symptom:

```text
GET /api/apps/.../entities/User/me 401 (Unauthorized)
```

What made it confusing:

- The error appeared on `/login`, before the user submitted credentials.
- The browser also showed extension-style console noise, which is separate from the app request.
- The first fix only protected public auth pages; a protected route without a token could still import the Base44 SDK before redirecting to login.

Root cause:

- `src/api/base44Client.js` could import `@base44/sdk` while no valid access token existed.
- The SDK initialization/analytics path can call `auth.me()`.

Solution:

- `src/api/publicAuthClient.js` now handles public auth actions with direct `fetch` calls to `/api/apps/{appId}/auth/...`.
- `src/api/base44Client.js` returns `publicBase44` whenever there is no stored token, including protected routes.
- Tests added:
  - Public auth pages do not import the SDK.
  - No-token bootstrap does not import the SDK.
  - Public auth pages do not call `User/me`.

### 2. Inactive user briefly showed the restricted-access page

Symptom:

- The app briefly displayed `Acesso Restrito` with `Sua conta foi desativada...`, then returned to login.

Root cause:

- `AuthContext.jsx` set `authError.type = 'user_not_registered'` before logging the user out.
- `App.jsx` rendered `<UserNotRegisteredError />` for that error type.

Solution:

- For `currentUser.status === 'inativo'`, `AuthContext.jsx` clears auth state and calls:

```javascript
base44.auth.logout('/login?account_status=inactive')
```

- It does not set `authError.type = 'user_not_registered'` for this path.
- The inactive-account message appears on the login page instead.

### 3. Inactive-account message stayed on login for other emails

Symptom:

- After being redirected to `/login?account_status=inactive`, the message stayed visible while trying a different email.

Root cause:

- `Login.jsx` initialized its error state from the URL parameter and kept it until another error replaced it.

Solution:

- `Login.jsx` now clears that message when the user edits email/password or submits the form.
- It also removes `account_status=inactive` from the URL via `window.history.replaceState`.

Expected behavior now:

- Inactive-account message appears only as a one-time explanation after forced logout.
- As soon as the user changes credentials or submits a new login attempt, the message disappears.

Public auth paths:

```text
/login
/register
/forgot-password
/reset-password
```

Required Playwright reproduction:

```powershell
npm.cmd exec playwright -- cli close-all
npm.cmd exec playwright -- cli open "https://meticulous-field-check-pro.base44.app/login"
npm.cmd exec playwright -- cli run-code "async page => { await page.evaluate(() => { localStorage.setItem('base44_access_token','invalid-token-regression'); localStorage.setItem('token','invalid-token-regression'); }); await page.goto('https://meticulous-field-check-pro.base44.app/login'); }"
npm.cmd exec playwright -- cli console
npm.cmd exec playwright -- cli requests
npm.cmd exec playwright -- cli eval "localStorage.getItem('base44_access_token') + '|' + localStorage.getItem('token')"
```

Expected result:

- Console has no app errors.
- Requests do not include `/entities/User/me`.
- Local Storage result is `"null|null"`.

## Known Console Noise: `A listener indicated...`

Console symptom:

```text
Uncaught (in promise) Error: A listener indicated an asynchronous response by returning true, but the message channel closed before a response was received
```

What it means:

- This message is usually emitted by a browser extension content script, especially Chrome/Edge extensions that use `chrome.runtime.onMessage`.
- It is not the same issue as `/entities/User/me 401`.
- It often appears with source `login:1` or no useful app stack trace.

How to confirm:

1. Test in an incognito window with extensions disabled.
2. Test in another browser profile with no extensions.
3. Use Playwright, which runs without the user's extensions. If Playwright shows no console error and no failed app request, do not change app auth code for this message alone.

When to treat it as an app bug:

- There is a stack trace pointing to `src/` or a built app chunk from this project.
- A user action fails in the app at the same time.
- Network requests from this app fail, especially `/entities/User/me`, login, register, OTP, or reset-password endpoints.

## Known Error: employee user without organization after registration

Symptom:

- The employee exists in `Funcionario` with `organization_id`, but the matching `User` record has no `organization_id`.
- After login, the employee is treated like an incomplete account and can be sent to onboarding/payment/plan screens instead of the normal employee app.
- This can happen when the employee email was typed with uppercase letters or extra spaces.

Root cause:

- Employee creation registers the auth user and then calls `set-user-role` to update the `User` record with role and organization.
- The backend functions were searching `User.filter({ email })` with the raw typed email.
- If Base44 auth stores or returns the email with different casing than the employee form, the exact email lookup can miss the user and leave `User.organization_id` empty.

Implemented protection:

- `src/pages/Funcionarios.jsx` normalizes employee emails with `trim().toLowerCase()` before:
  - registering login,
  - calling `set-user-role`,
  - saving the `Funcionario.email`,
  - resetting password,
  - activating/inactivating login access.
- `set-user-role`, `activate-user`, `deactivate-user`, and `reset-user-password` also normalize the incoming email before querying `User`.
- `src/components/Layout.jsx` and `src/pages/Profile.jsx` normalize the current user's email before looking up the matching `Funcionario`.
- Editing/saving an active `Funcionario` without `user_id` retries `set-user-role`, so a partially created employee can be repaired without changing the job role.
- Regression coverage lives in `tests/funcionarios-ui.test.mjs`.

Operational rule:

- Do not use a raw employee email for a `User` or `Funcionario` lookup.
- Always normalize employee/login emails before writes and lookups:

```javascript
String(email || '').trim().toLowerCase()
```

## Files Not To Change Casually

- `src/api/base44Client.js`
- `src/api/publicAuthClient.js`
- `src/lib/app-params.js`
- `index.html`
- `src/lib/AuthContext.jsx`
- `tests/auth-flow.test.mjs`

Only change these after reproducing the issue and updating/adding a regression test.
