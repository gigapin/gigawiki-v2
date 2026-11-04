// @vitest-environment jsdom
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { PageTagsDialog } from '../src/components/pages/PageTagsDialog'
import apiClient from '../src/api/client'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }) => createElement('a', { href: to }, children),
}))
const session = vi.hoisted(() => ({ user: { id: 'me', role: 'EDITOR' } }))
vi.mock('../src/stores/auth.store', () => ({ useAuthStore: (selector) => selector(session) }))
vi.mock('../src/api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }))
const page = {
  id: 'p',
  slug: 'intro',
  title: 'Introduction',
  tags: [{ id: 't', name: 'wiki', userId: 'me' }],
}
let client
beforeEach(() => {
  vi.clearAllMocks()
  session.user = { id: 'me', role: 'EDITOR' }
  apiClient.get.mockResolvedValue({ data: [{ id: 'suggestion', name: 'react' }] })
  apiClient.post.mockResolvedValue({ data: {} })
  apiClient.delete.mockResolvedValue({ data: {} })
})
afterEach(() => {
  cleanup()
  client.clear()
})
function mount(value = page) {
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  client.setQueryData(['page', page.slug], value)
  client.setQueryData(['tags-catalog', 'catalog'], {})
  const close = vi.fn()
  render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(PageTagsDialog, { page: value, onClose: close }),
    ),
  )
  return close
}
it('lets Guests read tags without exposing other users tag controls or a favorite button', () => {
  session.user = { id: 'guest', role: 'GUEST' }
  mount()
  expect(screen.getByRole('dialog')).toBeTruthy()
  expect(screen.getByRole('link', { name: 'wiki' })).toBeTruthy()
  expect(screen.queryByRole('combobox', { name: 'New tag' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Remove tag wiki' })).toBeNull()
  expect(screen.queryByRole('button', { name: /favorite/i })).toBeNull()
})
it('normalizes tags, rejects duplicates and refreshes the page and catalog after changes', async () => {
  mount()
  const input = screen.getByRole('combobox', { name: 'New tag' })
  await userEvent.type(input, ' WIKI ')
  expect(screen.getByRole('button', { name: 'Add tag' }).disabled).toBe(true)
  await userEvent.clear(input)
  await userEvent.type(input, ' React ')
  await userEvent.click(screen.getByRole('button', { name: 'Add tag' }))
  await waitFor(() => expect(input.value).toBe(''))
  expect(apiClient.post).toHaveBeenCalledWith('/api/v2/tags', { pageId: 'p', name: 'react' })
  expect(client.getQueryState(['page', 'intro']).isInvalidated).toBe(true)
  expect(client.getQueryState(['tags-catalog', 'catalog']).isInvalidated).toBe(true)
  await userEvent.click(screen.getByRole('button', { name: 'Remove tag wiki' }))
  expect(apiClient.delete).toHaveBeenCalledWith('/api/v2/tags/t')
})
it('preserves the ten-tag limit and Admin removal of tags owned by others', () => {
  session.user = { id: 'admin', role: 'ADMIN' }
  mount({
    ...page,
    tags: Array.from({ length: 10 }, (_, i) => ({
      id: String(i),
      name: 'tag' + i,
      userId: 'other',
    })),
  })
  expect(screen.queryByRole('combobox', { name: 'New tag' })).toBeNull()
  expect(screen.getByText('Maximum 10 tags per page')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Remove tag tag0' })).toBeTruthy()
})
it('keeps a failed tag submission available for retry inside the dialog', async () => {
  apiClient.post.mockRejectedValueOnce(new Error('offline'))
  mount()
  const input = screen.getByRole('combobox', { name: 'New tag' })
  await userEvent.type(input, ' React ')
  await userEvent.click(screen.getByRole('button', { name: 'Add tag' }))
  await screen.findByRole('alert')
  expect(input.value).toBe(' React ')
  await userEvent.click(screen.getByRole('button', { name: 'Add tag' }))
  await waitFor(() => expect(input.value).toBe(''))
})
