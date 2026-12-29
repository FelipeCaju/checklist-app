import React, { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Plus, Ban, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import NewExecutionDialog from '@/components/executions/NewExecutionDialog';
import EditExecutionDialog from '@/components/executions/EditExecutionDialog';
import ExecutionsFilters from '@/components/executions/ExecutionsFilters';
import { itemProgress, canManage, isDiretor, isPlatformAdmin, logAudit } from '@/lib/checklist';
import useCurrentUser from '@/hooks/useCurrentUser';
import { useToast } from '@/components/ui/use-toast';
import ConfirmDialog from '@/components/ConfirmDialog';

const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export default function Executions() {
  const qc = useQueryClient();
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filters, setFilters] = useState({ month: currentMonth() });
  const [confirmDialog, setConfirmDialog] = useState({ open: false, action: null, execution: null });
  const orgId = user?.organization_id;

  const { data: execs = [] } = useQuery({
    queryKey: ['executions', orgId],
    queryFn: () => isPlatformAdmin(user)
      ? base44.entities.Execution.list('-created_date', 500)
      : base44.entities.Execution.filter({ organization_id: orgId }, '-created_date', 500),
    enabled: isPlatformAdmin(user) || !!orgId,
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['locations', orgId],
    queryFn: () => base44.entities.Location.filter({ organization_id: orgId }),
    enabled: !!orgId,
  });

  const { data: funcionarios = [] } = useQuery({
    queryKey: ['funcionarios', orgId],
    queryFn: () => base44.entities.Funcionario.filter({ organization_id: orgId, active: true }),
    enabled: !!orgId,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list('-created_date', 500),
  });

  const ownerName = useMemo(() => {
    const map = {};
    users.forEach((u) => { map[u.id] = u.full_name || u.email; });
    return map;
  }, [users]);

  const filtered = execs.filter((e) => {
    if (filters.month) {
      const eMonth = e.scheduled_date ? e.scheduled_date.slice(0, 7) : null;
      if (eMonth !== filters.month) return false;
    }
    if (filters.status && e.status !== filters.status) return false;
    if (filters.executor_id && e.executor_id !== filters.executor_id) return false;
    if (filters.location_id && e.location_id !== filters.location_id) return false;
    return true;
  });

  const handleConfirmAction = async (reason) => {
    const { action, execution: e } = confirmDialog;
    setConfirmDialog({ open: false, action: null, execution: null });
    if (action === 'cancel') {
      await base44.entities.Execution.update(e.id, { status: 'cancelado' });
      await logAudit(user, 'Execution', e.id, 'execucao_cancelada', reason ? `${e.template_name} — Motivo: ${reason}` : e.template_name);
      qc.invalidateQueries({ queryKey: ['executions'] });
      toast({ title: 'Execução cancelada' });
    } else if (action === 'delete') {
      await base44.entities.Execution.delete(e.id);
      await logAudit(user, 'Execution', e.id, 'execucao_excluida', `${e.template_name} — Motivo: ${reason}`);
      qc.invalidateQueries({ queryKey: ['executions'] });
      toast({ title: 'Execução excluída' });
    }
  };

  return (
    <div>
      <PageHeader title="Execuções" subtitle="Atividades atribuídas aos funcionários">
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-1.5" />Nova execução</Button>
      </PageHeader>

      <ExecutionsFilters filters={filters} setFilters={setFilters} locations={locations} funcionarios={funcionarios} />

      {filtered.length === 0 ? (
        <EmptyState title={execs.length === 0 ? "Nenhuma execução criada" : "Nenhuma execução para os filtros selecionados"} description={execs.length === 0 ? "Escolha um modelo publicado, um local, o funcionário e o aprovador." : "Ajuste ou limpe os filtros para ver mais execuções."} />
      ) : (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {filtered.map((e) => {
            const p = itemProgress(e.items);
            const canManageThis = canManage(user) && (isDiretor(user) || e.created_by_id === user?.id);
            const creator = ownerName[e.created_by_id];
            return (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <Link to={`/execucao/${e.id}`} className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900">{e.template_name}</p>
                  <p className="text-sm text-slate-500">
                    {e.location_name} · Funcionário: {e.executor_name || '—'} · Aprovador: {e.approver_name || '—'}
                    {e.scheduled_date && ` · ${new Date(e.scheduled_date + 'T00:00:00').toLocaleDateString('pt-BR')}`}
                  </p>
                  {creator && <p className="text-xs text-slate-400 mt-0.5">Criado por: {creator}</p>}
                </Link>
                <div className="flex items-center gap-1 sm:gap-3">
                  <span className="text-sm text-slate-400">{p.percent}%</span>
                  <StatusBadge status={e.status} />
                  {canManageThis && p.percent === 0 && e.status === 'disponivel' && (
                    <Button variant="ghost" size="sm" onClick={() => setEditing(e)} className="px-2 sm:px-3"><Pencil className="w-4 h-4 sm:mr-1.5" /><span className="hidden sm:inline">Editar</span></Button>
                  )}
                  {canManageThis && e.status !== 'cancelado' && (
                    <Button variant="ghost" size="sm" onClick={() => setConfirmDialog({ open: true, action: 'cancel', execution: e })} className="px-2 sm:px-3"><Ban className="w-4 h-4 sm:mr-1.5 text-red-500" /><span className="hidden sm:inline">Cancelar</span></Button>
                  )}
                  {canManageThis && (
                    <Button variant="ghost" size="sm" onClick={() => setConfirmDialog({ open: true, action: 'delete', execution: e })} className="px-2 sm:px-3"><Trash2 className="w-4 h-4 sm:mr-1.5 text-red-500" /><span className="hidden sm:inline">Excluir</span></Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <NewExecutionDialog open={open} onOpenChange={setOpen} onCreated={() => qc.invalidateQueries({ queryKey: ['executions'] })} />
      <EditExecutionDialog execution={editing} open={!!editing} onOpenChange={(v) => !v && setEditing(null)} onSaved={() => qc.invalidateQueries({ queryKey: ['executions'] })} />
      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(v) => !v && setConfirmDialog({ open: false, action: null, execution: null })}
        title={confirmDialog.action === 'delete' ? 'Excluir execução' : 'Cancelar execução'}
        description={
          confirmDialog.execution
            ? confirmDialog.action === 'delete'
              ? `Excluir definitivamente "${confirmDialog.execution.template_name}"?${confirmDialog.execution.recurrence_id ? ' Apenas esta execução será excluída; as demais da recorrência permanecem.' : ''} Esta ação não pode ser desfeita.`
              : `Cancelar "${confirmDialog.execution.template_name}"? O funcionário não poderá iniciá-la.${confirmDialog.execution.recurrence_id ? ' Apenas esta execução será cancelada; as demais da recorrência permanecem.' : ''}`
            : ''
        }
        destructive
        requireReason={confirmDialog.action === 'delete' || (confirmDialog.action === 'cancel' && confirmDialog.execution?.status !== 'disponivel')}
        confirmLabel={confirmDialog.action === 'delete' ? 'Excluir' : 'Cancelar execução'}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
