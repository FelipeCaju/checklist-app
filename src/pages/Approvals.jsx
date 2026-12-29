import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import useCurrentUser from '@/hooks/useCurrentUser';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import StatusBadge from '@/components/StatusBadge';
import { Link } from 'react-router-dom';
import { itemProgress } from '@/lib/checklist';

export default function Approvals() {
  const { user } = useCurrentUser();
  const { data: execs = [] } = useQuery({
    queryKey: ['approvals'],
    queryFn: () => base44.entities.Execution.filter({ status: 'aguardando_aprovacao' }, '-submitted_at', 200),
  });
  const list = execs.filter((e) => e.executor_id !== user?.id);

  return (
    <div>
      <PageHeader title="Aprovações" subtitle="Execuções aguardando sua decisão" />
      {list.length === 0 ? (
        <EmptyState title="Nada aguardando aprovação" />
      ) : (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {list.map((e) => {
            const nc = (e.items || []).filter((i) => i.status === 'nao_conforme').length;
            return (
              <Link key={e.id} to={`/execucao/${e.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50">
                <div>
                  <p className="font-medium text-slate-900">{e.template_name}</p>
                  <p className="text-sm text-slate-500">
                    {e.location_name} · {e.executor_name} · {itemProgress(e.items).percent}%
                    {nc > 0 && <span className="text-red-600"> · {nc} não conforme(s)</span>}
                  </p>
                </div>
                <StatusBadge status={e.status} />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}