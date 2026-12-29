import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Compare two explicitly supplied manifests. Never print records or photo URLs.
export function reconcile(source, target) {
  const issues = [];
  for (const [label, manifest] of [['source', source], ['target', target]]) {
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest) ||
        !manifest.entities || typeof manifest.entities !== 'object' || Array.isArray(manifest.entities) ||
        Object.keys(manifest.entities).length === 0 ||
        !Array.isArray(manifest.photos)) throw new Error(`Invalid ${label} manifest`);
  }
  const entityNames = new Set([...Object.keys(source.entities), ...Object.keys(target.entities)]);
  for (const name of [...entityNames].sort()) {
    const before = source.entities[name];
    const after = target.entities[name];
    if (!Number.isSafeInteger(before) || before < 0 || !Number.isSafeInteger(after) || after < 0) {
      issues.push({ kind: 'entity_missing_or_invalid', entity: name });
    } else if (before !== after) {
      issues.push({ kind: 'entity_count', entity: name, source: before, target: after });
    }
  }
  function indexPhotos(photos, label) {
    const result = new Map();
    for (const photo of photos) {
      if (!photo || typeof photo.id !== 'string' || !photo.id ||
          !Number.isSafeInteger(photo.bytes) || photo.bytes < 0 ||
          !/^[a-f0-9]{64}$/i.test(photo.sha256 || '')) {
        issues.push({ kind: 'invalid_photo', manifest: label });
      } else if (result.has(photo.id)) {
        issues.push({ kind: 'duplicate_photo_id', manifest: label });
      } else result.set(photo.id, photo);
    }
    return result;
  }
  const sourcePhotos = indexPhotos(source.photos, 'source');
  const targetPhotos = indexPhotos(target.photos, 'target');
  let missing = 0, extra = 0, mismatched = 0;
  for (const [id, photo] of sourcePhotos) {
    const other = targetPhotos.get(id);
    if (!other) missing++;
    else if (photo.bytes !== other.bytes || photo.sha256.toLowerCase() !== other.sha256.toLowerCase()) mismatched++;
  }
  for (const id of targetPhotos.keys()) if (!sourcePhotos.has(id)) extra++;
  if (missing || extra || mismatched) issues.push({ kind: 'photos', missing, extra, mismatched });
  return { ok: issues.length === 0, issues };
}

async function main() {
  if (process.argv.length !== 4) throw new Error('Usage: node scripts/reconcile-migration.mjs SOURCE.json TARGET.json');
  const source = JSON.parse(await readFile(process.argv[2], 'utf8'));
  const target = JSON.parse(await readFile(process.argv[3], 'utf8'));
  const result = reconcile(source, target);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => { console.error('Could not read or validate the manifests.'); process.exitCode = 2; });
}
