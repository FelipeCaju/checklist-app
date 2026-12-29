import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import useCurrentUser from '@/hooks/useCurrentUser';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import StatusBadge from '@/components/StatusBadge';
import ProgressBar from '@/components/ProgressBar';
import { Link } from 'react-router-dom';
import { MapPin, Calendar } from 'lucide-react';
import { itemProgress } from '@/lib/checklist';
import PullToRefresh from '@/components/PullToRefresh';

const groups = [
  ['Aguardando correção', (e) => e.status === 'correcao_solicitada'],
  ['Em andamento', (e) => e.status === 'em_execucao'],
  ['Pendentes', (e) => e.status === 'disponivel'],
  ['Aguardando aprovação', (e) => e.status === 'aguardando_aprovacao'],
  ['Concluídos', (e) => ['aprovado', 'reprovado'].includes(e.status)],
];

export default function MyChecklists() {
  const { user } = useCurrentUser();
  const qc = useQueryClient();

  const { data: byId = [], isLoading: l1 } = useQuery({
    queryKey: ['my-executions-id', user?.id],
    queryFn: () => base44.entities.Execution.filter({ executor_id: user.id }, '-created_date', 200),
    enabled: !!user?.id,
  });
  const { data: byEmail = [], isLoading: l2 } = useQuery({
    queryKey: ['my-executions-email', user?.email],
    queryFn: () => base44.entities.Execution.filter({ executor_email: user.email }, '-created_date', 200),
    enabled: !!user?.email,
  });

  const seen = new Set();
  const execs = [...byId, ...byEmail].filter((e) => {
    if (seen.has(e.id)) return false;
    seen.add(e.id);
    return true;
  }).sort((a, b) => new Date(b.created_date) - new Date(a.created_date));

  return (
    <div>
      <PullToRefresh onRefresh={async () => { await qc.invalidateQueries({ queryKey: ['my-executions-id', user?.id] }); await qc.invalidateQueries({ queryKey: ['my-executions-email', user?.email] }); }}>
      <PageHeader title="Meus checklists" subtitle="Atividades atribuídas a você" />
      {(l1 || l2) ? <p className="text-slate-400">Carregando...</p> : execs.length === 0 ? (
        <EmptyState title="Nenhum checklist atribuído" description="Quando um gerente criar uma execução para você, ela aparece aqui." />
      ) : (
        <div className="space-y-10">
          {groups.map(([label, fn]) => {
            const list = execs.filter(fn);
            if (list.length === 0) return null;
            return (
              <section key={label}>
                <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-slate-400">{label} ({list.length})</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {list.map((e) => {
                    const p = itemProgress(e.items);
                    return (
                      <Link key={e.id} to={`/executar/${e.id}`} className="rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-medium text-slate-900">{e.template_name}</p>
                          <StatusBadge status={e.status} />
                        </div>
                        <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500"><MapPin className="w-3.5 h-3.5" />{e.location_name || 'Sem local'}</p>
                        {e.scheduled_date && <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><Calendar className="w-3.5 h-3.5" />{new Date(e.scheduled_date + 'T00:00:00').toLocaleDateString('pt-BR')} {e.due_at && `até ${e.due_at}`}</p>}
                        <div className="mt-4"><ProgressBar {...p} /></div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
      </PullToRefresh>
    </div>
  );
}