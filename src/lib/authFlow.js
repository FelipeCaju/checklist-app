export const getLoginErrorMessage = (err) => {
  const status = err?.status || err?.response?.status;
  const message = err?.message || '';

  if (status === 400 || status === 401 || /status code (400|401)|invalid email or password/i.test(message)) {
    return 'E-mail ou senha invalidos. Verifique os dados ou crie uma conta.';
  }

  return message || 'E-mail ou senha invalidos';
};

export const completeOtpLogin = async (base44, { email, password, otpCode }) => {
  const result = await base44.auth.verifyOtp({ email, otpCode });
  if (result?.access_token) {
    base44.auth.setToken(result.access_token);
    return result;
  }

  if (password) {
    return base44.auth.loginViaEmailPassword(email, password);
  }

  return result;
};
