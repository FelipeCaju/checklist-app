import test from 'node:test';
import assert from 'node:assert/strict';

import { getFunctionPayload } from '../src/lib/base44Response.js';
import { isExecutionExecutor } from '../src/lib/executions.js';

test('execution executor matches by id or email', () => {
  const user = { id: 'user_real', email: 'malena2530machado@hotmail.com' };

  assert.equal(isExecutionExecutor({ executor_id: 'user_real' }, user), true);
  assert.equal(isExecutionExecutor({ executor_email: 'malena2530machado@hotmail.com' }, user), true);
  assert.equal(isExecutionExecutor({ executor_email: 'MALENA2530MACHADO@HOTMAIL.COM' }, user), true);
  assert.equal(isExecutionExecutor({ executor_id: 'other', executor_email: 'other@example.com' }, user), false);
});

test('function payload is read from axios-style data responses', () => {
  assert.deepEqual(getFunctionPayload({ data: { user_id: 'user_real' } }), { user_id: 'user_real' });
  assert.deepEqual(getFunctionPayload({ user_id: 'legacy_shape' }), { user_id: 'legacy_shape' });
});
