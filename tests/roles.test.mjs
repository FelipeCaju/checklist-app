import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canManageOperations,
  canManagePlatform,
  canManageOrganizationBilling,
  canSetRole,
  canDeactivateRole,
  canResetEmployeePassword,
  availableManagedRoles,
  roleDisplayLabel,
} from '../src/lib/roles.js';

test('platform admin is the only global platform manager', () => {
  assert.equal(canManagePlatform({ is_platform_admin: true, app_role: 'executor' }), true);
  assert.equal(canManagePlatform({ is_platform_admin: false, app_role: 'admin' }), false);
  assert.equal(canManagePlatform({ app_role: 'diretor' }), false);
});

test('director has organization billing access but manager does not', () => {
  assert.equal(canManageOrganizationBilling({ app_role: 'diretor' }), true);
  assert.equal(canManageOrganizationBilling({ app_role: 'gerente' }), false);
  assert.equal(canManageOrganizationBilling({ is_platform_admin: true }), true);
});

test('director and manager can both manage operations inside their organization', () => {
  assert.equal(canManageOperations({ app_role: 'diretor' }), true);
  assert.equal(canManageOperations({ app_role: 'gerente' }), true);
  assert.equal(canManageOperations({ app_role: 'executor' }), false);
});

test('role assignment follows the platform, director, manager hierarchy', () => {
  const platformAdmin = { is_platform_admin: true };
  const director = { app_role: 'diretor' };
  const manager = { app_role: 'gerente' };

  assert.deepEqual(availableManagedRoles(platformAdmin), ['diretor', 'gerente', 'aprovador', 'executor', 'visualizador']);
  assert.deepEqual(availableManagedRoles(director), ['gerente', 'aprovador', 'executor', 'visualizador']);
  assert.deepEqual(availableManagedRoles(manager), ['aprovador', 'executor', 'visualizador']);

  assert.equal(canSetRole(platformAdmin, 'diretor'), true);
  assert.equal(canSetRole(director, 'admin'), false);
  assert.equal(canSetRole(director, 'gerente'), true);
  assert.equal(canSetRole(manager, 'diretor'), false);
  assert.equal(canSetRole(manager, 'aprovador'), true);
});

test('director keeps manager-level ability to deactivate organization users', () => {
  assert.equal(canDeactivateRole({ app_role: 'diretor' }, { app_role: 'gerente' }), true);
  assert.equal(canDeactivateRole({ app_role: 'gerente' }, { app_role: 'diretor' }), false);
  assert.equal(canDeactivateRole({ is_platform_admin: true }, { app_role: 'diretor' }), true);
});

test('director and manager can reset employee passwords inside their hierarchy', () => {
  assert.equal(canResetEmployeePassword({ app_role: 'diretor' }, { app_role: 'gerente' }), true);
  assert.equal(canResetEmployeePassword({ app_role: 'gerente' }, { app_role: 'executor' }), true);
  assert.equal(canResetEmployeePassword({ app_role: 'gerente' }, { app_role: 'diretor' }), false);
  assert.equal(canResetEmployeePassword({ app_role: 'executor' }, { app_role: 'executor' }), false);
  assert.equal(canResetEmployeePassword({ is_platform_admin: true }, { app_role: 'diretor' }), true);
});

test('role display label shows the login type below the user name', () => {
  assert.equal(roleDisplayLabel({ is_platform_admin: true, app_role: 'executor' }), 'PLATAFORMA ADMIN');
  assert.equal(roleDisplayLabel({ app_role: 'gerente' }), 'GERENTE');
  assert.equal(roleDisplayLabel({ app_role: 'aprovador' }), 'APROVADOR');
  assert.equal(roleDisplayLabel({}), 'EXECUTOR');
});
