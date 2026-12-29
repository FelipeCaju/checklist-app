import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

const TIME_ZONE = 'America/Sao_Paulo';
const DAY_MS = 24 * 60 * 60 * 1000;

function todayInSaoPaulo() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function dateOnly(dateStr: string) {
  return new Date(`${dateStr}T00:00:00`);
}

function daysBetween(startDateStr: string, dateStr: string) {
  return Math.round((dateOnly(dateStr).getTime() - dateOnly(startDateStr).getTime()) / DAY_MS);
}

function weekStart(date: Date) {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

function firstConfiguredWeekdayOnOrAfter(monthDate: Date, weekdays: number[], minDate: Date) {
  const start = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const end = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (d < minDate) continue;
    if (weekdays.includes(d.getDay())) return d.toISOString().split('T')[0];
  }
  return null;
}

function isRoutineDueOnDate(routine: any, dateStr: string) {
  if (!routine?.start_date || !dateStr) return false;
  const offsetDays = daysBetween(routine.start_date, dateStr);
  if (offsetDays < 0) return false;

  const period = routine.period || 'semanal';
  const weekdays = routine.weekdays || [];
  const date = dateOnly(dateStr);
  const start = dateOnly(routine.start_date);

  if (period === 'custom') {
    const intervalDays = Number(routine.custom_days);
    return intervalDays > 0 && offsetDays % intervalDays === 0;
  }

  if (!weekdays.length) {
    const intervalDays = period === 'quinzenal' ? 15 : period === 'mensal' ? 30 : 7;
    return offsetDays % intervalDays === 0;
  }

  if (!weekdays.includes(date.getDay())) return false;
  if (period === 'quinzenal') {
    const weeks = Math.floor((weekStart(date).getTime() - weekStart(start).getTime()) / (7 * DAY_MS));
    return weeks % 2 === 0;
  }
  if (period === 'mensal') {
    return firstConfiguredWeekdayOnOrAfter(date, weekdays, start) === dateStr;
  }
  return true;
}

function resetRoutineItems(items = []) {
  return items.map((it: any, i: number) => ({
    ...it,
    order_number: it.order_number || i + 1,
    status: 'pendente',
    response_value: '',
    observation: '',
    approver_observation: '',
    photos: [],
    completed_at: '',
    latitude: undefined,
    longitude: undefined,
    needs_correction: false,
  }));
}

function executionFromRoutine(routine: any, scheduledDate: string) {
  const recurrenceConfig = {
    period: routine.period,
    custom_days: routine.period === 'custom' ? Number(routine.custom_days) : undefined,
    occurrences: Number(routine.occurrences) || 0,
    weekdays: routine.weekdays || [],
  };

  return {
    organization_id: routine.organization_id,
    organization_name: routine.organization_name,
    template_id: routine.template_id,
    template_name: routine.template_name,
    template_version: routine.template_version,
    requires_approval: routine.requires_approval,
    requires_start_location: routine.requires_start_location,
    location_id: routine.location_id,
    location_name: routine.location_name,
    location_address: routine.location_address,
    executor_id: routine.executor_id,
    executor_name: routine.executor_name,
    executor_email: routine.executor_email,
    approver_id: routine.approver_id,
    approver_name: routine.approver_name,
    scheduled_date: scheduledDate,
    start_time: routine.start_time,
    end_time: routine.end_time,
    due_at: routine.due_at,
    recurrence_id: routine.id,
    routine_id: routine.id,
    recurrence_config: recurrenceConfig,
    priority: routine.priority,
    instructions: routine.instructions,
    status: 'disponivel',
    items: resetRoutineItems(routine.items || []),
  };
}

async function listActiveRoutines(base44: any) {
  const routines = [];
  const pageSize = 500;
  for (let skip = 0; ; skip += pageSize) {
    const page = await base44.asServiceRole.entities.ExecutionRoutine.filter({ active: true }, '-created_date', pageSize, skip);
    routines.push(...page);
    if (page.length < pageSize) break;
  }
  return routines;
}

