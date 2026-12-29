import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/use-toast';
import useCurrentUser from '@/hooks/useCurrentUser';
import useApprovers from '@/hooks/useApprovers';
import { logAudit } from '@/lib/checklist';
import { isRoutineDueOnDate, todayDateString } from '@/lib/recurrence';
import WeekdaySelector from './WeekdaySelector';

export default function NewExecutionDialog({ open, onOpenChange, onCreated }) {
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [form, setForm] = useState({ priority: 'media', repeat: false, period: 'semanal', weekdays: [] });
  const [saving, setSaving] = useState(false);

  const orgId = user?.organization_id;
  const orgName = user?.organization_name;

  const todayStr = todayDateString();
  const selectedDateTime = form.scheduled_date && form.start_time ? new Date(`${form.scheduled_date}T${form.start_time}`) : null;
  const isPast = selectedDateTime && selectedDateTime <= new Date();

  const { data: templates = [] } = useQuery({
    queryKey: ['templates', orgId],
    queryFn: () => base44.entities.ChecklistTemplate.filter({ status: 'publicado', organization_id: orgId }, '-created_date', 100),
    enabled: !!orgId,
  });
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

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));

  const buildItems = (template) => (template.items || []).map((it, i) => ({
    description_snapshot: it.description,
    instructions_snapshot: it.instructions,
    response_type_snapshot: it.response_type,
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

  const buildExecutionData = (dateStr, routineId, recurrenceConfig) => {
    const template = templates.find((t) => t.id === form.template_id);
    const location = locations.find((l) => l.id === form.location_id);
    const funcionario = funcionarios.find((f) => f.id === form.funcionario_id);
    const approver = approvers.find((u) => u.id === form.approver_id);
    return {
      organization_id: orgId,
      organization_name: orgName,
      template_id: template.id,
      template_name: template.name,
      template_version: template.version,
      requires_approval: template.requires_approval,
      requires_start_location: template.requires_start_location,
      location_id: location?.id,
      location_name: location?.name,
      location_address: [location?.address, location?.city, location?.state].filter(Boolean).join(', '),
      executor_id: funcionario?.user_id,
      executor_name: funcionario?.name,
      executor_email: funcionario?.email,
      approver_id: approver?.id,
      approver_name: approver?.full_name || approver?.email,
      scheduled_date: dateStr,
      start_time: form.start_time,
      end_time: form.end_time,
      due_at: form.end_time || form.due_at,
      recurrence_id: routineId,
      routine_id: routineId,
      recurrence_config: recurrenceConfig,
      priority: form.priority,
      instructions: form.instructions || template.instructions,
      status: 'disponivel',
      items: buildItems(template),
    };
  };

  const buildRoutineData = (recurrenceConfig) => {
    const execution = buildExecutionData(form.scheduled_date, null, recurrenceConfig);
    return {
      organization_id: execution.organization_id,
      organization_name: execution.organization_name,
      template_id: execution.template_id,
      template_name: execution.template_name,
      template_version: execution.template_version,
      requires_approval: execution.requires_approval,
      requires_start_location: execution.requires_start_location,
      location_id: execution.location_id,
      location_name: execution.location_name,
      location_address: execution.location_address,
      executor_id: execution.executor_id,
      executor_name: execution.executor_name,
      executor_email: execution.executor_email,
      approver_id: execution.approver_id,
      approver_name: execution.approver_name,
      start_date: form.scheduled_date,
      start_time: execution.start_time,
      end_time: execution.end_time,
      due_at: execution.due_at,
      period: recurrenceConfig.period,
      custom_days: recurrenceConfig.custom_days,
      occurrences: recurrenceConfig.occurrences,
      weekdays: recurrenceConfig.weekdays,
      generated_count: 0,
      active: true,
      priority: execution.priority,
      instructions: execution.instructions,
      items: execution.items,
    };
  };

  const create = async () => {
    setSaving(true);
    try {
      const occurrencesNum = Number(form.occurrences) || 0;
      const recurrenceConfig = form.repeat ? {
        period: form.period,
        custom_days: form.period === 'custom' ? Number(form.custom_days) : undefined,
        occurrences: occurrencesNum,
        weekdays: form.weekdays || [],
      } : null;

      if (form.repeat) {
        const routineData = buildRoutineData(recurrenceConfig);
        const routine = await base44.entities.ExecutionRoutine.create(routineData);
        let createdToday = null;

        if (isRoutineDueOnDate(routineData, todayStr)) {
          const data = buildExecutionData(todayStr, routine.id, recurrenceConfig);
          createdToday = await base44.entities.Execution.create(data);
          await base44.entities.ExecutionRoutine.update(routine.id, {
            generated_count: 1,
            last_generated_date: todayStr,
            active: occurrencesNum > 0 ? occurrencesNum > 1 : true,
          });
        }

        await logAudit(user, 'ExecutionRoutine', routine.id, 'rotina_criada', `${routineData.template_name} · ${routineData.location_name || ''} · ${routineData.executor_name || ''}`);
        if (createdToday) {
          await logAudit(user, 'Execution', createdToday.id, 'execucao_criada', `${createdToday.template_name} · ${createdToday.location_name || ''} · ${createdToday.executor_name || ''}`);
        }
        toast({ title: 'Rotina criada', description: createdToday ? 'A execução de hoje já está disponível.' : 'A execução será criada automaticamente no dia agendado.' });
      } else {
        const firstData = buildExecutionData(form.scheduled_date, null, null);
        const first = await base44.entities.Execution.create(firstData);
        await logAudit(user, 'Execution', first.id, 'execucao_criada', `${firstData.template_name} · ${firstData.location_name || ''} · ${firstData.executor_name || ''}`);
      }

      setForm({ priority: 'media', repeat: false, period: 'semanal', weekdays: [] });
      onCreated?.();
    } finally {
      setSaving(false);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Nova execução</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Modelo</Label>
            <Select value={form.template_id} onValueChange={(v) => set({ template_id: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione o modelo" /></SelectTrigger>
              <SelectContent>{templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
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
                  <p className="text-xs text-slate-500">Será criada uma rotina. A execução aparece automaticamente apenas no dia agendado, com o mesmo horário, local e funcionário.</p>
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
          <p className="text-xs text-slate-500">O funcionário vê o checklist em "Meus checklists" se o e-mail dele for igual ao de um usuário cadastrado no sistema.</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={!form.template_id || !form.funcionario_id || !form.scheduled_date || !form.start_time || isPast || (form.repeat && form.period === 'custom' && !form.custom_days) || (form.repeat && form.period !== 'custom' && (!form.weekdays || form.weekdays.length === 0)) || (form.repeat && form.occurrences === '') || saving} onClick={create}>
            {saving ? 'Criando...' : form.repeat ? 'Criar rotina recorrente' : 'Criar execução'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
