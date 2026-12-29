import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Building2, Clock, CheckCircle2, AlertCircle, DollarSign, Eye, Search } from 'lucide-react';

const formatCurrency = (cents) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'ativa', label: 'Ativa' },
  { value: 'teste', label: 'Em teste' },
  { value: 'atrasada', label: 'Atrasada' },
  { value: 'inadimplente', label: 'Inadimplente' },
  { value: 'bloqueada', label: 'Bloqueada' },
  { value: 'suspensa', label: 'Suspensa' },
  { value: 'cancelada', label: 'Cancelada' },
  { value: 'expirada', label: 'Expirada' },
];

const PLAN_OPTIONS = [
  { value: '', label: 'Todos os planos' },
  { value: 'mensal', label: 'Mensal' },
  { value: 'anual', label: 'Anual' },
];

function StatCard({ label, value, icon: Icon, color = 'text-slate-900' }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-wider text-slate-400">{label}</p>
        <Icon className="w-4 h-4 text-slate-400" />
      </div>
      <p className={`mt-2 text-3xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}

export default function SuperAdminDashboard() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ name: '', status: '', plan: '', city: '' });

  const { data: orgs = [] } = useQuery({
    queryKey: ['sa-organizations'],
    queryFn: () => base44.entities.Organization.list('-created_date', 500),
  });
  const { data: subs = [] } = useQuery({
    queryKey: ['sa-subs'],
    queryFn: () => base44.entities.Subscription.list('-created_date', 500),
  });

  const filteredOrgs = useMemo(() => {
    return orgs.filter((org) => {
      if (filters.name && !org.name?.toLowerCase().includes(filters.name.toLowerCase())) return false;
      if (filters.status && org.subscription_status !== filters.status) return false;
      if (filters.plan && org.plan !== filters.plan) return false;
      if (filters.city && !org.city?.toLowerCase().includes(filters.city.toLowerCase())) return false;
      return true;
    });
  }, [orgs, filters]);

  const filteredOrgIds = useMemo(() => new Set(filteredOrgs.map(o => o.id)), [filteredOrgs]);
  const filteredSubs = useMemo(() => subs.filter(s => filteredOrgIds.has(s.organization_id)), [subs, filteredOrgIds]);

  const stats = {
    total: filteredOrgs.length,
    active: filteredOrgs.filter(o => o.subscription_status === 'ativa').length,
    trial: filteredOrgs.filter(o => o.subscription_status === 'teste').length,
    delinquent: filteredOrgs.filter(o => ['atrasada', 'inadimplente'].includes(o.subscription_status)).length,
    mrr: filteredSubs.filter(s => s.status === 'paga').reduce((sum, s) => sum + (s.plan === 'anual' ? (s.amount || 0) / 12 : (s.amount || 0)), 0),
    arr: filteredSubs.filter(s => s.status === 'paga').reduce((sum, s) => sum + (s.plan === 'anual' ? (s.amount || 0) : (s.amount || 0) * 12), 0),
  };

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Visão geral da plataforma CheckPoint Pro" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3 mb-6">
        <div className="relative col-span-2 sm:col-span-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Nome da empresa"
            value={filters.name}
            onChange={(e) => setFilters(f => ({ ...f, name: e.target.value }))}
            className="pl-8"
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value} className="bg-popover text-popover-foreground">{o.label}</option>)}
        </select>
        <select
          value={filters.plan}
          onChange={(e) => setFilters(f => ({ ...f, plan: e.target.value }))}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {PLAN_OPTIONS.map(o => <option key={o.value} value={o.value} className="bg-popover text-popover-foreground">{o.label}</option>)}
        </select>
        <Input
          placeholder="Cidade"
          value={filters.city}
          onChange={(e) => setFilters(f => ({ ...f, city: e.target.value }))}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 mb-6">
        <StatCard label="Empresas" value={stats.total} icon={Building2} />
        <StatCard label="Ativas" value={stats.active} icon={CheckCircle2} color="text-emerald-600" />
        <StatCard label="Em teste" value={stats.trial} icon={Clock} color="text-blue-600" />
        <StatCard label="Inadimplentes" value={stats.delinquent} icon={AlertCircle} color="text-amber-600" />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <DollarSign className="w-4 h-4 text-slate-400" />
          <p className="text-xs uppercase tracking-wider text-slate-400">Receita recorrente</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 sm:gap-12">
          <div className="sm:border-r sm:border-slate-100 sm:pr-12">
            <p className="text-3xl font-semibold text-emerald-600">{formatCurrency(stats.mrr)}</p>
            <p className="text-xs text-slate-400 mt-1">MRR (mensal)</p>
          </div>
          <div>
            <p className="text-3xl font-semibold text-emerald-600">{formatCurrency(stats.arr)}</p>
            <p className="text-xs text-slate-400 mt-1">ARR (anual)</p>
          </div>
        </div>
      </div>
      <div>
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {filteredOrgs.slice(0, 20).map((org) => (
            <div key={org.id} className="flex items-center justify-between px-5 py-3">
              <div className="min-w-0">
                <p className="font-medium text-slate-900 truncate">{org.name}</p>
                <p className="text-sm text-slate-500 truncate">{org.email || 'Sem e-mail'} · {org.city || '-'}/{org.state || '-'}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <p className="text-xs text-slate-400 hidden sm:block">{new Date(org.created_date).toLocaleDateString('pt-BR')}</p>
                <Button size="sm" variant="outline" onClick={() => navigate(`/admin/empresas/${org.id}`)}>
                  <Eye className="w-4 h-4 sm:mr-1.5" />
                  <span className="hidden sm:inline">Detalhes</span>
                </Button>
              </div>
            </div>
          ))}
          {filteredOrgs.length === 0 && <p className="px-5 py-8 text-center text-sm text-slate-400">Nenhuma empresa encontrada</p>}
        </div>
      </div>
    </div>
  );
}
