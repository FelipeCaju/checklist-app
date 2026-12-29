import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from '@/components/AuthLayout';
import AppLogo from '@/components/AppLogo';
import { useAuth } from './AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  function submit(event) { event.preventDefault(); try { login(email, password); navigate('/admin', { replace: true }); } catch (e) { setError(e.message); } }
  return <AuthLayout showHeader={false}><div className="space-y-5">
    <div className="flex flex-col items-center gap-2 text-center"><AppLogo variant="icon" iconClassName="w-14 h-14 rounded-2xl p-3" /><h1 className="text-2xl font-bold">Superadmin</h1><p className="text-sm text-slate-500">Teste local sem banco de dados</p></div>
    <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Acesso de teste local. Não use dados reais ou publique esta versão.</p>
    <form onSubmit={submit} className="space-y-4"><label className="block text-sm">E-mail<input className="mt-1 w-full rounded-lg border p-3" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <label className="block text-sm">Senha<input className="mt-1 w-full rounded-lg border p-3" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}<button className="w-full rounded-lg bg-rose-600 p-3 font-semibold text-white">Entrar</button></form>
  </div></AuthLayout>;
}
