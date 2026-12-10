import type { Account, AccountInput } from '@adtags/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, request } from '../../api/http';

export const accountsQueryKey = ['accounts'] as const;

export function listAccounts(signal?: AbortSignal) {
  return request<Account[]>('/api/accounts', { signal });
}

export function createAccount(input: AccountInput) {
  return request<Account>('/api/accounts', { method: 'POST', body: JSON.stringify(input) });
}

export function updateAccount(id: number, input: AccountInput) {
  return request<Account>(`/api/accounts/${id}`, { method: 'PUT', body: JSON.stringify(input) });
}

export function useAccounts() {
  return useQuery({
    queryKey: accountsQueryKey,
    queryFn: ({ signal }) => listAccounts(signal),
  });
}

interface MutationCallbacks {
  onSaved?: (account: Account) => void;
}

export function useCreateAccount({ onSaved }: MutationCallbacks = {}) {
  const queryClient = useQueryClient();

  return useMutation<Account, ApiError, IFormProps>({
    mutationFn: ({ name, description }) => createAccount({ name, description }),
    onSuccess: async (account) => {
      await queryClient.invalidateQueries({ queryKey: accountsQueryKey });
      onSaved?.(account);
    },
  });
}

export function useUpdateAccount({ onSaved }: MutationCallbacks = {}) {
  const queryClient = useQueryClient();

  return useMutation<Account, ApiError, IFormProps>({
    mutationFn: ({ id, name, description }) => {
      if (id === undefined) throw new Error('Conta sem id para editar.');
      return updateAccount(id, { name, description });
    },
    onSuccess: async (account) => {
      await queryClient.invalidateQueries({ queryKey: accountsQueryKey });
      onSaved?.(account);
    },
    onError: async (error) => {
      if (error.status === 404) {
        await queryClient.invalidateQueries({ queryKey: accountsQueryKey });
      }
    },
  });
}
