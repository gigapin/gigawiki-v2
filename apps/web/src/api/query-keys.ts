// Keep resource prefixes stable: mutations invalidate every pagination/filter variant.
export const queryKeys = {
  apiKeys: (userId: string | undefined) => ['api-keys', userId] as const,
  apiKeyProjects: (userId: string | undefined) => ['api-key-projects', userId] as const,
  root: (resource: string) => [resource] as const,
  subjects: (params: object = {}) => ['subjects', params] as const,
  subject: (slug: string | undefined) => ['subject', slug] as const,
  projects: (slug: string | undefined, params: object = {}) =>
    ['subject', slug, 'projects', params] as const,
  project: (slug: string | undefined) => ['project', slug] as const,
  sections: (slug: string) => ['sections', slug] as const,
  section: (slug: string | undefined) => ['section', slug] as const,
  pages: (slug: string | undefined, page = 1, limit = 10) =>
    ['pages', 'section', slug, page, limit] as const,
  page: (slug: string | undefined) => ['page', slug] as const,
  search: (q: string, page = 1, limit = 20) => ['search', q, page, limit] as const,
  revisions: (slug: string, page = 1, limit = 10) => ['revisions', slug, page, limit] as const,
  revision: (slug: string, number: number | undefined) => ['revision', slug, number] as const,
  comments: (type: string, slug: string, ...pagination: number[]) =>
    ['comments', type, slug, ...pagination] as const,
  tags: (prefix: string) => ['tags', prefix] as const,
  images: (params: object) => ['images', params] as const,
  imageUsage: (id: string | undefined) => ['images', 'usage', id] as const,
  favorites: (
    countOnly: boolean,
    userId: string | undefined,
    page: number,
    limit: number,
    resource?: 'page',
  ) =>
    [
      countOnly ? 'favorites-count' : 'favorites',
      userId,
      page,
      limit,
      ...(resource ? [resource] : []),
    ] as const,
  views: (userId: string | undefined, limit: number, resource?: 'page') =>
    ['views', userId, 1, limit, ...(resource ? [resource] : [])] as const,
  activities: (params: object = {}, countOnly = false) =>
    [countOnly ? 'activities-count' : 'activities', params] as const,
  users: (params: object) => ['admin-users', params] as const,
  user: (id: string | undefined) => ['user', id] as const,
  me: (id: string | undefined) => ['me', id] as const,
  deletionPreview: (id: string | null) => ['user-deletion-preview', id] as const,
  invites: (page: number) => ['admin-invites', page] as const,
  settings: () => ['settings'] as const,
  publicSettings: () => ['settings', 'public'] as const,
}
