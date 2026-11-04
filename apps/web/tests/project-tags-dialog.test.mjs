// @vitest-environment jsdom
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'

import { ProjectTagsDialog } from '../src/components/projects/ProjectTagsDialog'
import apiClient from '../src/api/client'

vi.mock('../src/api/client', () => ({ default: { post: vi.fn() } }))
let client
beforeEach(() => {
  vi.resetAllMocks()
  client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  apiClient.post.mockResolvedValue({ data: {} })
})
afterEach(() => {
  cleanup()
  client.clear()
})

function mount(tags = []) {
  const onClose = vi.fn()
  render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(ProjectTagsDialog, {
        project: { id: 'project', slug: 'guide', tags },
        onClose,
      }),
    ),
  )
  return onClose
}

it('adds multiple normalized project tags while skipping existing names and duplicates', async () => {
  const close = mount([{ id: 'existing', name: 'Backend' }])
  await userEvent.type(screen.getByLabelText('Tags'), 'backend, Design\nDESIGN; docs')
  await userEvent.click(screen.getByRole('button', { name: 'Add tags' }))
  await waitFor(() => expect(close).toHaveBeenCalledOnce())
  expect(apiClient.post.mock.calls).toEqual([
    ['/api/v2/tags', { projectId: 'project', name: 'design' }],
    ['/api/v2/tags', { projectId: 'project', name: 'docs' }],
  ])
})

it('retries only unsaved names after a partial failure', async () => {
  const close = mount()
  apiClient.post
    .mockResolvedValueOnce({ data: {} })
    .mockRejectedValueOnce(new AxiosError('Offline'))
  await userEvent.type(screen.getByLabelText('Tags'), 'design, docs')
  await userEvent.click(screen.getByRole('button', { name: 'Add tags' }))
  await screen.findByRole('alert')
  expect(screen.getByLabelText('Tags').value).toBe('docs')
  expect(close).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Add tags' }))
  await waitFor(() => expect(close).toHaveBeenCalledOnce())
  expect(apiClient.post.mock.calls.map(([, body]) => body.name)).toEqual(['design', 'docs', 'docs'])
})

it('rejects a batch beyond remaining capacity before saving any tag', async () => {
  mount(Array.from({ length: 9 }, (_, index) => ({ id: String(index), name: 'old-' + index })))
  await userEvent.type(screen.getByLabelText('Tags'), 'design, docs')
  await userEvent.click(screen.getByRole('button', { name: 'Add tags' }))
  expect((await screen.findByRole('alert')).textContent).toContain('1 more tag')
  expect(apiClient.post).not.toHaveBeenCalled()
})

it('rejects an overlong name and lets the user cancel without requests', async () => {
  const close = mount()
  await userEvent.type(screen.getByLabelText('Tags'), 'a'.repeat(51))
  await userEvent.click(screen.getByRole('button', { name: 'Add tags' }))
  expect((await screen.findByRole('alert')).textContent).toContain('50 characters')
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(close).toHaveBeenCalledOnce()
  expect(apiClient.post).not.toHaveBeenCalled()
})
