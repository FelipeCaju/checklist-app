import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthRepository } from '../src/api/supabase/auth.js';

test('authentication adapter maps credentials and safe configured redirects', async () => {
  const calls = [];
  const auth = Object.fromEntries(['signInWithPassword', 'signUp', 'verifyOtp', 'resend', 'resetPasswordForEmail', 'updateUser', 'signInWithOAuth', 'signOut']
    .map((method) => [method, async (...args) => { calls.push({ method, args }); return { data: { ok: true }, error: null }; }]));
  const repo = createAuthRepository({ auth }, { confirmationRedirect: 'http://127.0.0.1:5173/', recoveryRedirect: 'http://127.0.0.1:5173/reset-password', oauthRedirect: 'http://127.0.0.1:5173/' });
  await repo.signIn('  Test@Example.com ', 'test-password');
  await repo.signUp(' Test@Example.com ', 'test-password');
  await repo.verifySignUp(' Test@Example.com ', '123456');
  await repo.resendSignUp(' Test@Example.com ');
  await repo.requestPasswordReset(' Test@Example.com ');
  await repo.updatePassword('new-test-password');
  await repo.signInWithProvider('microsoft');
  await repo.signOut();
  assert.deepEqual(calls[0], { method: 'signInWithPassword', args: [{ email: 'test@example.com', password: 'test-password' }] });
  assert.deepEqual(calls[2].args[0], { email: 'test@example.com', token: '123456', type: 'signup' });
  assert.deepEqual(calls[4].args, ['test@example.com', { redirectTo: 'http://127.0.0.1:5173/reset-password' }]);
  assert.deepEqual(calls[6].args[0], { provider: 'azure', options: { redirectTo: 'http://127.0.0.1:5173/', scopes: 'email' } });
  assert.throws(() => repo.signInWithProvider('other'), /Unsupported provider/);
});

test('authentication adapter propagates provider errors', async () => {
  const denied = new Error('denied');
  const repo = createAuthRepository({ auth: { async signInWithPassword() { return { data: null, error: denied }; } } });
  await assert.rejects(repo.signIn('test@example.com', 'test-password'), denied);
});
