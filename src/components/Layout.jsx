import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import useCurrentUser from '@/hooks/useCurrentUser';
import { LayoutDashboard, ListChecks, ClipboardList, MapPin, FileStack, CheckCircle2, History, Users, LogOut, Menu, X, Building2, Package, UserCog, User, Clock, MapPinned } from 'lucide-react';
import { canApprove, canManage, isAdmin, isPlatformAdmin as canManagePlatform } from '@/lib/checklist';
import { roleDisplayLabel } from '@/lib/roles';
import MobileNav from '@/components/MobileNav';
import PageTransition from '@/components/PageTransition';
import AppLogo from '@/components/AppLogo';
import { getAppVersionLabel } from '@/config/version';

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, show: () => true },
  { to: '/meus-checklists', label: 'Meus checklists', icon: ListChecks, show: () => true },
  { to: '/aprovacoes', label: 'Aprovações', icon: CheckCircle2, show: canApprove },
  { to: '/execucoes', label: 'Execuções', icon: ClipboardList, show: canApprove },
  { to: '/tempo-excedido', label: 'Tempo Excedido', icon: Clock, show: canManage },
  { to: '/rastreamento', label: 'Rastreamento', icon: MapPinned, show: canManage },
  { section: 'Cadastros' },
  { to: '/modelos', label: 'Modelos', icon: FileStack, show: canManage },
  { to: '/funcionarios', label: 'Funcionários', icon: Users, show: canManage },
  { to: '/clientes', label: 'Clientes', icon: Building2, show: canManage },
  { to: '/produtos', label: 'Produtos', icon: Package, show: canManage },
  { to: '/locais', label: 'Locais', icon: MapPin, show: canManage },
  { to: '/usuarios', label: 'Usuários do sistema', icon: UserCog, show: isAdmin },
  { to: '/empresas', label: 'Empresas', icon: Building2, show: isAdmin },
  { to: '/cadastros', label: 'Cadastros', icon: UserCog, show: isAdmin },
  { to: '/profile', label: 'Perfil & Configurações', icon: User, show: () => true },
  { section: 'Sistema' },
  { to: '/historico', label: 'Histórico', icon: History, show: canApprove },
];

export default function Layout() {
  const { user } = useCurrentUser();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const items = nav.filter((n) => n.section || n.show(user));
  const navigate = useNavigate();

  const isPlatformAdmin = canManagePlatform(user);
  const shouldCheckOnboarding = !!user?.id && !isPlatformAdmin;

  const { data: myFuncionario, isFetched: funcFetched } = useQuery({
    queryKey: ['my-funcionario', user?.email],
    queryFn: () => base44.entities.Funcionario.filter({ email: normalizeEmail(user.email) }, '-created_date', 1),
    enabled: !!user?.email,
  });

  const displayName = (myFuncionario && myFuncionario[0]?.name) || user?.full_name || user?.email;

  useEffect(() => {
    if (isPlatformAdmin && import.meta.env.MODE !== 'local-test') {
      navigate('/admin', { replace: true });
      return;
    }
    if (shouldCheckOnboarding && funcFetched) {
      const hasOrg = !!user?.organization_id;
      const hasFuncionario = myFuncionario && myFuncionario.length > 0;
      if (!hasOrg && !hasFuncionario) {
        navigate('/onboarding');
      }
    }
  }, [user, myFuncionario, funcFetched, isPlatformAdmin, shouldCheckOnboarding, navigate]);

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className={`fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-64 flex-col border-r border-slate-200 bg-white px-4 py-6 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="px-2 mb-8 shrink-0">
          <AppLogo
            iconClassName="h-9 w-9 rounded-lg p-1.5"
            textClassName="text-2xl"
          />
          <p className="text-xs text-slate-500 mt-3">{displayName}</p>
          <p className="text-[11px] uppercase tracking-wider text-slate-400 mt-0.5">{roleDisplayLabel(user)}</p>
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto space-y-1 pb-4">
          {import.meta.env.MODE === 'local-test' && <Link to="/admin" className="block rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50">Voltar ao superadmin</Link>}
          {items.map((n, i) => {
            if (n.section) return <p key={i} className="px-3 pt-6 pb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">{n.section}</p>;
            const { to, label, icon: Icon } = n;
            return (
              <Link key={to} to={to} onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${pathname === to ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                <Icon className="w-4 h-4" />{label}
              </Link>
            );
          })}
        </nav>
        <div className="safe-bottom mt-3 shrink-0 border-t border-slate-100 pt-4">
          <button onClick={() => base44.auth.logout('/login')} className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-slate-500 hover:bg-slate-100">
            <LogOut className="w-4 h-4" /> Sair
          </button>
          <p className="px-3 pt-1 text-center text-[10px] text-slate-400">{getAppVersionLabel()}</p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur lg:hidden safe-top">
          <button onClick={() => setOpen(!open)}>{open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}</button>
          <AppLogo
            iconClassName="h-7 w-7 rounded-md p-1"
            textClassName="text-xl"
          />
        </header>
        <main className="px-4 py-8 pb-24 sm:px-8 lg:px-12 lg:pb-8 max-w-6xl mx-auto">
          <PageTransition />
        </main>
      </div>
      <MobileNav hidden={open} />
    </div>
  );
}
