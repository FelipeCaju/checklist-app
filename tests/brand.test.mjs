import test from 'node:test';
import assert from 'node:assert/strict';

import { APP_BRAND } from '../src/lib/brand.js';

test('app brand uses the 7list icon path and gradient from the asset kit', () => {
  assert.equal(APP_BRAND.name, '7list');
  assert.equal(APP_BRAND.iconPath, 'M 22 32 C 22 26, 26 22, 32 22 L 78 22 C 83 22, 86 27, 83 31 L 52 78 C 49 82, 43 82, 40 78 L 24 58 C 21 54, 25 48, 30 51 L 42 61 L 70 28 L 32 28 C 28 28, 26 30, 26 32 Z');
  assert.deepEqual(APP_BRAND.gradient, {
    from: '#f43f5e',
    to: '#db2777',
  });
});
