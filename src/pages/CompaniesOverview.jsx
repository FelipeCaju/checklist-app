import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import { CheckCircle2, AlertCircle, Ban } from 'lucide-react';

const STATUS_CONFIG = {
  ativa: { label: 'Em dia', icon: CheckCircle2, className: 'bg-emerald-100 text-emerald-700' },
  atrasada: { label: 'Atrasado', icon: AlertCircle, className: 'bg-amber-100 text-amber-700' },
  bloqueada: { label: 'Bloqueado', icon: Ban, className: 'bg-red-100 text-red-700' },
  cancelada: { label: 'Cancelado', icon: Ban, className: 'bg-slate-200 text-slate-500' },
};

export default function CompaniesOverview() {
  const { data: orgs = [], isLoading } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => base44.entities.Organization.list('-created_date', 500),
  });

  const stats = {
    total: orgs.length,
    ativa: orgs.filter((o) => o.subscription_status === 'ativa').length,
    atrasada: orgs.filter((o) => o.subscription_status === 'atrasada').length,
    bloqueada: orgs.filter((o) => o.subscription_status === 'bloqueada').length,
  };

  return (
    <div>
      <PageHeader title="Empresas" subtitle="Visão geral das empresas cadastradas e status de pagamento" />
      {isLoading ? (
        <p className="text-slate-400">Carregando...</p>
      ) : orgs.length === 0 ? (
        <EmptyState title="Nenhuma empresa cadastrada" description="As empresas aparecerão aqui quando os usuários concluírem o cadastro." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-4 mb-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Total</p>
              <p className="mt-2 text-3xl font-semibold">{stats.total}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Em dia</p>
              <p className="mt-2 text-3xl font-semibold text-emerald-600">{stats.ativa}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Atrasadas</p>
              <p className="mt-2 text-3xl font-semibold text-amber-600">{stats.atrasada}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Bloqueadas</p>
              <p className="mt-2 text-3xl font-semibold text-red-600">{stats.bloqueada}</p>
            </div>
          </div>
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {orgs.map((org) => {
              const cfg = STATUS_CONFIG[org.subscription_status] || STATUS_CONFIG.ativa;
              const Icon = cfg.icon;
              return (
                <div key={org.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="font-medium text-slate-900">{org.name}</p>
                    <p className="text-sm text-slate-500">
                      {org.document || 'Sem CNPJ'} · Plano {org.plan === 'anual' ? 'Anual' : 'Mensal'}
                      {org.expires_at && ` · Expira em ${new Date(org.expires_at).toLocaleDateString('pt-BR')}`}
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${cfg.className}`}>
                    <Icon className="w-3.5 h-3.5" />{cfg.label}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}