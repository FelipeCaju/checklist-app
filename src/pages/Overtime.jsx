import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import useCurrentUser from '@/hooks/useCurrentUser';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import StatusBadge from '@/components/StatusBadge';
import { Link } from 'react-router-dom';

export default function Overtime() {
  const { user } = useCurrentUser();
  const { data: execs = [] } = useQuery({
    queryKey: ['overtime-executions'],
    queryFn: () => base44.entities.Execution.list('-finished_at', 200),
  });

  const overtime = execs.filter((e) => e.overtime_minutes > 0 && e.finished_at);

  return (
    <div>
      <PageHeader title="Tempo Excedido" subtitle="Execuções que terminaram após o horário final previsto" />
      {overtime.length === 0 ? (
        <EmptyState title="Nenhuma execução com tempo excedido" description="Todas as execuções foram finalizadas dentro do horário previsto." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Funcionário</th>
                <th className="px-5 py-3">Execução</th>
                <th className="px-5 py-3">Local</th>
                <th className="px-5 py-3">Horário final previsto</th>
                <th className="px-5 py-3">Horário final real</th>
                <th className="px-5 py-3">Excedido</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overtime.map((e) => {
                const predictedEnd = e.scheduled_date && e.end_time
                  ? new Date(`${e.scheduled_date}T${e.end_time}:00`).toLocaleString('pt-BR')
                  : '—';
                const realEnd = e.finished_at ? new Date(e.finished_at).toLocaleString('pt-BR') : '—';
                return (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-slate-900">{e.executor_name || '—'}</td>
                    <td className="px-5 py-3">
                      <Link to={`/execucao/${e.id}`} className="font-medium text-slate-900 hover:underline">{e.template_name}</Link>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{e.location_name || '—'}</td>
                    <td className="px-5 py-3 text-slate-600">{predictedEnd}</td>
                    <td className="px-5 py-3 text-slate-600">{realEnd}</td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">+{e.overtime_minutes} min</span>
                    </td>
                    <td className="px-5 py-3"><StatusBadge status={e.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}