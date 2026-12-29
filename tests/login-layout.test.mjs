import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const loginSource = readFileSync(new URL('../src/pages/Login.jsx', import.meta.url), 'utf8');
const authLayoutSource = readFileSync(new URL('../src/components/AuthLayout.jsx', import.meta.url), 'utf8');
const appLogoSource = readFileSync(new URL('../src/components/AppLogo.jsx', import.meta.url), 'utf8');
const superAdminLayoutSource = readFileSync(new URL('../src/components/SuperAdminLayout.jsx', import.meta.url), 'utf8');
const inputSource = readFileSync(new URL('../src/components/ui/input.jsx', import.meta.url), 'utf8');
const textareaSource = readFileSync(new URL('../src/components/ui/textarea.jsx', import.meta.url), 'utf8');
const selectSource = readFileSync(new URL('../src/components/ui/select.jsx', import.meta.url), 'utf8');
const globalStyles = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');

test('login page uses the compact 7list card layout from the asset kit', () => {
  assert.match(loginSource, /showHeader=\{false\}/);
  assert.match(loginSource, /Acesse sua conta para gerenciar checklists/);
  assert.match(loginSource, /from-rose-500 to-pink-600/);
  assert.match(loginSource, /rounded-xl[^"]*text-sm[^"]*text-foreground/);
  assert.match(loginSource, /Salvar usuario/);
});

test('form fields keep readable semantic colors in dark mode', () => {
  assert.doesNotMatch(loginSource, /focus:bg-white/);
  assert.match(loginSource, /bg-muted\/70[^"]*text-foreground[^"]*focus:bg-background/);
  assert.match(inputSource, /text-foreground/);
  assert.match(textareaSource, /text-foreground/);
  assert.match(selectSource, /text-foreground/);
});

test('browser autofill keeps login credentials readable in either theme', () => {
  assert.match(globalStyles, /input:-webkit-autofill/);
  assert.match(globalStyles, /-webkit-text-fill-color:\s*hsl\(var\(--foreground\)\)\s*!important/);
  assert.match(globalStyles, /-webkit-box-shadow:\s*0 0 0 1000px hsl\(var\(--background\)\) inset\s*!important/);
});

test('logo supports a contextual color for the 7 mark', () => {
  assert.match(appLogoSource, /text-black/);
  assert.doesNotMatch(appLogoSource, /dark:text-black/);
});

test('super admin navigation uses the dark brand palette', () => {
  assert.match(superAdminLayoutSource, /bg-\[#18181b\]/);
  assert.match(superAdminLayoutSource, /from-rose-500 to-pink-600 text-white/);
  assert.match(superAdminLayoutSource, /textClassName="text-2xl text-white"/);
});

test('auth layout can hide its outer brand header for custom auth pages', () => {
  assert.match(authLayoutSource, /showHeader = true/);
  assert.match(authLayoutSource, /showHeader &&/);
});
