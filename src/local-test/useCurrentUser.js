import { useAuth } from './AuthContext';
export default function useCurrentUser() {
  const { isAuthenticated } = useAuth();
  return { user: isAuthenticated ? { id: 'local-admin', full_name: 'Superadmin local', email: 'admin@local.test', is_platform_admin: true, app_role: 'admin', status: 'ativo' } : null, isLoading: false };
}
