const PERIOD_DAYS = { semanal: 7, quinzenal: 15, mensal: 30 };
const MAX_INFINITE_DAYS = 365;
const DEFAULT_TIME_ZONE = 'America/Sao_Paulo';

export function todayDateString(timeZone = DEFAULT_TIME_ZONE) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function dateOnly(dateStr) {
  return new Date(`${dateStr}T00:00:00`);
}

function daysBetween(startDateStr, dateStr) {
  const start = dateOnly(startDateStr);
  const date = dateOnly(dateStr);
  return Math.round((date - start) / (24 * 60 * 60 * 1000));
}

function weekStart(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

function monthKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

function firstConfiguredWeekdayOnOrAfter(monthDate, weekdays, minDate) {
  const start = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const end = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (d < minDate) continue;
    if (weekdays.includes(d.getDay())) return d.toISOString().split('T')[0];
  }
  return null;
}

export function generateRecurrenceDates(startDateStr, period, weekdays, occurrences) {
  const startDate = new Date(startDateStr + 'T00:00:00');
  const dates = [];
  const hasWeekdays = weekdays && weekdays.length > 0;

  if (!hasWeekdays) {
    const intervalDays = PERIOD_DAYS[period] || 7;
    const count = occurrences > 0 ? occurrences : Math.round(MAX_INFINITE_DAYS / intervalDays);
    for (let i = 0; i < count; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + intervalDays * i);
      dates.push(d.toISOString().split('T')[0]);
    }
    return dates;
  }

  const maxDays = occurrences > 0 ? 365 : MAX_INFINITE_DAYS;
  const weekStart = new Date(startDate);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());

  for (let i = 0; i < maxDays && dates.length < (occurrences > 0 ? occurrences : 999); i++) {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    if (d < startDate) continue;
    const dow = d.getDay();
    if (!weekdays.includes(dow)) continue;

    const weeksFromStart = Math.floor((d - weekStart) / (7 * 24 * 60 * 60 * 1000));
    if (period === 'quinzenal' && weeksFromStart % 2 !== 0) continue;
    if (period === 'mensal') {
      const monthKey = d.getFullYear() + '-' + d.getMonth();
      const isFirstInMonth = !dates.some((prev) => {
        const pd = new Date(prev + 'T00:00:00');
        return pd.getFullYear() + '-' + pd.getMonth() === monthKey;
      });
      if (!isFirstInMonth) continue;
    }

    dates.push(d.toISOString().split('T')[0]);
  }

  return dates;
}

export function generateCustomRecurrenceDates(startDateStr, customDays, occurrences) {
  const intervalDays = Number(customDays);
  const count = occurrences > 0 ? occurrences : Math.round(MAX_INFINITE_DAYS / intervalDays);
  const dates = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(startDateStr + 'T00:00:00');
    d.setDate(d.getDate() + intervalDays * i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

export function isRoutineDueOnDate(routine, dateStr) {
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
    const intervalDays = PERIOD_DAYS[period] || 7;
    return offsetDays % intervalDays === 0;
  }

  if (!weekdays.includes(date.getDay())) return false;

  if (period === 'quinzenal') {
    const weeks = Math.floor((weekStart(date) - weekStart(start)) / (7 * 24 * 60 * 60 * 1000));
    return weeks % 2 === 0;
  }

  if (period === 'mensal') {
    return firstConfiguredWeekdayOnOrAfter(date, weekdays, start) === dateStr;
  }

  return true;
}

export function nextRoutineDateAfter(routine, afterDateStr) {
  const start = dateOnly(afterDateStr);
  for (let i = 1; i <= MAX_INFINITE_DAYS; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    if (isRoutineDueOnDate(routine, dateStr)) return dateStr;
  }
  return null;
}

export const MAX_INFINITE = MAX_INFINITE_DAYS;
