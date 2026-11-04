// @vitest-environment jsdom
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { toast } from 'sonner'

import { PageActions } from '../src/components/pages/PageActions'
import { usePage } from '../src/api/pages'
import { useAuthStore } from '../src/stores/auth.store'
import apiClient from '../src/api/client'

vi.mock('@tanstack/react-router', async () => {
  const React = await import('react')
  return {
    Link: React.forwardRef(({ children, to, params, ...props }, ref) =>
      React.createElement('a', { ...props, ref, href: to.replace('$slug', params.slug) }, children),
    ),
  }
})
vi.mock('../src/api/client', () => ({ default: { get: vi.fn(), post: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
const page = { id: 'p', slug: 'intro', favorited: false, _count: { favorites: 99, comments: 0 } }
let client
beforeEach(() => {
  vi.resetAllMocks()
  Element.prototype.scrollIntoView = vi.fn()
  useAuthStore.setState({ user: { id: 'me', role: 'EDITOR' }, accessToken: 'session' })
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  client.setQueryData(['page', 'intro'], page)
  client.setQueryData(['favorites-count'], 99)
  apiClient.post.mockResolvedValue({ data: { favorited: true } })
})
afterEach(() => {
  cleanup()
  client.clear()
})
function mount() {
  const callbacks = { onHistory: vi.fn(), onTags: vi.fn(), onDelete: vi.fn() }
  function Probe() {
    const { data } = usePage('intro', { enabled: false })
    return createElement(PageActions, { page: data, busy: false, dialogOpen: false, ...callbacks })
  }
  render(createElement(QueryClientProvider, { client }, createElement(Probe)))
  return callbacks
}
async function open() {
  await userEvent.click(screen.getByRole('button', { name: 'Page actions' }))
}
it.each(['GUEST', 'EDITOR', 'ADMIN'])(
  'exposes the appropriate actions for %s only after opening the menu',
  async (role) => {
    useAuthStore.setState({ user: { id: 'me', role } })
    const callbacks = mount()
    expect(screen.queryByRole('menu')).toBeNull()
    await open()
    expect(Boolean(screen.queryByRole('menuitem', { name: 'Edit page' }))).toBe(role !== 'GUEST')
    expect(Boolean(screen.queryByRole('menuitem', { name: 'View history' }))).toBe(role !== 'GUEST')
    expect(Boolean(screen.queryByRole('menuitem', { name: 'Delete page' }))).toBe(role === 'ADMIN')
    expect(screen.getByRole('menuitem', { name: 'Export PDF' })).toBeTruthy()
    await userEvent.click(
      screen.getByRole('menuitem', { name: role === 'GUEST' ? 'View tags' : 'Manage tags' }),
    )
    expect(callbacks.onTags).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).toBeNull()
  },
)
it('opens history or delete confirmation without executing a delete', async () => {
  useAuthStore.setState({ user: { id: 'me', role: 'ADMIN' } })
  const callbacks = mount()
  await open()
  await userEvent.click(screen.getByRole('menuitem', { name: 'View history' }))
  expect(callbacks.onHistory).toHaveBeenCalledOnce()
  await open()
  await userEvent.click(screen.getByRole('menuitem', { name: 'Delete page' }))
  expect(callbacks.onDelete).toHaveBeenCalledOnce()
  expect(apiClient.post).not.toHaveBeenCalled()
})
it('toggles the personal favorite and updates its menu label without showing global totals', async () => {
  useAuthStore.setState({ user: { id: 'me', role: 'GUEST' } })
  mount()
  await open()
  const action = screen.getByRole('menuitem', { name: 'Add favorite' })
  expect(action.textContent).not.toContain('99')
  await userEvent.click(action)
  await waitFor(() => expect(client.getQueryData(['page', 'intro']).favorited).toBe(true))
  expect(apiClient.post).toHaveBeenCalledWith('/api/v2/favorites', { pageId: 'p' })
  expect(client.getQueryState(['favorites-count']).isInvalidated).toBe(true)
  await open()
  expect(screen.getByRole('menuitem', { name: 'Remove favorite' })).toBeTruthy()
})
it('reports a failed favorite change without changing its cached state', async () => {
  apiClient.post.mockRejectedValueOnce(new Error('offline'))
  mount()
  await open()
  await userEvent.click(screen.getByRole('menuitem', { name: 'Add favorite' }))
  await waitFor(() => expect(toast.error).toHaveBeenCalled())
  expect(client.getQueryData(['page', 'intro'])).toEqual(page)
})
it('ignores favorite results after a switch to another account', async () => {
  let finish
  apiClient.post.mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  mount()
  await open()
  await userEvent.click(screen.getByRole('menuitem', { name: 'Add favorite' }))
  await waitFor(() => expect(apiClient.post).toHaveBeenCalled())
  await act(async () => {
    useAuthStore.setState({ user: { id: 'other', role: 'GUEST' } })
    finish({ data: { favorited: true } })
  })
  await open()
  await waitFor(() =>
    expect(
      screen.getByRole('menuitem', { name: 'Add favorite' }).getAttribute('data-disabled'),
    ).toBeNull(),
  )
  expect(client.getQueryData(['page', 'intro']).favorited).toBe(false)
  expect(toast.success).not.toHaveBeenCalled()
})
it('reports PDF errors after the menu closes so the user can retry', async () => {
  apiClient.get.mockRejectedValueOnce(
    new AxiosError('Unavailable', 'ERR_BAD_RESPONSE', undefined, undefined, {
      status: 503,
      data: { error: 'Renderer unavailable' },
    }),
  )
  mount()
  await open()
  await userEvent.click(screen.getByRole('menuitem', { name: 'Export PDF' }))
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Renderer unavailable'))
  expect(apiClient.get).toHaveBeenCalledWith('/api/v2/pages/intro/export/pdf', {
    responseType: 'blob',
    timeout: 35000,
  })
})
