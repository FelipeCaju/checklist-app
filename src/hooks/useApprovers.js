import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import useCurrentUser from '@/hooks/useCurrentUser';

/**
 * Returns the list of users who can approve executions for the current user's
 * organization. Since non-platform-admins cannot list users directly, this
 * falls back to fetching the organization owner (created_by_id) and the
 * current user.
 */
export default function useApprovers() {
  const { user } = useCurrentUser();
  const orgId = user?.organization_id;

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list('-created_date', 200),
    enabled: !!user?.id,
    retry: false,
  });

  const { data: org } = useQuery({
    queryKey: ['approver-org', orgId],
    queryFn: () => base44.entities.Organization.get(orgId),
    enabled: !!orgId,
    retry: false,
  });

  const ownerId = org?.created_by_id;
  const { data: owner } = useQuery({
    queryKey: ['approver-owner', ownerId],
    queryFn: () => base44.entities.User.get(ownerId),
    enabled: !!ownerId,
    retry: false,
  });

  const allUsers = [...users];
  if (owner && !allUsers.find((u) => u.id === owner.id)) allUsers.push(owner);
  if (user && !allUsers.find((u) => u.id === user.id)) allUsers.push(user);

  return allUsers.filter((u) => ['admin', 'diretor', 'gerente', 'aprovador'].includes(u.app_role) && u.status !== 'inativo');
}