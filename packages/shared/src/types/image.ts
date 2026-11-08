export type ImageType = 'COVER' | 'AVATAR' | 'INLINE'

export interface Image {
  id: string
  name: string
  url: string
  storageDriver?: 's3' | 'local'
  path: string
  type: ImageType
  width?: number | null
  height?: number | null
  size?: number | null
  parentId?: string | null
  createdById: string
  updatedById: string | null
  createdAt: Date
  updatedAt: Date
}

export interface CreateImageDto {
  name: string
  url: string
  path: string
  type: ImageType
}

export interface LibraryImage {
  id: string
  name: string
  url: string
  width: number | null
  height: number | null
  size: number | null
  parentId: string | null
  createdAt: string
  createdBy: { id: string; name: string }
}

export interface ImageUsage {
  pages: { id: string; title: string; slug: string; deleted: boolean }[]
}
