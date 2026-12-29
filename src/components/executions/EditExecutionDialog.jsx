import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/use-toast';
import useCurrentUser from '@/hooks/useCurrentUser';
import useApprovers from '@/hooks/useApprovers';
import { logAudit } from '@/lib/checklist';
import { todayDateString } from '@/lib/recurrence';
import WeekdaySelector from './WeekdaySelector';

export default function EditExecutionDialog({ execution, open, onOpenChange, onSaved }) {
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [scopeAction, setScopeAction] = useState(null);

  const orgId = user?.organization_id;
  const todayStr = todayDateString();
  const selectedDateTime = form.scheduled_date && form.start_time ? new Date(`${form.scheduled_date}T${form.start_time}`) : null;
  const isPast = selectedDateTime && selectedDateTime <= new Date();

  const { data: locations = [] } = useQuery({
    queryKey: ['locations', orgId],
    queryFn: () => base44.entities.Location.filter({ active: true, organization_id: orgId }, 'name', 200),
    enabled: !!orgId,
  });
  const { data: funcionarios = [] } = useQuery({
    queryKey: ['funcionarios', orgId],
    queryFn: () => base44.entities.Funcionario.filter({ active: true, organization_id: orgId }, 'name', 200),
    enabled: !!orgId,
  });
  const approvers = useApprovers();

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
  const canUseRecurrence = (!!planId && !plan) || plan?.features?.can_use_recurrence === true;

  useEffect(() => {
    if (execution) {
      const rc = execution.recurrence_config || {};
      setForm({
        location_id: execution.location_id,
        funcionario_id: funcionarios.find((f) => f.email === execution.executor_email || f.name === execution.executor_name)?.id,
        approver_id: execution.approver_id,
        scheduled_date: execution.scheduled_date,
        start_time: execution.start_time || execution.due_at,
        end_time: execution.end_time || execution.due_at,
        priority: execution.priority || 'media',
        instructions: execution.instructions || '',
        repeat: !!execution.recurrence_id || !!execution.routine_id,
        period: rc.period || 'semanal',
        weekdays: rc.weekdays || [],
        custom_days: rc.custom_days,
        occurrences: rc.occurrences,
      });
    }
  }, [execution, funcionarios]);

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));

  const buildItemSnapshots = () =>
    (execution.items || []).map((it, i) => ({
      description_snapshot: it.description_snapshot,
      instructions_snapshot: it.instructions_snapshot,
      response_type_snapshot: it.response_type_snapshot,
      order_number: i + 1,
      required: it.required,
      photo_required: it.photo_required,
      observation_required: it.observation_required,
      location_required: it.location_required,
      allows_not_applicable: it.allows_not_applicable,
      minimum_value: it.minimum_value,
      maximum_value: it.maximum_value,
      status: 'pendente',
      photos: [],
    }));

  const deleteLegacyFutureExecutions = async (recurrenceId) => {
    if (!recurrenceId) return;
    const futureExecs = await base44.entities.Execution.filter({ recurrence_id: recurrenceId, status: 'disponivel' });
    for (const fe of futureExecs) {
      if (fe.id !== execution.id) {
        await base44.entities.Execution.delete(fe.id);
      }
    }
  };

  const finishSave = () => {
    setSaving(false);
    onOpenChange(false);
    onSaved?.();
  };

  const buildBaseUpdate = () => {
    const location = locations.find((l) => l.id === form.location_id);
    const funcionario = funcionarios.find((f) => f.id === form.funcionario_id);
    const approver = approvers.find((u) => u.id === form.approver_id);

    return {
      location_id: location?.id,
      location_name: location?.name,
      location_address: [location?.address, location?.city, location?.state].filter(Boolean).join(', '),
      executor_id: funcionario?.user_id,
      executor_name: funcionario?.name,
      executor_email: funcionario?.email,
      approver_id: approver?.id,
      approver_name: approver?.full_name || approver?.email,
      scheduled_date: form.scheduled_date,
      start_time: form.start_time,
      end_time: form.end_time,
      due_at: form.end_time || form.start_time,
      priority: form.priority,
      instructions: form.instructions,
    };
  };

  const buildRecurrenceConfig = () => ({
    period: form.period,
    custom_days: form.period === 'custom' ? Number(form.custom_days) : undefined,
    occurrences: Number(form.occurrences) || 0,
    weekdays: form.weekdays || [],
  });

  const buildRoutineUpdate = (baseUpdate, recurrenceConfig) => ({
    organization_id: execution.organization_id,
    organization_name: execution.organization_name,
    template_id: execution.template_id,
    template_name: execution.template_name,
    template_version: execution.template_version,
    requires_approval: execution.requires_approval,
    requires_start_location: execution.requires_start_location,
    location_id: baseUpdate.location_id,
    location_name: baseUpdate.location_name,
    location_address: baseUpdate.location_address,
    executor_id: baseUpdate.executor_id,
    executor_name: baseUpdate.executor_name,
    executor_email: baseUpdate.executor_email,
    approver_id: baseUpdate.approver_id,
    approver_name: baseUpdate.approver_name,
    start_date: form.scheduled_date,
    start_time: baseUpdate.start_time,
    end_time: baseUpdate.end_time,
    due_at: baseUpdate.due_at,
    period: recurrenceConfig.period,
    custom_days: recurrenceConfig.custom_days,
    occurrences: recurrenceConfig.occurrences,
    weekdays: recurrenceConfig.weekdays,
    priority: baseUpdate.priority,
    instructions: baseUpdate.instructions,
    active: true,
    items: buildItemSnapshots(),
  });

  const validateRecurrence = () => {
    if (!form.repeat || !canUseRecurrence) return true;
    if (form.period === 'custom' && !form.custom_days) return false;
    if (form.period !== 'custom' && (!form.weekdays || form.weekdays.length === 0)) return false;
    return true;
  };

  const save = async () => {
    setSaving(true);
    if (!validateRecurrence()) {
      toast({ title: 'Configuração de recorrência incompleta', description: 'Informe os dias da semana ou o intervalo personalizado.', variant: 'destructive' });
      setSaving(false);
      return;
    }

    const baseUpdate = buildBaseUpdate();
    const willRepeat = form.repeat && canUseRecurrence;
    const recurrenceConfig = willRepeat ? buildRecurrenceConfig() : null;

    if (execution.routine_id) {
      setScopeAction({
        baseUpdate: {
          ...baseUpdate,
          recurrence_id: willRepeat ? execution.routine_id : null,
          routine_id: willRepeat ? execution.routine_id : null,
          recurrence_config: recurrenceConfig,
        },
        routineUpdate: willRepeat ? buildRoutineUpdate(baseUpdate, recurrenceConfig) : { active: false },
      });
      setSaving(false);
      return;
    }

    if (willRepeat) {
      const routineData = buildRoutineUpdate(baseUpdate, recurrenceConfig);
      const occurrences = Number(recurrenceConfig.occurrences) || 0;
      const routine = await base44.entities.ExecutionRoutine.create({
        ...routineData,
        generated_count: 1,
        last_generated_date: form.scheduled_date,
        active: occurrences > 0 ? occurrences > 1 : true,
      });
      await deleteLegacyFutureExecutions(execution.recurrence_id);
      await base44.entities.Execution.update(execution.id, {
        ...baseUpdate,
        recurrence_id: routine.id,
        routine_id: routine.id,
        recurrence_config: recurrenceConfig,
      });
      await logAudit(user, 'ExecutionRoutine', routine.id, 'rotina_criada', execution.template_name);
      await logAudit(user, 'Execution', execution.id, 'execucao_editada', execution.template_name);
      finishSave();
      return;
    }

    await base44.entities.Execution.update(execution.id, {
      ...baseUpdate,
      recurrence_id: null,
      routine_id: null,
      recurrence_config: null,
    });
    await logAudit(user, 'Execution', execution.id, 'execucao_editada', execution.template_name);
    finishSave();
  };

  const applyScopeAction = async (scope) => {
    const action = scopeAction;
    if (!action) return;
    setScopeAction(null);
    setSaving(true);
    await base44.entities.Execution.update(execution.id, action.baseUpdate);
    await logAudit(user, 'Execution', execution.id, 'execucao_editada', execution.template_name);
    if (scope === 'future') {
      await base44.entities.ExecutionRoutine.update(execution.routine_id, action.routineUpdate);
      await logAudit(user, 'ExecutionRoutine', execution.routine_id, 'rotina_editada', execution.template_name);
    }
    finishSave();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Editar execução</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-slate-500">{execution?.template_name}</p>
          <div className="space-y-1">
            <Label>Local</Label>
            <Select value={form.location_id} onValueChange={(v) => set({ location_id: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione o local" /></SelectTrigger>
              <SelectContent>{locations.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Funcionário executor</Label>
            <Select value={form.funcionario_id} onValueChange={(v) => set({ funcionario_id: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione o funcionário" /></SelectTrigger>
              <SelectContent>{funcionarios.map((f) => <SelectItem key={f.id} value={f.id}>{f.name}{f.position ? ` · ${f.position}` : ''}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Aprovador</Label>
            <Select value={form.approver_id} onValueChange={(v) => set({ approver_id: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione o aprovador" /></SelectTrigger>
              <SelectContent>{approvers.map((u) => <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Data</Label>
              <Input type="date" min={todayStr} value={form.scheduled_date || ''} onChange={(e) => set({ scheduled_date: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Hora inicial</Label>
              <Input type="time" value={form.start_time || ''} onChange={(e) => set({ start_time: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Hora final</Label>
              <Input type="time" value={form.end_time || ''} onChange={(e) => set({ end_time: e.target.value })} />
            </div>
          </div>
          {isPast && <p className="text-xs text-red-500">A data e horário devem ser futuros.</p>}

          {(execution?.routine_id || execution?.recurrence_id) && form.repeat && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
              Esta execução faz parte de uma recorrência. Ao salvar, escolha se a alteração vale só para esta execução ou para as próximas.
            </div>
          )}
          {(execution?.routine_id || execution?.recurrence_id) && !form.repeat && (
            <div className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-sm text-orange-800">
              Desativar a repetição pode interromper a rotina para as próximas execuções.
            </div>
          )}

          {canUseRecurrence && (
            <div className="rounded-xl border border-slate-200 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-normal">Repetir execução</Label>
                <Switch checked={form.repeat} onCheckedChange={(v) => set({ repeat: v })} />
              </div>
              {form.repeat && (
                <>
                  {form.period !== 'custom' && (
                    <div className="space-y-1.5">
                      <Label>Dias da semana</Label>
                      <WeekdaySelector value={form.weekdays || []} onChange={(v) => set({ weekdays: v })} />
                      <p className="text-xs text-slate-500">Selecione os dias em que a execução deve ocorrer.</p>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>Período</Label>
                      <Select value={form.period} onValueChange={(v) => set({ period: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="semanal">Semanal</SelectItem>
                          <SelectItem value="quinzenal">Quinzenal</SelectItem>
                          <SelectItem value="mensal">Mensal</SelectItem>
                          <SelectItem value="custom">Personalizado (dias)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {form.period === 'custom' && (
                      <div className="space-y-1">
                        <Label>A cada (dias)</Label>
                        <Input type="number" min={1} value={form.custom_days || ''} onChange={(e) => set({ custom_days: e.target.value })} placeholder="Ex: 25" />
                      </div>
                    )}
                    <div className="space-y-1">
                      <Label>Nº de repetições</Label>
                      <Input type="number" min={0} value={form.occurrences ?? ''} onChange={(e) => set({ occurrences: e.target.value })} placeholder="0 = até cancelar" />
                      <p className="text-[10px] text-slate-400">0 = repete até o gerente cancelar</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">Será mantida uma rotina. As próximas execuções aparecem automaticamente apenas no dia agendado.</p>
                </>
              )}
            </div>
          )}

          <div className="space-y-1">
            <Label>Prioridade</Label>
            <Select value={form.priority} onValueChange={(v) => set({ priority: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="baixa">Prioridade baixa</SelectItem>
                <SelectItem value="media">Prioridade média</SelectItem>
                <SelectItem value="alta">Prioridade alta</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Instruções</Label>
            <Textarea rows={3} placeholder="Instruções e observações" value={form.instructions || ''} onChange={(e) => set({ instructions: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={isPast || saving || (form.repeat && form.period === 'custom' && !form.custom_days) || (form.repeat && form.period !== 'custom' && (!form.weekdays || form.weekdays.length === 0))} onClick={save}>Salvar alterações</Button>
        </DialogFooter>
      </DialogContent>
      <Dialog open={!!scopeAction} onOpenChange={(open) => !open && setScopeAction(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Alterar recorrência</DialogTitle>
            <DialogDescription>
              Alteração apenas nesta execução, ou repetir para todas as próximas?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => applyScopeAction('single')}>
              Apenas esta execução
            </Button>
            <Button onClick={() => applyScopeAction('future')}>
              Todas as próximas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
