import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import useCurrentUser from '@/hooks/useCurrentUser';
import 'leaflet/dist/leaflet.css';

const STATUS_COLOR = {
  aprovado: '#10b981',
  aguardando_aprovacao: '#f59e0b',
  reprovado: '#ef4444',
  em_execucao: '#3b82f6',
  disponivel: '#94a3b8',
  correcao_solicitada: '#f97316',
  cancelado: '#64748b',
};

const STATUS_LABEL = {
  aprovado: 'Aprovado',
  aguardando_aprovacao: 'Aguardando aprovação',
  reprovado: 'Reprovado',
  em_execucao: 'Em execução',
  disponivel: 'Disponível',
  correcao_solicitada: 'Correção solicitada',
  cancelado: 'Cancelado',
};

export default function Tracking() {
  const { user } = useCurrentUser();
  const orgId = user?.organization_id;
  const [funcionarioId, setFuncionarioId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const { data: funcionarios = [] } = useQuery({
    queryKey: ['funcionarios', orgId],
    queryFn: () => base44.entities.Funcionario.filter({ active: true, organization_id: orgId }, 'name', 500),
    enabled: !!orgId,
  });

  // Busca a organização e o plano para verificar se o rastreamento está disponível
  const { data: org } = useQuery({
    queryKey: ['organization', orgId],
    queryFn: () => base44.entities.Organization.get(orgId),
    enabled: !!orgId,
  });
  const planId = org?.plan_id;
  const { data: plan } = useQuery({
    queryKey: ['plan', planId],
    queryFn: () => base44.entities.Plan.get(planId),
    enabled: !!planId,
  });
  const canUseTracking = plan?.features?.can_use_tracking === true;

  const selectedFunc = funcionarios.find((f) => f.id === funcionarioId);

  const { data: executions = [], isLoading } = useQuery({
    queryKey: ['tracking-executions', orgId],
    queryFn: () => base44.entities.Execution.filter({ organization_id: orgId }, '-scheduled_date', 500),
    enabled: !!orgId,
  });

  const filtered = useMemo(() => {
    let list = executions;
    if (funcionarioId) {
      const f = funcionarios.find((x) => x.id === funcionarioId);
      list = list.filter((e) =>
        e.executor_id === f?.user_id ||
        e.executor_email === f?.email ||
        e.executor_name === f?.name
      );
    }
    if (startDate) {
      list = list.filter((e) => (e.scheduled_date || '').slice(0, 10) >= startDate);
    }
    if (endDate) {
      list = list.filter((e) => (e.scheduled_date || '').slice(0, 10) <= endDate);
    }
    if (statusFilter) {
      list = list.filter((e) => e.status === statusFilter);
    }
    return list.filter((e) => e.start_latitude != null && e.start_longitude != null);
  }, [executions, funcionarioId, funcionarios, startDate, endDate, statusFilter]);

  const stats = useMemo(() => ({
    aprovado: filtered.filter((e) => e.status === 'aprovado').length,
    aguardando: filtered.filter((e) => e.status === 'aguardando_aprovacao').length,
    reprovado: filtered.filter((e) => e.status === 'reprovado').length,
    total: filtered.length,
  }), [filtered]);

  if (!canUseTracking && plan !== undefined) {
    return (
      <div>
        <PageHeader title="Rastreamento" subtitle="Acompanhe o trajeto dos funcionários no mapa" />
        <EmptyState title="Recurso não disponível" description="O rastreamento no mapa não está incluído no plano atual da sua empresa. Entre em contato para contratar este recurso." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Rastreamento" subtitle="Acompanhe no mapa onde o funcionário realizou as execuções" />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <div className="space-y-1">
          <Label>Funcionário</Label>
          <Select value={funcionarioId} onValueChange={setFuncionarioId}>
            <SelectTrigger><SelectValue placeholder="Selecione o funcionário" /></SelectTrigger>
            <SelectContent>
              {funcionarios.map((f) => (
                <SelectItem key={f.id} value={f.id}>{f.name}{f.position ? ` · ${f.position}` : ''}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Status</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger><SelectValue placeholder="Todos os status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Todos</SelectItem>
              <SelectItem value="aprovado">Aprovado</SelectItem>
              <SelectItem value="aguardando_aprovacao">Aguardando aprovação</SelectItem>
              <SelectItem value="reprovado">Reprovado</SelectItem>
              <SelectItem value="em_execucao">Em execução</SelectItem>
              <SelectItem value="disponivel">Disponível</SelectItem>
              <SelectItem value="correcao_solicitada">Correção solicitada</SelectItem>
              <SelectItem value="cancelado">Cancelado</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Data inicial</Label>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>Data final</Label>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>

      {!funcionarioId ? (
        <EmptyState title="Selecione um funcionário" description="Escolha um funcionário e um período para ver as execuções no mapa." />
      ) : isLoading ? (
        <p className="text-slate-400">Carregando...</p>
      ) : filtered.length === 0 ? (
        <EmptyState title="Nenhuma execução com localização" description="Não há execuções finalizadas com coordenadas de GPS no período selecionado." />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-4 mb-4">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-xs text-slate-400">Total</p>
              <p className="text-xl font-semibold">{stats.total}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-xs text-emerald-700">Aprovados</p>
              <p className="text-xl font-semibold text-emerald-600">{stats.aprovado}</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs text-amber-700">Aguardando</p>
              <p className="text-xl font-semibold text-amber-600">{stats.aguardando}</p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50 p-3">
              <p className="text-xs text-red-700">Reprovados</p>
              <p className="text-xl font-semibold text-red-600">{stats.reprovado}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 overflow-hidden">
            <MapContainer
              center={[filtered[0].start_latitude, filtered[0].start_longitude]}
              zoom={12}
              style={{ height: '500px', width: '100%' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap'
              />
              {filtered.map((e) => (
                <CircleMarker
                  key={e.id}
                  center={[e.start_latitude, e.start_longitude]}
                  radius={10}
                  pathOptions={{
                    color: STATUS_COLOR[e.status] || STATUS_COLOR.disponivel,
                    fillColor: STATUS_COLOR[e.status] || STATUS_COLOR.disponivel,
                    fillOpacity: 0.8,
                  }}
                >
                  <Popup>
                    <div className="text-sm">
                      <p className="font-medium">{e.template_name}</p>
                      <p className="text-slate-600">{e.location_name || 'Sem local'}</p>
                      <p className="text-slate-500">Data: {new Date(e.scheduled_date).toLocaleDateString('pt-BR')}</p>
                      <p className="text-slate-500">Status: {STATUS_LABEL[e.status] || e.status}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>

          <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {filtered.map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div>
                  <p className="font-medium text-slate-900 text-sm">{e.template_name}</p>
                  <p className="text-xs text-slate-500">{e.location_name || 'Sem local'} · {new Date(e.scheduled_date).toLocaleDateString('pt-BR')}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: STATUS_COLOR[e.status] || STATUS_COLOR.disponivel }} />
                  {STATUS_LABEL[e.status] || e.status}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}