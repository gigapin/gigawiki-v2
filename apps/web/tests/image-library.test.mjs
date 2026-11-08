// @vitest-environment jsdom
import { createElement } from 'react'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { ImageEditorDialog } from '../src/components/images/ImageEditorDialog'
import { DeleteImageDialog } from '../src/components/images/ImageDialogs'
import { ImageUploader } from '../src/components/images/ImageUploader'
import { buildEdit, normalise } from '../src/lib/image-edit'
import apiClient from '../src/api/client'

// The real cropper needs layout; report a fixed crop area once mounted.
vi.mock('react-easy-crop', async () => {
  const { createElement: h, useEffect } = await import('react')
  return {
    default: function Cropper({ onCropComplete }) {
      useEffect(() => {
        onCropComplete({}, { x: 10.4, y: 5, width: 300, height: 200 })
      }, [])
      return h('div', { 'data-testid': 'cropper' })
    },
  }
})
vi.mock('../src/api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const image = {
  id: 'img-1',
  name: 'photo.png',
  url: '/uploads/photo.webp',
  width: 800,
  height: 600,
  size: 1234,
  parentId: null,
  createdAt: '2026-11-08T00:00:00.000Z',
  createdBy: { id: 'u1', name: 'Ann' },
}

function mount(element) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return render(createElement(QueryClientProvider, { client }, element))
}

beforeEach(() => vi.clearAllMocks())
afterEach(cleanup)

describe('buildEdit', () => {
  const original = { width: 800, height: 600 }
  it('omits the crop when the whole unrotated image is kept', () => {
    expect(
      buildEdit({
        rotation: 0,
        flipH: false,
        flipV: false,
        area: { x: 0, y: 0, width: 800, height: 600 },
        width: '',
        original,
      }),
    ).toEqual({ rotation: 0, flipH: false, flipV: false })
  })

  it('rounds the crop and adds a valid resize width', () => {
    expect(
      buildEdit({
        rotation: 90,
        flipH: true,
        flipV: false,
        area: { x: 1.6, y: -0.2, width: 99.5, height: 50 },
        width: '640',
        original,
      }),
    ).toEqual({
      rotation: 90,
      flipH: true,
      flipV: false,
      crop: { x: 2, y: 0, width: 100, height: 50 },
      resize: { width: 640 },
    })
  })

  it('normalises angles into (-180, 180]', () => {
    expect([normalise(270), normalise(-270), normalise(180), normalise(360)]).toEqual([
      -90, 90, 180, 0,
    ])
  })
})

it('saves the edit as a new copy and reports it', async () => {
  apiClient.post.mockResolvedValue({ data: { ...image, id: 'img-2', parentId: 'img-1' } })
  const onSaved = vi.fn()
  const onOpenChange = vi.fn()
  mount(createElement(ImageEditorDialog, { image, onSaved, onOpenChange }))
  await userEvent.click(screen.getByRole('button', { name: 'Rotate right' }))
  await userEvent.click(screen.getByRole('button', { name: 'Flip horizontally' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save as copy' }))
  await waitFor(() =>
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 'img-2' })),
  )
  expect(apiClient.post).toHaveBeenCalledWith('/api/v2/images/img-1/edit', {
    rotation: 90,
    flipH: true,
    flipV: false,
    crop: { x: 10, y: 5, width: 300, height: 200 },
  })
  expect(onOpenChange).toHaveBeenCalledWith(false)
})

it('warns about pages using an image and deletes only when confirmed', async () => {
  apiClient.get.mockResolvedValue({
    data: { pages: [{ id: 'p1', title: 'Intro', slug: 'intro', deleted: true }] },
  })
  apiClient.delete.mockResolvedValue({})
  const onOpenChange = vi.fn()
  mount(createElement(DeleteImageDialog, { image, onOpenChange }))
  expect(await screen.findByText(/Used in 1 page/)).toBeTruthy()
  expect(screen.getByText('Intro (in recycle bin)')).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: 'Delete anyway' }))
  expect(apiClient.delete).toHaveBeenCalledWith('/api/v2/images/img-1', {
    params: { force: 'true' },
  })
  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
})

it.each([
  ['without', undefined],
  ['with', vi.fn()],
])('uploads every chosen file %s an onUploaded callback', async (_, onUploaded) => {
  apiClient.post.mockResolvedValue({ data: image })
  mount(createElement(ImageUploader, { onUploaded }))
  await userEvent.upload(screen.getByLabelText('Choose images to upload'), [
    new File(['a'], 'a.png', { type: 'image/png' }),
    new File(['b'], 'b.png', { type: 'image/png' }),
  ])
  await waitFor(() => expect(apiClient.post).toHaveBeenCalledTimes(2))
  if (onUploaded) await waitFor(() => expect(onUploaded).toHaveBeenCalledTimes(2))
})
