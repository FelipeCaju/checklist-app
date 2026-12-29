import test from 'node:test';
import assert from 'node:assert/strict';
import { createProductsRepository } from '../src/api/supabase/products.js';

test('products list is tenant-scoped and trusted columns override legacy payload', async () => {
  const calls = [];
  const query = {
    select(value) { calls.push(['select', value]); return this; },
    eq(field, value) { calls.push(['eq', field, value]); return this; },
    async order() { return { data: [{ id: 'new-id', organization_id: 'org-a', name: 'Actual', active: true, source_payload: { id: 'legacy-id', sku: 'TEST' } }], error: null }; },
  };
  const repo = createProductsRepository({ from: () => query, rpc() {} });
  assert.deepEqual(await repo.list('org-a'), [{ id: 'new-id', sku: 'TEST', organization_id: 'org-a', name: 'Actual', active: true }]);
  assert.deepEqual(calls[1], ['eq', 'organization_id', 'org-a']);
});

test('product mutations pass only accepted fields and propagate errors', async () => {
  const calls = [];
  const repo = createProductsRepository({ from() {}, async rpc(name, args) { calls.push({ name, args }); return { data: 'id', error: null }; } });
  assert.equal(await repo.save('org-a', null, { name: 'Test', sku: '123', organization_id: 'org-b' }), 'id');
  assert.deepEqual(calls[0], { name: 'save_product', args: { target_organization: 'org-a', target_product: null, product_data: { name: 'Test', sku: '123' } } });
  await repo.remove('org-a', 'id');
  assert.deepEqual(calls[1], { name: 'delete_product', args: { target_organization: 'org-a', target_product: 'id' } });
  const denied = new Error('denied');
  const failing = createProductsRepository({ from() {}, async rpc() { return { data: null, error: denied }; } });
  await assert.rejects(failing.save('org-a', null, { name: 'Test' }), denied);
  await assert.rejects(repo.list(null), /Organization required/);
});
