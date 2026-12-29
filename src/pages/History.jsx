import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';

export default function History() {
  const { data: logs = [] } = useQuery({
    queryKey: ['audit'],
    queryFn: () => base44.entities.AuditLog.list('-created_date', 200),
  });

  return (
    <div>
      <PageHeader title="Histórico e auditoria" subtitle="Registro imutável das ações do sistema" />
      {logs.length === 0 ? (
        <EmptyState title="Nenhum registro ainda" />
      ) : (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {logs.map((l) => (
            <div key={l.id} className="px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium">{l.action}</span>
                <span className="text-sm text-slate-900">{l.user_name}</span>
                <span className="text-xs text-slate-400">{new Date(l.created_date).toLocaleString('pt-BR')}</span>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {l.entity_type} {l.details && `· ${l.details}`}
                {l.latitude != null && ` · ${l.latitude.toFixed(5)}, ${l.longitude?.toFixed(5)}`}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}