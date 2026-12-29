import test from 'node:test';
import assert from 'node:assert/strict';

import { isRoutineDueOnDate, nextRoutineDateAfter } from '../src/lib/recurrence.js';

test('weekly routine is due only on configured weekdays from the start date onward', () => {
  const routine = { start_date: '2026-08-10', period: 'semanal', weekdays: [1] };

  assert.equal(isRoutineDueOnDate(routine, '2026-08-10'), true);
  assert.equal(isRoutineDueOnDate(routine, '2026-08-11'), false);
  assert.equal(isRoutineDueOnDate(routine, '2026-08-17'), true);
  assert.equal(isRoutineDueOnDate(routine, '2026-08-03'), false);
});

test('biweekly routine skips alternate weeks for configured weekdays', () => {
  const routine = { start_date: '2026-08-10', period: 'quinzenal', weekdays: [1] };

  assert.equal(isRoutineDueOnDate(routine, '2026-08-17'), false);
  assert.equal(isRoutineDueOnDate(routine, '2026-08-24'), true);
});

test('monthly weekday routine is due on the first configured weekday in each month', () => {
  const routine = { start_date: '2026-08-10', period: 'mensal', weekdays: [1] };

  assert.equal(isRoutineDueOnDate(routine, '2026-08-10'), true);
  assert.equal(isRoutineDueOnDate(routine, '2026-08-17'), false);
  assert.equal(isRoutineDueOnDate(routine, '2026-09-07'), true);
});

test('custom routine follows the configured day interval', () => {
  const routine = { start_date: '2026-08-10', period: 'custom', custom_days: 3 };

  assert.equal(isRoutineDueOnDate(routine, '2026-08-10'), true);
  assert.equal(isRoutineDueOnDate(routine, '2026-08-12'), false);
  assert.equal(isRoutineDueOnDate(routine, '2026-08-13'), true);
});

test('next routine date finds the next due date after a generated occurrence', () => {
  const routine = { start_date: '2026-08-10', period: 'semanal', weekdays: [1] };

  assert.equal(nextRoutineDateAfter(routine, '2026-08-10'), '2026-08-17');
});
