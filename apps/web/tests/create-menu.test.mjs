// @vitest-environment jsdom
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { Topbar } from '../src/components/layout/Topbar'
import { Sidebar } from '../src/components/layout/Sidebar'
import { useAuthStore } from '../src/stores/auth.store'
import apiClient from '../src/api/client'

const fixture = vi.hoisted(() => ({ navigate: vi.fn() }))
vi.mock('@tanstack/react-router', async () => {
  const React = await import('react')
  return {
    useNavigate: () => fixture.navigate,
    useMatches: () => [],
    useRouterState: ({ select }) => select({ location: { pathname: '/' } }),
    Link: React.forwardRef(({ children, to, params, search, ...props }, ref) =>
      React.createElement(
        'a',
        { ...props, ref, href: to.replace('$slug', params?.slug ?? '') },
        children,
      ),
    ),
  }
})
vi.mock('../src/components/layout/SearchModal', () => ({ SearchModal: () => null }))
vi.mock('../src/api/client', () => ({ default: { get: vi.fn(), post: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

let client
const subjects = [{ id: 's', slug: 'reference', name: 'Reference', _count: { projects: 0 } }]
beforeEach(() => {
  vi.resetAllMocks()
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.scrollIntoView = vi.fn()
  useAuthStore.setState({ user: { id: 'me', role: 'EDITOR', name: 'Editor' } })
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  apiClient.get.mockResolvedValue({ data: { subjects, total: 1 } })
  apiClient.post.mockImplementation(async (url, body) => ({
    data: { ...body, id: 'new', slug: url.endsWith('subjects') ? 'new-subject' : 'new-project' },
  }))
})
afterEach(() => {
  cleanup()
  client.clear()
})
function mount(Component = Topbar, props = {}) {
  render(createElement(QueryClientProvider, { client }, createElement(Component, props)))
}
async function choose(name) {
  await userEvent.click(screen.getByRole('button', { name: 'Create menu' }))
  await userEvent.click(screen.getByRole('menuitem', { name }))
}

it.each(['EDITOR', 'ADMIN'])('offers working creation actions for %s', async (role) => {
  useAuthStore.setState({ user: { id: 'me', role, name: role } })
  mount()
  await userEvent.click(screen.getByRole('button', { name: 'Create menu' }))
  expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
    'New page',
    'New project',
    'New subject',
  ])
  await userEvent.click(screen.getByRole('menuitem', { name: 'New page' }))
  expect(fixture.navigate).toHaveBeenCalledWith({ to: '/new-page' })
  expect(screen.queryByRole('menu')).toBeNull()
})

it('does not expose creation to Guest', () => {
  useAuthStore.setState({ user: { id: 'guest', role: 'GUEST', name: 'Guest' } })
  mount()
  expect(screen.queryByRole('button', { name: 'Create menu' })).toBeNull()
})

it('creates a subject from the topbar and opens the saved subject', async () => {
  mount()
  await choose('New subject')
  await userEvent.type(screen.getByLabelText('Name'), 'New subject')
  await userEvent.click(screen.getByRole('button', { name: 'Create subject' }))
  await waitFor(() =>
    expect(fixture.navigate).toHaveBeenCalledWith({
      to: '/subjects/$slug',
      params: { slug: 'new-subject' },
    }),
  )
  expect(apiClient.post).toHaveBeenCalledWith(
    '/api/v2/subjects',
    expect.objectContaining({
      name: 'New subject',
      visibility: 'PUBLIC',
    }),
  )
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('requires a subject before creating a project and opens the saved project', async () => {
  mount()
  await choose('New project')
  await userEvent.type(screen.getByLabelText('Name'), 'New project')
  expect(screen.getByRole('button', { name: 'Create project' }).disabled).toBe(true)
  expect(apiClient.post).not.toHaveBeenCalled()
  await screen.findByRole('option', { name: 'Reference' })
  await userEvent.selectOptions(screen.getByLabelText('Subject'), 's')
  await userEvent.click(screen.getByRole('button', { name: 'Create project' }))
  await waitFor(() =>
    expect(fixture.navigate).toHaveBeenCalledWith({
      to: '/projects/$slug',
      params: { slug: 'new-project' },
    }),
  )
  expect(apiClient.post).toHaveBeenCalledWith(
    '/api/v2/projects',
    expect.objectContaining({
      name: 'New project',
      subjectId: 's',
    }),
  )
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('retains project input after a save error and permits retry', async () => {
  apiClient.post.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({
    data: { id: 'new', slug: 'new-project' },
  })
  mount()
  await choose('New project')
  await screen.findByRole('option', { name: 'Reference' })
  await userEvent.selectOptions(screen.getByLabelText('Subject'), 's')
  await userEvent.type(screen.getByLabelText('Name'), 'Project retry')
  await userEvent.click(screen.getByRole('button', { name: 'Create project' }))
  await screen.findByRole('alert')
  expect(screen.getByLabelText('Name').value).toBe('Project retry')
  expect(screen.getByLabelText('Subject').value).toBe('s')
  expect(fixture.navigate).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Create project' }))
  await waitFor(() => expect(fixture.navigate).toHaveBeenCalledOnce())
})

it('handles unavailable and empty subject lists without submitting an invalid project', async () => {
  apiClient.get.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({
    data: { subjects: [], total: 0 },
  })
  mount()
  await choose('New project')
  await screen.findByRole('alert')
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await screen.findByText('No subjects available. Create a subject before adding a project.')
  await userEvent.type(screen.getByLabelText('Name'), 'Project')
  expect(screen.getByRole('button', { name: 'Create project' }).disabled).toBe(true)
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(apiClient.post).not.toHaveBeenCalled()
  await choose('New subject')
  expect(screen.getByRole('dialog')).toBeTruthy()
})

it.each([false, true])(
  'keeps sidebar navigation without global Projects/Tags links, collapsed=%s',
  async (collapsed) => {
    mount(Sidebar, { collapsed, onToggleCollapse: vi.fn() })
    await screen.findByRole('link', { name: /^Reference/ })
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Activities' }).getAttribute('href')).toBe(
      '/activities',
    )
    expect(screen.queryByRole('link', { name: 'Projects' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Tags' })).toBeNull()
  },
)
