import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { PageReaderPage } from '../src/pages/pages/PageReaderPage'
import { NewPageLocationPage } from '../src/pages/pages/NewPageLocationPage'
import { deletePage } from '../src/api/pages'
import apiClient from '../src/api/client'

const state = vi.hoisted(() => ({ user: null, navigate: vi.fn(), mutation: null, search: {} }))
vi.mock('../src/stores/auth.store', () => ({ useAuthStore: (selector) => selector(state) }))
vi.mock('../src/api/client', () => ({ default: { get: vi.fn(), delete: vi.fn() } }))
vi.mock('@tanstack/react-router', () => ({
  useParams: () => ({ slug: 'welcome' }),
  useNavigate: () => state.navigate,
  useSearch: () => state.search,
  Link: ({ children, to, params, search, ...props }) => {
    const path = to.replace(/\$(\w+)/g, (match, key) => params?.[key] ?? match)
    const href = search ? `${path}?${new URLSearchParams(search)}` : path
    return createElement('a', { ...props, href }, children)
  },
}))
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal()),
  useMutation: (options) => {
    if (!state.mutation && options.onSuccess) state.mutation = options
    return { isPending: false, isError: false, reset: vi.fn(), mutate: vi.fn() }
  },
}))
vi.mock('../src/components/pages/PageContent', () => ({
  PageContent: ({ content }) => createElement('article', null, content),
}))

const page = {
  id: 'page',
  slug: 'welcome',
  title: 'Welcome',
  content: 'Wiki content',
  visibility: 'PUBLIC',
  currentRevision: 0,
  isDraft: false,
  updatedAt: '2026-10-08T10:00:00Z',
  createdBy: { name: 'Alex' },
  project: { slug: 'guide', name: 'Guide', subject: { name: 'Engineering', slug: 'engineering' } },
  section: { slug: 'intro', title: 'Introduction' },
}

function render(role) {
  state.user = { role }
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  client.setQueryData(['page', 'welcome'], page)
  client.setQueryData(['page-navigation', '/pages/welcome/navigation', {}], {
    previous: { title: 'Before', slug: 'before' },
    next: { title: 'After', slug: 'after' },
  })
  const html = renderToStaticMarkup(
    createElement(QueryClientProvider, { client }, createElement(PageReaderPage)),
  )
  return { html, client }
}

beforeEach(() => {
  vi.clearAllMocks()
  state.mutation = null
  state.search = {}
})

it.each(['GUEST', 'EDITOR', 'ADMIN'])(
  'keeps the reader clean and actions collapsed for %s',
  (role) => {
    const { html, client } = render(role)
    expect(html).toContain('Wiki content')
    expect(html).toContain('aria-label="Page actions"')
    expect(html.includes('aria-label="create a page"')).toBe(role !== 'GUEST')
    expect(html.includes('href="/new-page?project=guide"')).toBe(role !== 'GUEST')
    expect(html).not.toContain('Delete page')
    expect(html).not.toContain('Edit page')
    expect(html).not.toContain('View history')
    expect(html).not.toContain('Tags and favorites')
    expect(html.indexOf('</article>')).toBeLessThan(html.indexOf('aria-label="Page navigation"'))
    expect(html.indexOf('aria-label="Page navigation"')).toBeLessThan(html.indexOf('<summary'))
    client.clear()
  },
)

it('opens section selection with the project and subject from the reader shortcut', () => {
  const { html, client } = render('EDITOR')
  const [, href] = html.match(/href="(\/new-page\?[^"]+)"/)
  state.search = Object.fromEntries(new URL(href, 'http://localhost').searchParams)
  client.setQueryData(['project', 'guide'], page.project)
  client.setQueryData(['sections', 'guide'], [page.section])

  const picker = renderToStaticMarkup(
    createElement(QueryClientProvider, { client }, createElement(NewPageLocationPage)),
  )
  expect(picker).toContain('Choose the section')
  expect(picker).toContain('Engineering')
  expect(picker).toContain('Guide')
  expect(picker).toContain('href="/projects/guide/sections/intro/pages/new"')
  client.clear()
})

it('uses DELETE and propagates API failures without hiding them', async () => {
  apiClient.delete.mockResolvedValueOnce({ data: { message: 'Page deleted successfully' } })
  await expect(deletePage('welcome')).resolves.toBeUndefined()
  expect(apiClient.delete).toHaveBeenCalledWith('/api/v2/pages/welcome')
  apiClient.delete.mockRejectedValueOnce(new Error('Admin access required'))
  await expect(deletePage('welcome')).rejects.toThrow('Admin access required')
})

it('returns to the original section and clears stale page data after deletion', async () => {
  const { client } = render('ADMIN')
  client.setQueryData(['pages', 'section', 'intro', 1, 10], { pages: [page] })
  client.setQueryData(['sections', 'guide'], [{ slug: 'intro', _count: { pages: 1 } }])
  client.setQueryData(['project', 'guide'], { slug: 'guide' })
  client.setQueryData(['favorites-count'], 1)
  const cachedKeys = ['pages', 'sections', 'project', 'favorites-count']
  await state.mutation.onSuccess()
  expect(state.navigate).toHaveBeenCalledWith({
    to: '/projects/$slug',
    params: { slug: 'guide' },
    search: { section: 'intro' },
  })
  expect(client.getQueryData(['page', 'welcome'])).toBeUndefined()
  for (const key of cachedKeys) {
    expect(client.getQueryCache().find({ queryKey: [key], exact: false }).state.isInvalidated).toBe(
      true,
    )
  }
  client.clear()
})
