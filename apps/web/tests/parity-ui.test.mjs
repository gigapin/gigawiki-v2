// @vitest-environment jsdom
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ResourceMetadata } from '../src/components/shared/ResourceMetadata'
import { DashboardPage } from '../src/pages/DashboardPage'
import { ActivitiesPage } from '../src/pages/ActivitiesPage'
import { useAuthStore } from '../src/stores/auth.store'
import apiClient from '../src/api/client'
vi.mock('../src/api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }))
vi.mock('../src/components/dashboard/RecentlyVisited', () => ({ RecentlyVisited: () => null }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }) => createElement('a', { href: to }, children),
}))
vi.mock('../src/components/shared/Contributions', () => ({ Contributions: () => null }))
let client
beforeEach(() => {
  vi.resetAllMocks()
  useAuthStore.setState({
    user: { id: 'editor', role: 'EDITOR', name: 'Editor User' },
    accessToken: 'test',
  })
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  apiClient.post.mockResolvedValue({ data: { favorited: true } })
  apiClient.delete.mockResolvedValue({ data: {} })
  apiClient.get.mockImplementation(async (url) => ({
    data: url.endsWith('/activities')
      ? { activities: [], total: 3 }
      : url.endsWith('/favorites')
        ? { favorites: [], total: 0 }
        : { subjects: [], total: 0 },
  }))
})
afterEach(() => {
  cleanup()
  client.clear()
})
function mount(Component, props = {}) {
  render(createElement(QueryClientProvider, { client }, createElement(Component, props)))
}
function activity(title) {
  return {
    id: title,
    user: { name: 'Editor User' },
    type: 'UPDATED',
    resourceType: 'PAGE',
    page: { title },
    createdAt: '2026-10-12T08:30:00.000Z',
  }
}
it.each([
  ['projects', 'projectId'],
  ['sections', 'sectionId'],
])('toggles a favorite, adds and removes tags on %s', async (type, key) => {
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  mount(ResourceMetadata, {
    resource: { type, id: 'resource', slug: 'slug' },
    tags: [{ id: 'tag', name: 'old', userId: 'editor' }],
  })
  await userEvent.click(screen.getByRole('button', { name: 'Add favorite' }))
  await waitFor(() =>
    expect(apiClient.post).toHaveBeenCalledWith('/api/v2/favorites', { [key]: 'resource' }),
  )
  await userEvent.type(screen.getByLabelText('New tag'), ' New ')
  await userEvent.click(screen.getByRole('button', { name: 'Add tag' }))
  await waitFor(() =>
    expect(apiClient.post).toHaveBeenCalledWith('/api/v2/tags', { [key]: 'resource', name: 'new' }),
  )
  await userEvent.click(screen.getByRole('button', { name: 'Remove tag old' }))
  await waitFor(() => expect(apiClient.delete).toHaveBeenCalledWith('/api/v2/tags/tag'))
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['sections'] })
})
it('uses a personal activity feed for an Editor and removes fabricated statistics', async () => {
  const recent = ['Newest', 'Second newest', 'Third newest', 'Older page'].map(activity)
  apiClient.get.mockImplementation(async (url, { params }) => ({
    data: url.endsWith('/activities')
      ? { activities: recent.slice(0, params.limit), total: recent.length }
      : { favorites: [], subjects: [], total: 0 },
  }))
  mount(DashboardPage)
  await screen.findByText('Third newest')
  expect(screen.queryByText('Older page')).toBeNull()
  expect(screen.getByRole('link', { name: 'View all activities' }).getAttribute('href')).toBe(
    '/activities',
  )
  expect(apiClient.get).toHaveBeenCalledWith(
    '/api/v2/users/me/activities',
    expect.objectContaining({ params: { limit: 3 } }),
  )
  expect(
    apiClient.get.mock.calls.some(
      ([url]) => url === '/api/v2/activities' || url === '/api/v2/dashboard/stats',
    ),
  ).toBe(false)
  expect(screen.queryByText('Views this week')).toBeNull()
  expect(screen.queryByRole('img', { name: /spark/i })).toBeNull()
})

it('pages through personal activities and restarts from page one when applying filters', async () => {
  apiClient.get.mockImplementation(async (_url, { params }) => ({
    data: params.search
      ? { activities: [activity('Filtered page')], total: 1 }
      : { activities: [activity(`Result on page ${params.page}`)], total: 21 },
  }))
  mount(ActivitiesPage)
  await screen.findByText('Result on page 1')
  await userEvent.click(screen.getByRole('button', { name: 'Next' }))
  await screen.findByText('Result on page 2')

  await userEvent.type(screen.getByLabelText('Search activities'), 'Filtered')
  await userEvent.selectOptions(screen.getByLabelText('Action'), 'UPDATED')
  await userEvent.selectOptions(screen.getByLabelText('Resource'), 'PAGE')
  fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-10-12' } })
  fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-10-12' } })
  await userEvent.click(screen.getByRole('button', { name: 'Apply filters' }))
  await screen.findByText('Filtered page')
  expect(apiClient.get).toHaveBeenLastCalledWith(
    '/api/v2/users/me/activities',
    expect.objectContaining({
      params: {
        page: 1,
        limit: 20,
        search: 'Filtered',
        type: 'UPDATED',
        resourceType: 'PAGE',
        from: new Date('2026-10-12T00:00:00').toISOString(),
        to: new Date('2026-10-12T23:59:59.999').toISOString(),
      },
    }),
  )
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  await screen.findByText('Result on page 1')
  expect(screen.getByLabelText('Search activities').value).toBe('')
})
it('loads actual Admin counts', async () => {
  useAuthStore.setState({ user: { id: 'admin', role: 'ADMIN', name: 'Admin User' } })
  apiClient.get.mockImplementation(async (url) => ({
    data: url.endsWith('/stats')
      ? { users: 12, pages: 24, subjects: 6 }
      : url.endsWith('/activities')
        ? { activities: [], total: 0 }
        : url.endsWith('/favorites')
          ? { favorites: [], total: 0 }
          : { subjects: [], total: 0 },
  }))
  mount(DashboardPage)
  await screen.findByText('24')
  expect(screen.getByText('12')).toBeTruthy()
  expect(screen.getByText('6')).toBeTruthy()
})

it('requests only page favorites for dashboard lists and counts', async () => {
  apiClient.get.mockImplementation(async (url) => ({
    data: url.endsWith('/favorites')
      ? {
          favorites: [
            {
              id: 'fp',
              pageId: 'p',
              page: { title: 'Saved page' },
              createdAt: new Date().toISOString(),
            },
            {
              id: 'fpr',
              projectId: 'pr',
              project: { name: 'Saved project' },
              createdAt: new Date().toISOString(),
            },
          ],
          total: 1,
        }
      : url.endsWith('/activities')
        ? { activities: [], total: 0 }
        : { subjects: [], total: 0 },
  }))
  mount(DashboardPage)
  await screen.findByText('Saved page')
  expect(screen.queryByText('Saved project')).toBeNull()
  const requests = apiClient.get.mock.calls.filter(([url]) => url.endsWith('/favorites'))
  expect(requests.some(([, { params }]) => params.limit === 6)).toBe(true)
  expect(requests.some(([, { params }]) => params.limit === 1)).toBe(true)
  expect(requests.every(([, { params }]) => params.resource === 'page')).toBe(true)
})
