import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, ListChecks, CheckCircle2, User } from 'lucide-react';
import useCurrentUser from '@/hooks/useCurrentUser';
import { canApprove } from '@/lib/checklist';

export default function MobileNav({ hidden = false }) {
  const { user } = useCurrentUser();
  const { pathname } = useLocation();

  const tabs = [
    { to: '/', label: 'Início', icon: LayoutDashboard, show: () => true },
    { to: '/meus-checklists', label: 'Checklists', icon: ListChecks, show: () => true },
    { to: '/aprovacoes', label: 'Aprovações', icon: CheckCircle2, show: canApprove },
    { to: '/profile', label: 'Perfil', icon: User, show: () => true },
  ].filter((t) => t.show(user));

  if (hidden) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden safe-bottom">
      {tabs.map((tab) => {
        const active = pathname === tab.to;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={`flex flex-col items-center gap-1 px-3 min-h-[56px] justify-center select-none ${active ? 'text-slate-900' : 'text-slate-400'}`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
