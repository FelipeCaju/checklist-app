import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocationsRepository } from '../src/api/supabase/locations.js';

test('list scopes locations by tenant and trusted fields override legacy values', async () => {
  const calls = [];
  const query = {
    select(value) { calls.push(['select', value]); return this; },
    eq(field, value) { calls.push(['eq', field, value]); return this; },
    async order() { return { data: [{ id: 'new-id', organization_id: 'org-a', name: 'Actual', active: true, client: 'Client', source_payload: { id: 'old-id', client: 'Old', latitude: -23 } }], error: null }; },
  };
  const repo = createLocationsRepository({ from: () => query, rpc() {} });
  assert.deepEqual(await repo.list('org-a'), [{ id: 'new-id', client: 'Client', latitude: -23, organization_id: 'org-a', name: 'Actual', active: true }]);
  assert.deepEqual(calls[1], ['eq', 'organization_id', 'org-a']);
});

test('save accepts location fields only and forwards server errors', async () => {
  const calls = [];
  const repo = createLocationsRepository({ from() {}, async rpc(name, args) { calls.push({ name, args }); return { data: 'location-id', error: null }; } });
  assert.equal(await repo.save('org-a', null, { name: 'Test', latitude: -23, longitude: -46, organization_id: 'org-b' }), 'location-id');
  assert.deepEqual(calls[0], { name: 'save_location', args: { target_organization: 'org-a', target_location: null, location_data: { name: 'Test', latitude: -23, longitude: -46 } } });
  const denied = new Error('denied');
  const failing = createLocationsRepository({ from() {}, async rpc() { return { data: null, error: denied }; } });
  await assert.rejects(failing.save('org-a', null, { name: 'Test' }), denied);
  await assert.rejects(repo.list(null), /Organization required/);
});
