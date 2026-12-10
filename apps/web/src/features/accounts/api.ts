import type { Account } from '@adtags/shared';
import { useQuery } from '@tanstack/react-query';

import { request } from '../../api/http';

export const accountsQueryKey = ['accounts'] as const;

export function listAccounts(signal?: AbortSignal) {
  return request<Account[]>('/api/accounts', { signal });
}

export function useAccounts() {
  return useQuery({
    queryKey: accountsQueryKey,
    queryFn: ({ signal }) => listAccounts(signal),
  });
}
