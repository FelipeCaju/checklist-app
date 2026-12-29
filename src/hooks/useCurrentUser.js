import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { canQueryCurrentUser } from '@/lib/authPageGuards';

export default function useCurrentUser() {
  const { data: user, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: () => base44.auth.me(),
    enabled: canQueryCurrentUser(),
    retry: false,
    staleTime: 60000,
  });
  return { user, isLoading };
}
