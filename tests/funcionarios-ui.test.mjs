import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const registrySource = readFileSync(new URL('../src/components/RegistryPage.jsx', import.meta.url), 'utf8');
const funcionariosSource = readFileSync(new URL('../src/pages/Funcionarios.jsx', import.meta.url), 'utf8');
const layoutSource = readFileSync(new URL('../src/components/Layout.jsx', import.meta.url), 'utf8');
const profileSource = readFileSync(new URL('../src/pages/Profile.jsx', import.meta.url), 'utf8');
const resetPasswordSource = readFileSync(new URL('../base44/functions/reset-user-password/entry.ts', import.meta.url), 'utf8');
const activateUserSource = readFileSync(new URL('../base44/functions/activate-user/entry.ts', import.meta.url), 'utf8');
const deactivateUserSource = readFileSync(new URL('../base44/functions/deactivate-user/entry.ts', import.meta.url), 'utf8');
const setUserRoleSource = readFileSync(new URL('../base44/functions/set-user-role/entry.ts', import.meta.url), 'utf8');
const toastSource = readFileSync(new URL('../src/components/ui/toast.jsx', import.meta.url), 'utf8');

test('employee active control uses switch animation instead of power button copy', () => {
  assert.match(registrySource, /ActiveToggle/);
  assert.match(registrySource, /style=\{\{ width: 44, height: 24, minHeight: 24 \}\}/);
  assert.match(registrySource, /style=\{\{ width: 20, height: 20 \}\}/);
  assert.match(registrySource, /data-\[state=checked\]:bg-red-600/);
  assert.match(registrySource, /data-\[state=checked\]:bg-white/);
  assert.match(registrySource, /min-w-\[144px\]/);
  assert.match(registrySource, /justify-end/);
  assert.match(registrySource, /h-\[24px\]\s+w-\[44px\]/);
  assert.match(registrySource, /h-\[20px\]\s+w-\[20px\]/);
  assert.match(registrySource, /data-\[state=checked\]:translate-x-\[20px\]/);
  assert.match(registrySource, /whitespace-nowrap/);
  assert.doesNotMatch(registrySource, /<Power/);
  assert.doesNotMatch(registrySource, /Ativar'\s*:\s*'Inativar'|Inativar'\s*:\s*'Ativar'/);
});

test('employee edit form active field uses the same animated switch pattern', () => {
  assert.match(registrySource, /case 'switch':\s*return <ActiveToggle active=\{!!value\} onClick=\{onChange\} \/>;/);
  assert.doesNotMatch(registrySource, /case 'switch':\s*return <div className="flex items-center gap-2"><Switch/);
});

test('employee edit form exposes optional manager password reset field', () => {
  assert.match(funcionariosSource, /canResetEmployeePassword/);
  assert.match(funcionariosSource, /_reset_password/);
  assert.match(funcionariosSource, /reset-user-password/);
});

test('manager password reset uses service role authorization instead of user password change', () => {
  assert.match(resetPasswordSource, /Base44-Service-Authorization/);
  assert.match(resetPasswordSource, /\/auth\/change-password/);
  assert.doesNotMatch(resetPasswordSource, /base44\.auth\.changePassword/);
});

test('employee activation restores the login user status before marking the employee active', () => {
  assert.match(funcionariosSource, /activate-user/);
  assert.match(activateUserSource, /entities\.User\.update\(targetUser\.id, \{ status: 'ativo' \}\)/);

  const callbackIndex = registrySource.indexOf('await onToggleActive(item, newActive)');
  const entityUpdateIndex = registrySource.indexOf('await base44.entities[entityName].update(item.id, { active: newActive })');
  assert.ok(callbackIndex >= 0, 'RegistryPage should call onToggleActive');
  assert.ok(entityUpdateIndex >= 0, 'RegistryPage should update the entity active flag');
  assert.ok(callbackIndex < entityUpdateIndex, 'login access update should finish before toggling the visible active flag');
});

test('employee active toggle errors are handled without uncaught promises', () => {
  assert.match(
    registrySource,
    /const toggle = async \(\) => \{[\s\S]*?try\s*\{[\s\S]*?await onToggleActive\(item, newActive\)[\s\S]*?catch\s*\(e\)\s*\{[\s\S]*?setToggleItem\(null\)[\s\S]*?\};/
  );
  assert.match(
    funcionariosSource,
    /const handleToggleActive = async \(item, newActive\) => \{[\s\S]*?try\s*\{[\s\S]*?await base44\.functions\.invoke\('activate-user'[\s\S]*?catch\s*\(e\)\s*\{[\s\S]*?Erro ao alterar status[\s\S]*?throw e;/
  );
});

test('toast does not pass onOpenChange to a DOM element', () => {
  assert.match(toastSource, /onOpenChange,\s*\.\.\.props/);
  assert.match(toastSource, /void onOpenChange/);
});

test('employee login user operations normalize email casing before lookup', () => {
  assert.match(funcionariosSource, /const normalizeEmail = \(email\) => String\(email \|\| ''\)\.trim\(\)\.toLowerCase\(\);/);
  assert.match(funcionariosSource, /const normalizedEmail = normalizeEmail\(data\.email\);/);
  assert.match(funcionariosSource, /await base44\.auth\.register\(\{ email: normalizedEmail/);
  assert.match(funcionariosSource, /email: normalizedEmail,[\s\S]*app_role: role/);
  assert.match(funcionariosSource, /return \{ user_id: payload\?\.user_id, email: normalizedEmail \};/);
  assert.match(funcionariosSource, /const email = normalizeEmail\(oldItem\.email\);/);
  assert.match(funcionariosSource, /const email = normalizeEmail\(item\.email\);/);

  for (const source of [setUserRoleSource, activateUserSource, deactivateUserSource, resetPasswordSource]) {
    assert.match(source, /const normalizeEmail = \(value\) => String\(value \|\| ''\)\.trim\(\)\.toLowerCase\(\);/);
    assert.match(source, /const normalizedEmail = normalizeEmail\(email\);/);
    assert.match(source, /User\.filter\(\{ email: normalizedEmail \}\)/);
  }
});

test('post-login employee lookups use normalized email', () => {
  assert.match(layoutSource, /const normalizeEmail = \(email\) => String\(email \|\| ''\)\.trim\(\)\.toLowerCase\(\);/);
  assert.match(layoutSource, /Funcionario\.filter\(\{ email: normalizeEmail\(user\.email\) \}/);
  assert.match(profileSource, /const normalizeEmail = \(email\) => String\(email \|\| ''\)\.trim\(\)\.toLowerCase\(\);/);
  assert.match(profileSource, /Funcionario\.filter\(\{ email: normalizeEmail\(user\.email\), active: true \}/);
});

test('saving an active employee without user_id retries user role and organization sync', () => {
  assert.match(funcionariosSource, /const handleUpdate = async \(oldItem, newData, options = \{\}\) => \{/);
  assert.match(funcionariosSource, /const forceSync = options\.forceSync === true;/);
  assert.match(funcionariosSource, /if \(\(!forceSync && oldRole === newRole\) \|\| !email\) return;/);
  assert.match(funcionariosSource, /const shouldSyncLoginUser =[\s\S]*!oldItem\.user_id[\s\S]*newData\.active !== false/);
  assert.match(funcionariosSource, /await handleUpdate\(oldItem, newData, \{ forceSync: !oldItem\.user_id \}\);/);
});
