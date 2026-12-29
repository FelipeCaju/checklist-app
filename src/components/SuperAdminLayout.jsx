import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import useCurrentUser from '@/hooks/useCurrentUser';
import { LayoutDashboard, Building2, CreditCard, Package, LogOut, Menu, X } from 'lucide-react';
import PageTransition from '@/components/PageTransition';
import AppLogo from '@/components/AppLogo';
import { roleDisplayLabel } from '@/lib/roles';
import { getAppVersionLabel } from '@/config/version';

const nav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/empresas', label: 'Empresas', icon: Building2 },
  { to: '/admin/planos', label: 'Planos', icon: Package },
  { to: '/admin/financeiro', label: 'Financeiro', icon: CreditCard },
];

export default function SuperAdminLayout() {
  const { user } = useCurrentUser();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <aside className={`fixed inset-y-0 left-0 z-40 flex h-[100dvh] w-64 flex-col bg-[#18181b] px-3.5 py-5 pb-4 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-8 px-2">
          <AppLogo
            iconClassName="h-9 w-9 rounded-lg p-1.5"
            textClassName="text-2xl text-white"
          />
          <p className="mt-3 text-xs text-slate-300">{user?.full_name || user?.email}</p>
          <p className="mt-0.5 text-[11px] uppercase tracking-wider text-rose-300">{roleDisplayLabel(user)}</p>
        </div>
        <nav className="flex-1 space-y-1.5">
          {nav.map((n) => {
            const { to, label, icon: Icon } = n;
            const active = pathname === to;
            return (
              <Link key={to} to={to} onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active ? 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/20' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}>
                <Icon className="w-4 h-4" />{label}
              </Link>
            );
          })}
          {import.meta.env.MODE === 'local-test' && <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white">Ver telas do sistema</Link>}
        </nav>
        <div className="safe-bottom shrink-0 pt-4">
          <button onClick={() => base44.auth.logout('/login')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white">
            <LogOut className="w-4 h-4" /> Sair
          </button>
          <p className="px-3 pt-1 text-center text-[10px] text-slate-500">{getAppVersionLabel()}</p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/10 bg-[#18181b]/95 px-4 py-3 backdrop-blur lg:hidden safe-top">
          <button onClick={() => setOpen(!open)}>{open ? <X className="w-5 h-5 text-white" /> : <Menu className="w-5 h-5 text-white" />}</button>
          <AppLogo
            iconClassName="h-7 w-7 rounded-md p-1"
            textClassName="text-xl text-white"
          />
        </header>
        <main className="px-4 py-8 pb-24 sm:px-8 lg:px-12 lg:pb-8 max-w-6xl mx-auto">
          <PageTransition />
        </main>
      </div>
    </div>
  );
}
