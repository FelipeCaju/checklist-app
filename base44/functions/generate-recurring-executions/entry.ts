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

function resetItems(items = []) {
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
    items: resetItems(routine.items || []),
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

export default async function(req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const today = todayInSaoPaulo();
    const routines = await listActiveRoutines(base44);

    let created = 0;
    let skipped = 0;
    let deactivated = 0;

    for (const routine of routines) {
      const occurrences = Number(routine.occurrences) || 0;
      const generatedCount = Number(routine.generated_count) || 0;
      if (occurrences > 0 && generatedCount >= occurrences) {
        await base44.asServiceRole.entities.ExecutionRoutine.update(routine.id, { active: false });
        deactivated++;
        continue;
      }

      if (routine.last_generated_date === today || !isRoutineDueOnDate(routine, today)) {
        skipped++;
        continue;
      }

      const existing = await base44.asServiceRole.entities.Execution.filter({
        routine_id: routine.id,
        scheduled_date: today,
      }, '-created_date', 1);

      if (existing.length > 0) {
        await base44.asServiceRole.entities.ExecutionRoutine.update(routine.id, { last_generated_date: today });
        skipped++;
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

    return Response.json({ success: true, date: today, checked: routines.length, created, skipped, deactivated });
  } catch (error) {
    console.error('generate-recurring-executions error:', error?.message || error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
