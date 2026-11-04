import type { PaginatedResponse } from './pagination.js'

export interface ApiKeySummary {
  id: string
  name: string
  prefix: string
  createdAt: string
  revokedAt: string | null
  projectIds: string[]
}
export interface CreateApiKeyInput {
  name: string
  projectIds: string[]
}
export interface CreatedApiKey {
  apiKey: ApiKeySummary
  secret: string
}
export interface ApiKeyProject {
  id: string
  name: string
  slug: string
}
export interface ExternalTag {
  id: string
  name: string
}
export interface ExternalImage {
  id: string
  url: string
}
export interface ExternalProject {
  id: string
  name: string
  slug: string
  description: string | null
  descriptionFormat: 'text' | 'html'
  image: ExternalImage | null
  tags: ExternalTag[]
  subject: { id: string; name: string; slug: string }
  createdAt: string
  updatedAt: string
}
export interface ExternalSection {
  id: string
  projectId: string
  title: string
  slug: string
  description: string | null
  descriptionFormat: 'text' | 'html'
  position: number
  tags: ExternalTag[]
  createdAt: string
  updatedAt: string
}
export interface ExternalPageSummary {
  id: string
  projectId: string
  sectionId: string
  title: string
  slug: string
  position: number
  tags: ExternalTag[]
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}
export interface ExternalPage extends ExternalPageSummary {
  contentHtml: string
}
export type ExternalProjectsResponse = PaginatedResponse<ExternalProject, 'projects'>
export type ExternalSectionsResponse = PaginatedResponse<ExternalSection, 'sections'>
export type ExternalPagesResponse = PaginatedResponse<ExternalPageSummary, 'pages'>
