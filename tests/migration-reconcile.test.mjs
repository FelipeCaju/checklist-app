import test from 'node:test';
import assert from 'node:assert/strict';
import { reconcile } from '../scripts/reconcile-migration.mjs';

const sha = 'a'.repeat(64);
const manifest = () => ({ entities: { Execution: 1, Organization: 1 }, photos: [{ id: 'synthetic-photo', bytes: 10, sha256: sha }] });

test('identical synthetic manifests reconcile', () => {
  assert.deepEqual(reconcile(manifest(), manifest()), { ok: true, issues: [] });
});
test('detects count differences and missing or altered photos without exposing identifiers', () => {
  const target = manifest();
  target.entities.Execution = 2;
  target.photos[0].sha256 = 'b'.repeat(64);
  const result = reconcile(manifest(), target);
  assert.equal(result.ok, false);
  assert.deepEqual(result.issues, [{ kind: 'entity_count', entity: 'Execution', source: 1, target: 2 }, { kind: 'photos', missing: 0, extra: 0, mismatched: 1 }]);
});
test('rejects duplicate identifiers and invalid manifests', () => {
  const target = manifest();
  target.photos.push(target.photos[0]);
  assert.equal(reconcile(manifest(), target).ok, false);
  assert.throws(() => reconcile({}, target));
  assert.throws(() => reconcile({ entities: {}, photos: [] }, target));
});
test('reports missing entities and photo identifiers without logging their values', () => {
  const target = { entities: { Organization: 1 }, photos: [] };
  const result = reconcile(manifest(), target);
  assert.deepEqual(result.issues, [
    { kind: 'entity_missing_or_invalid', entity: 'Execution' },
    { kind: 'photos', missing: 1, extra: 0, mismatched: 0 },
  ]);
});
