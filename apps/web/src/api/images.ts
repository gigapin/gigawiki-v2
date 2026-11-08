import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ImageUsage, LibraryImage } from '@shared/types/image'

import apiClient from './client'
import { queryKeys } from './query-keys'

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const MAX_IMAGE_SIZE = 10 * 1024 * 1024

export type { ImageUsage, LibraryImage }
export type ImageScope = 'mine' | 'all'
export type ImagePage = { data: LibraryImage[]; total: number; page: number; limit: number }
export type ImageEdit = {
  rotation: number
  flipH: boolean
  flipV: boolean
  crop?: { x: number; y: number; width: number; height: number }
  resize?: { width: number }
}

async function uploadImage(file: File, type: 'INLINE' | 'COVER'): Promise<LibraryImage> {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('Choose a JPEG, PNG, WebP or GIF image.')
  if (file.size > MAX_IMAGE_SIZE) throw new Error('Images must be at most 10 MB.')
  const body = new FormData()
  body.append('file', file)
  const { data } = await apiClient.post<LibraryImage>('/api/v2/images', body, {
    params: { type },
  })
  return data
}

export const uploadInlineImage = (file: File) => uploadImage(file, 'INLINE')
export const uploadCoverImage = (file: File) => uploadImage(file, 'COVER')

function useInvalidateImages() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: queryKeys.root('images') })
}

export function useUploadImage(type: 'INLINE' | 'COVER' = 'INLINE') {
  const invalidate = useInvalidateImages()
  return useMutation({
    mutationFn: (file: File) => uploadImage(file, type),
    onSuccess: () => (type === 'INLINE' ? invalidate() : undefined),
  })
}

export function useImages(params: { scope: ImageScope; q: string; page: number; limit?: number }) {
  const query = { ...params, q: params.q.trim() || undefined, limit: params.limit ?? 24 }
  return useQuery<ImagePage>({
    queryKey: queryKeys.images(query),
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) =>
      apiClient.get<ImagePage>('/api/v2/images', { params: query, signal }).then((r) => r.data),
  })
}

export function useRenameImage() {
  const invalidate = useInvalidateImages()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      apiClient.patch<LibraryImage>(`/api/v2/images/${id}`, { name }).then((r) => r.data),
    onSuccess: invalidate,
  })
}

export function useEditImage() {
  const invalidate = useInvalidateImages()
  return useMutation({
    mutationFn: ({ id, edit }: { id: string; edit: ImageEdit }) =>
      apiClient.post<LibraryImage>(`/api/v2/images/${id}/edit`, edit).then((r) => r.data),
    onSuccess: invalidate,
  })
}

export function useDeleteImage() {
  const invalidate = useInvalidateImages()
  return useMutation({
    mutationFn: ({ id, force = false }: { id: string; force?: boolean }) =>
      apiClient
        .delete(`/api/v2/images/${id}`, { params: force ? { force: 'true' } : undefined })
        .then(() => undefined),
    onSuccess: invalidate,
  })
}

export function useImageUsage(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.imageUsage(id),
    enabled: Boolean(id),
    queryFn: ({ signal }) =>
      apiClient.get<ImageUsage>(`/api/v2/images/${id}/usage`, { signal }).then((r) => r.data),
  })
}
