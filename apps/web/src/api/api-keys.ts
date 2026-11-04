import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  ApiKeyProject,
  ApiKeySummary,
  CreateApiKeyInput,
  CreatedApiKey,
} from '@shared/types/external'

import type { MutationOptions } from './hook-options'
import { queryKeys } from './query-keys'
import apiClient from './client'

import { useAuthStore } from '@/stores/auth.store'

const base = '/api/v2/users/me/api-keys'
export function useApiKeys(enabled: boolean) {
  const userId = useAuthStore((s) => s.user?.id)
  return useQuery({
    queryKey: queryKeys.apiKeys(userId),
    enabled,
    queryFn: ({ signal }) =>
      apiClient.get<{ apiKeys: ApiKeySummary[] }>(base, { signal }).then((r) => r.data.apiKeys),
  })
}
export function useApiKeyProjects(enabled: boolean) {
  const userId = useAuthStore((s) => s.user?.id)
  return useQuery({
    queryKey: queryKeys.apiKeyProjects(userId),
    enabled,
    queryFn: async ({ signal }) => {
      const projects: ApiKeyProject[] = []
      for (let page = 1; ; page++) {
        const { data } = await apiClient.get<{ projects: ApiKeyProject[]; total: number }>(
          `${base}/projects`,
          { params: { page, limit: 100 }, signal },
        )
        projects.push(...data.projects)
        if (page * 100 >= data.total || data.projects.length === 0) return projects
      }
    },
  })
}
// Keep the one-time secret out of TanStack's mutation cache, including after unmount.
export function useCreateApiKey(
  options: MutationOptions<ApiKeySummary, CreateApiKeyInput> & {
    onSecret: (secret: string) => void
  },
) {
  const client = useQueryClient()
  const userId = useAuthStore((s) => s.user?.id)
  const { onSecret, ...callbacks } = options
  return useMutation({
    ...callbacks,
    mutationFn: async (input: CreateApiKeyInput) => {
      const { data } = await apiClient.post<CreatedApiKey>(base, input)
      if (useAuthStore.getState().user?.id === userId) onSecret(data.secret)
      return data.apiKey
    },
    onSuccess: async (data, variables, result, context) => {
      await client.invalidateQueries({ queryKey: queryKeys.apiKeys(userId) })
      await callbacks.onSuccess?.(data, variables, result, context)
    },
  })
}
export function useRevokeApiKey() {
  const client = useQueryClient()
  const userId = useAuthStore((s) => s.user?.id)
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`${base}/${id}`).then(() => undefined),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.apiKeys(userId) }),
  })
}
