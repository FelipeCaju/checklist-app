import React, { useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Mail, Lock, Loader2, Apple, Eye, EyeOff } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import AppLogo from "@/components/AppLogo";
import GoogleIcon from "@/components/GoogleIcon";
import MicrosoftIcon from "@/components/MicrosoftIcon";
import { safeReturnTo } from "@/lib/authReturnTo";
import { completeOtpLogin, getLoginErrorMessage } from "@/lib/authFlow";

export default function Login() {
  const inactiveAccountMessage = "Sua conta foi desativada. Contate o administrador da sua empresa.";
  const [email, setEmail] = useState(() => localStorage.getItem("checkpoint_saved_email") || "");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(() => !!localStorage.getItem("checkpoint_saved_email"));
  const [error, setError] = useState(() => (
    new URLSearchParams(window.location.search).get('account_status') === 'inactive'
      ? inactiveAccountMessage
      : ""
  ));
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const returnTo = safeReturnTo();

  const clearInactiveAccountMessage = () => {
    setError((currentError) => currentError === inactiveAccountMessage ? "" : currentError);
    const url = new URL(window.location.href);
    if (url.searchParams.get('account_status') === 'inactive') {
      url.searchParams.delete('account_status');
      window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearInactiveAccountMessage();
    setError("");
    setLoading(true);
    try {
      if (remember) localStorage.setItem("checkpoint_saved_email", email);
      else localStorage.removeItem("checkpoint_saved_email");
      await base44.auth.loginViaEmailPassword(email, password);
      window.location.href = returnTo;
    } catch (err) {
      const msg = (err.message || "").toLowerCase();
      if (msg.includes("verif") || msg.includes("otp") || err.status === 403) {
        setOtpSending(true);
        try {
          await base44.auth.resendOtp(email);
          setOtpStep(true);
          setError("");
        } catch (otpErr) {
          setError("Nao foi possivel enviar o codigo de verificacao. Tente novamente.");
        } finally {
          setOtpSending(false);
        }
      } else {
        setError(getLoginErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await completeOtpLogin(base44, { email, password, otpCode });
      window.location.href = returnTo;
    } catch (err) {
      setError(err.message || "Codigo de verificacao invalido");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = () => base44.auth.loginWithProvider("google", returnTo);
  const handleMicrosoft = () => base44.auth.loginWithProvider("microsoft", returnTo);
  const handleApple = () => base44.auth.loginWithProvider("apple", returnTo);

  return (
    <AuthLayout showHeader={false}>
      <div className="space-y-6 text-center">
        <div className="flex flex-col items-center justify-center space-y-2">
          <AppLogo
            variant="icon"
            iconClassName="w-14 h-14 rounded-2xl p-3 shadow-lg shadow-rose-500/25 transition-transform hover:scale-105"
          />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Entrar</h1>
          <p className="text-xs text-slate-500">Acesse sua conta para gerenciar checklists</p>
        </div>

        {error && (
          <div className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {otpStep ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4 text-left">
            <div className="rounded-xl bg-rose-500/10 p-3 text-center text-sm text-rose-600">
              Enviamos um codigo de verificacao para <strong>{email}</strong>. Digite o codigo abaixo para ativar sua conta.
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Codigo</label>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                placeholder="Codigo de verificacao"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="w-full rounded-xl border border-slate-200 bg-muted/70 px-4 py-2.5 text-center text-lg tracking-widest text-foreground placeholder:text-muted-foreground transition focus:border-rose-500 focus:bg-background focus:outline-none focus:ring-4 focus:ring-rose-500/10"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading || otpCode.length < 6}
              className="w-full rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 py-3 text-sm font-bold uppercase text-white shadow-lg shadow-rose-500/25 transition hover:from-rose-600 hover:to-pink-700 active:scale-[0.99] disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Verificando...
                </span>
              ) : (
                "Verificar e entrar"
              )}
            </button>
            <button
              type="button"
              onClick={() => { setOtpStep(false); setOtpCode(""); }}
              className="w-full text-center text-sm text-slate-500 underline hover:text-slate-700"
            >
              Voltar para o login
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-4 text-left">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">E-mail</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="Seu e-mail"
                    value={email}
                    onChange={(e) => { clearInactiveAccountMessage(); setEmail(e.target.value); }}
                    className="w-full rounded-xl border border-slate-200 bg-muted/70 py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground transition focus:border-rose-500 focus:bg-background focus:outline-none focus:ring-4 focus:ring-rose-500/10"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Senha</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Senha"
                    value={password}
                    onChange={(e) => { clearInactiveAccountMessage(); setPassword(e.target.value); }}
                    className="w-full rounded-xl border border-slate-200 bg-muted/70 py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground transition focus:border-rose-500 focus:bg-background focus:outline-none focus:ring-4 focus:ring-rose-500/10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs">
                <label className="flex cursor-pointer select-none items-center gap-2 text-slate-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-rose-500 focus:ring-rose-500"
                  />
                  Salvar usuario
                </label>
                <Link to="/forgot-password" className="font-semibold text-rose-600 hover:text-rose-700 hover:underline">
                  Esqueceu sua senha?
                </Link>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 py-3 text-sm font-bold uppercase text-white shadow-lg shadow-rose-500/25 transition hover:from-rose-600 hover:to-pink-700 active:scale-[0.99] disabled:opacity-50"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Entrando...
                  </span>
                ) : (
                  "Entrar"
                )}
              </button>
            </form>

            {otpSending && (
              <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                Enviando codigo de verificacao...
              </div>
            )}

            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-200"></div>
              <span className="absolute bg-card px-3 text-[11px] font-medium text-slate-400">ou entre com</span>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleGoogle}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 shadow-sm transition hover:bg-slate-50"
                aria-label="Entrar com Google"
              >
                <GoogleIcon className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleMicrosoft}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 shadow-sm transition hover:bg-slate-50"
                aria-label="Entrar com Microsoft"
              >
                <MicrosoftIcon className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleApple}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 shadow-sm transition hover:bg-slate-50"
                aria-label="Entrar com Apple"
              >
                <Apple className="w-5 h-5 text-slate-900" />
              </button>
            </div>

            <div className="pt-2 text-center text-xs text-slate-500">
              Nao tem uma conta?{" "}
              <Link
                to={"/register" + (returnTo !== "/" ? "?returnTo=" + encodeURIComponent(returnTo) : "")}
                className="font-bold text-rose-600 hover:text-rose-700 hover:underline"
              >
                Criar conta
              </Link>
            </div>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
