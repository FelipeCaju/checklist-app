import React, { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Link } from 'react-router-dom';
import { itemProgress, canManage, isPlatformAdmin } from '@/lib/checklist';
import PullToRefresh from '@/components/PullToRefresh';
import useCurrentUser from '@/hooks/useCurrentUser';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

const cards = [
  ['Total de execuções', (e) => e.length],
  ['Disponíveis', (e) => e.filter((x) => x.status === 'disponivel').length],
  ['Em andamento', (e) => e.filter((x) => x.status === 'em_execucao').length],
  ['Aguardando aprovação', (e) => e.filter((x) => x.status === 'aguardando_aprovacao').length],
  ['Aprovadas', (e) => e.filter((x) => x.status === 'aprovado').length],
  ['Reprovadas', (e) => e.filter((x) => x.status === 'reprovado').length],
  ['Correção solicitada', (e) => e.filter((x) => x.status === 'correcao_solicitada').length],
];

export default function Dashboard() {
  const qc = useQueryClient();
  const { user } = useCurrentUser();
  const isAdmin = isPlatformAdmin(user);
  const isManager = canManage(user);
  const isGerente = canManage(user) && !isAdmin;

  const [filters, setFilters] = useState({ funcionario: '', cliente: '', local: '', startDate: '', endDate: '' });

  const orgId = user?.organization_id;

  const { data: execs = [], isLoading } = useQuery({
    queryKey: ['executions', isAdmin ? 'all' : isManager ? orgId : 'mine', user?.email],
    queryFn: () => {
      if (isAdmin) return base44.entities.Execution.list('-created_date', 200);
      if (isManager) return base44.entities.Execution.filter({ organization_id: orgId }, '-created_date', 200);
      return base44.entities.Execution.filter({ executor_email: user.email }, '-created_date', 200);
    },
    enabled: isAdmin || (isManager ? !!orgId : !!user?.email),
  });

  const { data: funcionarios = [] } = useQuery({
    queryKey: ['funcionarios', orgId],
    queryFn: () => base44.entities.Funcionario.filter({ organization_id: orgId, active: true }, '-created_date', 200),
    enabled: isGerente && !!orgId,
  });
  const { data: locations = [] } = useQuery({
    queryKey: ['locations', orgId],
    queryFn: () => base44.entities.Location.filter({ organization_id: orgId, active: true }, '-created_date', 200),
    enabled: isGerente && !!orgId,
  });
  const { data: clientes = [] } = useQuery({
    queryKey: ['clientes', orgId],
    queryFn: () => base44.entities.Cliente.filter({ organization_id: orgId, active: true }, '-created_date', 200),
    enabled: isGerente && !!orgId,
  });

  const filteredExecs = useMemo(() => {
    let result = execs;
    if (isGerente) {
      if (filters.funcionario) {
        result = result.filter((e) => e.executor_email === filters.funcionario);
      }
      if (filters.local) {
        result = result.filter((e) => e.location_id === filters.local);
      }
      if (filters.cliente) {
        const locIds = locations.filter((l) => l.client === filters.cliente).map((l) => l.id);
        result = result.filter((e) => locIds.includes(e.location_id));
      }
    }
    if (filters.startDate) {
      result = result.filter((e) => (e.scheduled_date || '').slice(0, 10) >= filters.startDate);
    }
    if (filters.endDate) {
      result = result.filter((e) => (e.scheduled_date || '').slice(0, 10) <= filters.endDate);
    }
    return result;
  }, [execs, filters, isGerente, locations]);

  const finished = filteredExecs.filter((e) => ['aprovado', 'reprovado'].includes(e.status));
  const approvalRate = finished.length ? Math.round((finished.filter((e) => e.status === 'aprovado').length / finished.length) * 100) : 0;
  const nonConformities = filteredExecs.reduce((acc, e) => acc + (e.items || []).filter((i) => i.status === 'nao_conforme').length, 0);
  const photos = filteredExecs.reduce((acc, e) => acc + (e.items || []).reduce((a, i) => a + (i.photos || []).length, 0), 0);

  return (
    <div>
      <PullToRefresh onRefresh={async () => { await qc.invalidateQueries({ queryKey: ['executions'] }); }}>
      <PageHeader title="Dashboard" subtitle="Indicadores das execuções de checklist" />

      {isGerente && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1 block">Funcionário</label>
            <Select value={filters.funcionario || 'all'} onValueChange={(v) => setFilters((f) => ({ ...f, funcionario: v === 'all' ? '' : v }))}>
              <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {funcionarios.map((f) => (
                  <SelectItem key={f.id} value={f.email}>{f.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1 block">Cliente</label>
            <Select value={filters.cliente || 'all'} onValueChange={(v) => setFilters((f) => ({ ...f, cliente: v === 'all' ? '' : v }))}>
              <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {clientes.map((c) => (
                  <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1 block">Local</label>
            <Select value={filters.local || 'all'} onValueChange={(v) => setFilters((f) => ({ ...f, local: v === 'all' ? '' : v }))}>
              <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {locations.map((l) => (
                  <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="text-slate-400">Carregando...</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map(([label, fn]) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs uppercase tracking-wider text-slate-400">{label}</p>
                <p className="mt-2 text-3xl font-semibold text-slate-900">{fn(filteredExecs)}</p>
              </div>
            ))}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Taxa de aprovação</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{approvalRate}%</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Itens não conformes</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{nonConformities}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Fotos enviadas</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{photos}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Fora do raio</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{filteredExecs.filter((e) => e.out_of_radius).length}</p>
            </div>
          </div>

          <div className="mt-12 mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-lg font-medium">Últimas execuções</h2>
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-500 block">Data inicial</label>
                <Input type="date" value={filters.startDate} onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))} className="w-40" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-500 block">Data final</label>
                <Input type="date" value={filters.endDate} onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))} className="w-40" />
              </div>
              {(filters.startDate || filters.endDate) && (
                <Button variant="outline" size="sm" onClick={() => setFilters((f) => ({ ...f, startDate: '', endDate: '' }))}>
                  <X className="w-4 h-4 mr-1.5" />Limpar
                </Button>
              )}
            </div>
          </div>
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {filteredExecs.slice(0, 10).map((e) => {
              const p = itemProgress(e.items);
              return (
                <Link key={e.id} to={`/execucao/${e.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">{e.template_name}</p>
                    <p className="text-sm text-slate-500">
                      {e.location_name} · Funcionário: {e.executor_name || '—'} · Aprovador: {e.approver_name || '—'}
                      {e.scheduled_date && ` · ${new Date(e.scheduled_date + 'T00:00:00').toLocaleDateString('pt-BR')}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-slate-400">{p.percent}%</span>
                    <StatusBadge status={e.status} />
                  </div>
                </Link>
              );
            })}
            {filteredExecs.length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-500">Nenhuma execução para o período selecionado.</p>}
          </div>
        </>
      )}
      </PullToRefresh>
    </div>
  );
}
