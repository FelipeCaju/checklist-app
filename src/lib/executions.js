function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isExecutionExecutor(execution, user) {
  if (!execution || !user) return false;
  if (execution.executor_id && user.id && execution.executor_id === user.id) return true;
  return normalizeEmail(execution.executor_email) === normalizeEmail(user.email);
}
