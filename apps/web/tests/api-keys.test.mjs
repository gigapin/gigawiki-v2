// @vitest-environment jsdom
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { ApiKeysPage } from '../src/pages/settings/ApiKeysPage'
import { useAuthStore } from '../src/stores/auth.store'
import apiClient from '../src/api/client'

vi.mock('../src/api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }))
const base = '/api/v2/users/me/api-keys'
const secret = 'gwk_test-one-time-secret'
const summary = {
  id: 'key-1',
  name: 'Docs',
  prefix: 'gwk_test',
  createdAt: '2026-11-04T10:00:00Z',
  revokedAt: null,
  projectIds: ['p1'],
}
let client, listed
beforeEach(() => {
  vi.resetAllMocks()
  listed = []
  useAuthStore.setState({ user: { id: 'owner', role: 'EDITOR' } })
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  apiClient.get.mockImplementation(async (url) => ({
    data:
      url === base
        ? { apiKeys: listed }
        : { projects: [{ id: 'p1', name: 'Guide', slug: 'guide' }], total: 1 },
  }))
  apiClient.post.mockImplementation(async () => {
    listed = [summary]
    return { data: { apiKey: summary, secret } }
  })
  apiClient.delete.mockImplementation(async () => {
    listed = [{ ...summary, revokedAt: '2026-11-04T11:00:00Z' }]
    return { data: undefined }
  })
})
afterEach(() => {
  cleanup()
  client.clear()
})
function mount() {
  return render(createElement(QueryClientProvider, { client }, createElement(ApiKeysPage)))
}
async function create() {
  await userEvent.type(screen.getByLabelText('Name'), 'Docs')
  await userEvent.click(await screen.findByLabelText('Guide'))
  await userEvent.click(screen.getByRole('button', { name: 'Create API key' }))
  return screen.findByLabelText('API key secret')
}
it('creates and copies the secret once without putting it in the query or mutation cache', async () => {
  const user = userEvent.setup()
  mount()
  const input = await create()
  expect(input.value).toBe(secret)
  expect(apiClient.post).toHaveBeenCalledWith(base, { name: 'Docs', projectIds: ['p1'] })
  await user.click(screen.getByRole('button', { name: 'Copy API key' }))
  expect(await navigator.clipboard.readText()).toBe(secret)
  await user.click(screen.getByRole('button', { name: 'Done' }))
  expect(screen.queryByLabelText('API key secret')).toBeNull()
  expect(
    JSON.stringify(
      client
        .getQueryCache()
        .getAll()
        .map((q) => q.state),
    ),
  ).not.toContain(secret)
  expect(
    JSON.stringify(
      client
        .getMutationCache()
        .getAll()
        .map((m) => m.state),
    ),
  ).not.toContain(secret)
  cleanup()
  mount()
  expect(await screen.findByRole('heading', { name: 'Docs' })).toBeTruthy()
  expect(screen.queryByLabelText('API key secret')).toBeNull()
})
it('requires confirmation and shows revoked state after revocation', async () => {
  listed = [summary]
  mount()
  await userEvent.click(await screen.findByRole('button', { name: 'Revoke Docs' }))
  expect(apiClient.delete).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(apiClient.delete).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Revoke Docs' }))
  await userEvent.click(screen.getByRole('button', { name: 'Confirm revocation' }))
  await waitFor(() => expect(apiClient.delete).toHaveBeenCalledWith(base + '/key-1'))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Revoke Docs' })).toBeNull())
  expect(screen.getByText(/Revoked/)).toBeTruthy()
})
it('loads all project selection pages', async () => {
  apiClient.get.mockImplementation(async (url, config) => {
    if (url === base) return { data: { apiKeys: [] } }
    return {
      data: {
        total: 101,
        projects:
          config.params.page === 1
            ? Array.from({ length: 100 }, (_, i) => ({ id: `p${i}`, name: `Project ${i}` }))
            : [{ id: 'last', name: 'Last project' }],
      },
    }
  })
  mount()
  expect(await screen.findByLabelText('Last project')).toBeTruthy()
  expect(apiClient.get).toHaveBeenCalledWith(
    base + '/projects',
    expect.objectContaining({ params: { page: 2, limit: 100 } }),
  )
})
it('preserves the form after a create error', async () => {
  apiClient.post.mockRejectedValueOnce(new Error('Offline'))
  mount()
  await userEvent.type(screen.getByLabelText('Name'), 'Docs')
  await userEvent.click(await screen.findByLabelText('Guide'))
  await userEvent.click(screen.getByRole('button', { name: 'Create API key' }))
  await screen.findByRole('alert')
  expect(screen.getByLabelText('Name').value).toBe('Docs')
  expect(screen.getByLabelText('Guide').checked).toBe(true)
})
it('denies direct Guest rendering without fetching data', async () => {
  useAuthStore.setState({ user: { id: 'guest', role: 'GUEST' } })
  mount()
  expect(screen.getByRole('alert').textContent).toContain('Editor or Admin')
  expect(apiClient.get).not.toHaveBeenCalled()
})
it('erases the secret on account change', async () => {
  mount()
  await create()
  act(() => useAuthStore.setState({ user: { id: 'other', role: 'EDITOR' } }))
  expect(screen.queryByLabelText('API key secret')).toBeNull()
})
it('does not reveal a pending secret after leaving the page', async () => {
  let complete
  apiClient.post.mockImplementation(
    () =>
      new Promise((resolve) => {
        complete = resolve
      }),
  )
  const mounted = mount()
  await userEvent.type(screen.getByLabelText('Name'), 'Docs')
  await userEvent.click(await screen.findByLabelText('Guide'))
  await userEvent.click(screen.getByRole('button', { name: 'Create API key' }))
  mounted.unmount()
  await act(async () => complete({ data: { apiKey: summary, secret } }))
  mount()
  expect(screen.queryByLabelText('API key secret')).toBeNull()
  expect(
    JSON.stringify(
      client
        .getMutationCache()
        .getAll()
        .map((m) => m.state),
    ),
  ).not.toContain(secret)
})
it('prevents empty selection and offers recovery after project loading failure', async () => {
  apiClient.get
    .mockRejectedValueOnce(new Error('Offline'))
    .mockRejectedValueOnce(new Error('Offline'))
  mount()
  await screen.findByRole('button', { name: 'Retry projects' })
  expect(screen.getByRole('button', { name: 'Create API key' }).disabled).toBe(true)
  await userEvent.click(screen.getByRole('button', { name: 'Retry projects' }))
  expect(await screen.findByLabelText('Guide')).toBeTruthy()
})
