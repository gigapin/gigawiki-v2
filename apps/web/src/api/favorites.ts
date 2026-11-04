import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Favorite } from '@shared/types/favorite'

import { queryKeys } from './query-keys'
import type { PageDetail } from './pages'
import apiClient from './client'

import { useAuthStore } from '@/stores/auth.store'

interface FavoritesResponse {
  favorites: (Favorite & { page: { id: string; title: string; slug: string } | null })[]
  total: number
  page: number
  limit: number
}

type FavoritesParams = { page?: number; limit?: number; resource?: 'page' }

export const fetchFavorites = (params?: FavoritesParams, signal?: AbortSignal) =>
  apiClient.get<FavoritesResponse>('/api/v2/favorites', { params, signal }).then((r) => r.data)

export function useFavorites(params: FavoritesParams = {}, countOnly = false) {
  const userId = useAuthStore((state) => state.user?.id)
  const { page = 1, limit = 20, resource } = params
  return useQuery({
    queryKey: queryKeys.favorites(countOnly, userId, page, limit, resource),
    enabled: Boolean(userId),
    queryFn: ({ signal }) =>
      fetchFavorites({ page, limit, ...(resource ? { resource } : {}) }, signal),
  })
}

export function useToggleFavorite(slug: string, pageId: string) {
  const client = useQueryClient()
  return useMutation({
    onMutate: () => ({ userId: useAuthStore.getState().user?.id }),
    mutationFn: () =>
      apiClient.post<{ favorited: boolean }>('/api/v2/favorites', { pageId }).then((r) => r.data),
    onSuccess: async ({ favorited }, _variables, context) => {
      // Mutation options can change on rerender; retain the account that sent this request.
      const userId = context?.userId
      if (!userId) return
      if (useAuthStore.getState().user?.id !== userId) return
      await client.cancelQueries({ queryKey: queryKeys.page(slug), exact: true })
      if (useAuthStore.getState().user?.id !== userId) return
      client.setQueryData<PageDetail>(queryKeys.page(slug), (current) =>
        current
          ? {
              ...current,
              favorited,
              _count: {
                ...current._count,
                favorites: favorited ? 1 : 0,
              },
            }
          : current,
      )
      await Promise.all(
        ['favorites', 'favorites-count'].map((key) =>
          client.invalidateQueries({ queryKey: queryKeys.root(key) }),
        ),
      )
    },
  })
}
