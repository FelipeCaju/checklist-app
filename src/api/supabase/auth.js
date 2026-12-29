// Adapter prepared for a Supabase client; not yet wired into the legacy UI.
// Redirects must be configured by the application, not supplied by end users.
const providers = { google: 'google', microsoft: 'azure', apple: 'apple' };

export function createAuthRepository(supabase, { confirmationRedirect, recoveryRedirect, oauthRedirect } = {}) {
  if (!supabase?.auth) throw new TypeError('Supabase auth client required');
  const unwrap = async (promise) => {
    const { data, error } = await promise;
    if (error) throw error;
    return data;
  };
  const emailAddress = (email) => String(email || '').trim().toLowerCase();
  return {
    signIn(email, password) {
      return unwrap(supabase.auth.signInWithPassword({ email: emailAddress(email), password }));
    },
    signUp(email, password) {
      return unwrap(supabase.auth.signUp({ email: emailAddress(email), password,
        options: confirmationRedirect ? { emailRedirectTo: confirmationRedirect } : {} }));
    },
    verifySignUp(email, token) {
      return unwrap(supabase.auth.verifyOtp({ email: emailAddress(email), token, type: 'signup' }));
    },
    resendSignUp(email) {
      return unwrap(supabase.auth.resend({ type: 'signup', email: emailAddress(email),
        options: confirmationRedirect ? { emailRedirectTo: confirmationRedirect } : {} }));
    },
    requestPasswordReset(email) {
      return unwrap(supabase.auth.resetPasswordForEmail(emailAddress(email),
        recoveryRedirect ? { redirectTo: recoveryRedirect } : {}));
    },
    updatePassword(password) {
      return unwrap(supabase.auth.updateUser({ password }));
    },
    signInWithProvider(provider) {
      if (!Object.hasOwn(providers, provider)) throw new TypeError('Unsupported provider');
      const options = {};
      if (oauthRedirect) options.redirectTo = oauthRedirect;
      if (provider === 'microsoft') options.scopes = 'email';
      return unwrap(supabase.auth.signInWithOAuth({ provider: providers[provider], options }));
    },
    signOut() {
      return unwrap(supabase.auth.signOut());
    },
  };
}
