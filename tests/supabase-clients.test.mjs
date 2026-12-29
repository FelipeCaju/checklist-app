import test from 'node:test';
import assert from 'node:assert/strict';
import { createClientsRepository } from '../src/api/supabase/clients.js';

test('repository maps a tenant-scoped list without letting legacy fields replace trusted columns', async () => {
  const calls = [];
  const query = {
    select(value) { calls.push(['select', value]); return this; },
    eq(field, value) { calls.push(['eq', field, value]); return this; },
    async order() { return { data: [{ id: 'new-id', organization_id: 'org-a', name: 'Actual', active: true, source_payload: { id: 'legacy-id', city: 'Test' } }], error: null }; },
  };
  const repository = createClientsRepository({ from: () => query, rpc() {} });
  assert.deepEqual(await repository.list('org-a'), [{ id: 'new-id', city: 'Test', organization_id: 'org-a', name: 'Actual', active: true }]);
  assert.deepEqual(calls[1], ['eq', 'organization_id', 'org-a']);
});

test('save sends only allowed fields and propagates server errors', async () => {
  const calls = [];
  const repository = createClientsRepository({
    from() {},
    async rpc(name, args) { calls.push({ name, args }); return { data: 'client-id', error: null }; },
  });
  assert.equal(await repository.save('org-a', null, { name: 'Test', city: 'Example', organization_id: 'org-b', is_platform_admin: true }), 'client-id');
  assert.deepEqual(calls[0], { name: 'save_client', args: { target_organization: 'org-a', target_client: null, client_data: { name: 'Test', city: 'Example' } } });
  await repository.remove('org-a', 'client-id');
  assert.deepEqual(calls[1], { name: 'delete_client', args: { target_organization: 'org-a', target_client: 'client-id' } });
  const denied = new Error('denied');
  const failing = createClientsRepository({ from() {}, async rpc() { return { data: null, error: denied }; } });
  await assert.rejects(failing.save('org-a', null, { name: 'Test' }), denied);
  await assert.rejects(repository.list(null), /Organization required/);
});
