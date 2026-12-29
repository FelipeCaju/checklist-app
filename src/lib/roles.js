const OPERATION_ROLES = ['diretor', 'gerente'];
const APPROVAL_ROLES = ['diretor', 'gerente', 'aprovador'];
const DIRECTOR_ROLES = ['diretor'];
const MANAGER_ASSIGNABLE_ROLES = ['aprovador', 'executor', 'visualizador'];
const DIRECTOR_ASSIGNABLE_ROLES = ['gerente', ...MANAGER_ASSIGNABLE_ROLES];
const PLATFORM_ASSIGNABLE_ROLES = ['diretor', ...DIRECTOR_ASSIGNABLE_ROLES];
const ROLE_LABELS = {
  diretor: 'DIRETOR',
  gerente: 'GERENTE',
  aprovador: 'APROVADOR',
  executor: 'EXECUTOR',
  visualizador: 'VISUALIZADOR',
};

export function canManagePlatform(user) {
  return user?.is_platform_admin === true;
}

export function canManageOperations(user) {
  return canManagePlatform(user) || OPERATION_ROLES.includes(user?.app_role);
}

export function canApproveChecklist(user) {
  return canManagePlatform(user) || APPROVAL_ROLES.includes(user?.app_role);
}

export function canManageOrganizationBilling(user) {
  return canManagePlatform(user) || DIRECTOR_ROLES.includes(user?.app_role);
}

export function isOrganizationDirector(user) {
  return canManagePlatform(user) || DIRECTOR_ROLES.includes(user?.app_role);
}

export function isOrganizationManager(user) {
  return canManageOperations(user);
}

export function availableManagedRoles(user) {
  if (canManagePlatform(user)) return PLATFORM_ASSIGNABLE_ROLES;
  if (user?.app_role === 'diretor') return DIRECTOR_ASSIGNABLE_ROLES;
  if (user?.app_role === 'gerente') return MANAGER_ASSIGNABLE_ROLES;
  return [];
}

export function canSetRole(actor, nextRole) {
  return availableManagedRoles(actor).includes(nextRole);
}

export function canDeactivateRole(actor, target) {
  if (canManagePlatform(actor)) return true;
  if (actor?.app_role === 'diretor') return target?.app_role !== 'admin';
  if (actor?.app_role === 'gerente') return !['admin', 'diretor'].includes(target?.app_role);
  return false;
}

export function canResetEmployeePassword(actor, target) {
  return canDeactivateRole(actor, target);
}

export function roleDisplayLabel(user) {
  if (canManagePlatform(user)) return 'PLATAFORMA ADMIN';
  return ROLE_LABELS[user?.app_role] || ROLE_LABELS.executor;
}
