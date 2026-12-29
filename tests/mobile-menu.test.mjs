import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const layoutSource = readFileSync(new URL('../src/components/Layout.jsx', import.meta.url), 'utf8');
const mobileNavSource = readFileSync(new URL('../src/components/MobileNav.jsx', import.meta.url), 'utf8');

test('mobile side menu stays above the mobile bottom nav and hides it while open', () => {
  assert.match(layoutSource, /z-50 flex h-\[100dvh\]/);
  assert.match(layoutSource, /<MobileNav hidden=\{open\} \/>/);
  assert.match(layoutSource, /safe-bottom mt-3 flex shrink-0/);
});

test('mobile bottom nav can be hidden when the side menu is open', () => {
  assert.match(mobileNavSource, /function MobileNav\(\{ hidden = false \}\)/);
  assert.match(mobileNavSource, /if \(hidden\) return null;/);
});