async function generateRecurringExecutions(base44: any) {
  const today = todayInSaoPaulo();
  const routines = await listActiveRoutines(base44);
  let created = 0;

  for (const routine of routines) {
    const occurrences = Number(routine.occurrences) || 0;
    const generatedCount = Number(routine.generated_count) || 0;
    if (occurrences > 0 && generatedCount >= occurrences) {
      await base44.asServiceRole.entities.ExecutionRoutine.update(routine.id, { active: false });
      continue;
    }
    if (routine.last_generated_date === today || !isRoutineDueOnDate(routine, today)) continue;

    const existing = await base44.asServiceRole.entities.Execution.filter({
      routine_id: routine.id,
      scheduled_date: today,
    }, '-created_date', 1);
    if (existing.length > 0) {
      await base44.asServiceRole.entities.ExecutionRoutine.update(routine.id, { last_generated_date: today });
      continue;
    }

    await base44.asServiceRole.entities.Execution.create(executionFromRoutine(routine, today));
    const nextCount = generatedCount + 1;
    await base44.asServiceRole.entities.ExecutionRoutine.update(routine.id, {
      generated_count: nextCount,
      last_generated_date: today,
      active: occurrences > 0 ? nextCount < occurrences : true,
    });
    created++;
  }

  return created;
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const generatedRecurring = await generateRecurringExecutions(base44);

    // Busca execuções disponíveis dos próximos 2 dias
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 2);
    const todayStr = today.toISOString().split('T')[0];
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const execs = await base44.asServiceRole.entities.Execution.filter({
      status: 'disponivel',
      scheduled_date: { $gte: todayStr, $lte: tomorrowStr }
    }, '-scheduled_date', 500);

    // Busca todas as organizações e seus planos para verificar se notificações estão habilitadas
    const orgs = await base44.asServiceRole.entities.Organization.list('-created_date', 500);
    const orgMap = new Map(orgs.map(o => [o.id, o]));

    // Busca planos para verificar feature allows_notifications
    const plans = await base44.asServiceRole.entities.Plan.list('-created_date', 100);
    const planMap = new Map(plans.map(p => [p.id, p]));

    const now = new Date();
    let sent1h = 0;
    let sent30m = 0;

    for (const exec of execs) {
      if (!exec.start_time || !exec.executor_email) continue;

      // Verifica se a organização tem notificações habilitadas no plano
      const org = orgMap.get(exec.organization_id);
      if (!org || !org.plan_id) continue;
      const plan = planMap.get(org.plan_id);
      if (!plan || !plan.features || !plan.features.allows_notifications) continue;

      // Calcula o datetime de início
      const startDateTime = new Date(`${exec.scheduled_date}T${exec.start_time}:00`);
      const diffMs = startDateTime.getTime() - now.getTime();
      const diffMin = diffMs / 60000;

      // Notificação de 1 hora antes (entre 55 e 65 min)
      if (!exec.notified_1h && diffMin <= 65 && diffMin >= 55) {
        try {
          await base44.integrations.Core.SendEmail({
            to: exec.executor_email,
            subject: `Lembrete: Execução em 1 hora — ${exec.template_name}`,
            body: `Olá ${exec.executor_name || ''},\n\nEste é um lembrete de que você tem uma execução agendada para daqui a 1 hora.\n\nLocal: ${exec.location_name || '—'}\nHorário de início: ${exec.start_time}\nModelo: ${exec.template_name}\n\nAcesse o aplicativo para iniciar a execução.\n\nCheckPoint Pro`
          });
          await base44.asServiceRole.entities.Execution.update(exec.id, { notified_1h: true });
          sent1h++;
        } catch (e) {
          console.error('Failed to send 1h notification to', exec.executor_email, e?.message || e);
        }
      }

      // Notificação de 30 minutos antes (entre 25 e 35 min)
      if (!exec.notified_30m && diffMin <= 35 && diffMin >= 25) {
        try {
          await base44.integrations.Core.SendEmail({
            to: exec.executor_email,
            subject: `Lembrete: Execução em 30 minutos — ${exec.template_name}`,
            body: `Olá ${exec.executor_name || ''},\n\nSua execução começa em 30 minutos.\n\nLocal: ${exec.location_name || '—'}\nHorário de início: ${exec.start_time}\nModelo: ${exec.template_name}\n\nAcesse o aplicativo para iniciar a execução.\n\nCheckPoint Pro`
          });
          await base44.asServiceRole.entities.Execution.update(exec.id, { notified_30m: true });
          sent30m++;
        } catch (e) {
          console.error('Failed to send 30m notification to', exec.executor_email, e?.message || e);
        }
      }
    }

    return Response.json({ success: true, sent_1h: sent1h, sent_30m: sent30m, checked: execs.length, generated_recurring: generatedRecurring });
  } catch (error) {
    console.error('send-execution-reminders error:', error?.message || error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
