import { Readable } from 'node:stream'

import { describe, it, expect, vi, beforeEach } from 'vitest'
import Fastify from 'fastify'
import multipart from '@fastify/multipart'
import sharp from 'sharp'

import { prisma } from '../../lib/prisma.js'
import { readFile } from '../../lib/storage.js'

import {
  uploadImage,
  deleteImage,
  serveUploadedImage,
  listImages,
  updateImage,
  editImage,
  imageUsage,
} from './imagesRoute.js'

vi.mock('../../lib/prisma.js', () => ({
  prisma: {
    image: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    page: { findMany: vi.fn() },
  },
}))

vi.mock('../../lib/storage.js', () => ({
  uploadFile: vi.fn().mockResolvedValue(undefined),
  deleteFile: vi.fn().mockResolvedValue(undefined),
  readFile: vi.fn(),
}))

vi.mock('../../config/env.js', () => ({
  env: {
    API_URL: 'http://localhost:3001',
    AWS_BUCKET: 'gigawiki',
    AWS_REGION: 'us-east-1',
    AWS_ACCESS_KEY_ID: 'test',
    AWS_SECRET_ACCESS_KEY: 'test',
    STORAGE_DRIVER: 's3',
  },
}))

const mockImage = vi.mocked(prisma.image)
const mockPage = vi.mocked(prisma.page)

// 40×20 PNG: left half red, right half blue, so crops and flips are observable.
async function testPng() {
  const half = { width: 20, height: 20, channels: 3 as const }
  return sharp({ create: { ...half, width: 40, background: '#0000ff' } })
    .composite([
      {
        input: await sharp({ create: { ...half, background: '#ff0000' } })
          .png()
          .toBuffer(),
        left: 0,
        top: 0,
      },
    ])
    .png()
    .toBuffer()
}

function multipartBody(boundary: string, filename: string, type: string, content: Buffer) {
  return Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
        `Content-Type: ${type}\r\n\r\n`,
    ),
    content,
    Buffer.from(`\r\n--${boundary}--`),
  ])
}

function buildAuthApp(role: string = 'ADMIN', userId: string = 'user-1') {
  const app = Fastify()
  app.register(multipart)
  app.decorateRequest('user', null as unknown as { id: string; email: string; role: string })
  app.addHook('preHandler', (req, _reply, done) => {
    req.user = { id: userId, email: 'test@example.com', role }
    done()
  })
  app.register(uploadImage)
  app.register(deleteImage)
  app.register(listImages)
  app.register(updateImage)
  app.register(editImage)
  app.register(imageUsage)
  return app
}

beforeEach(() => {
  vi.clearAllMocks()
})

const fakeImage = {
  id: 'img-1',
  name: 'photo.jpg',
  url: 'http://localhost:3001/uploads/img-1.webp',
  path: 'uploads/user-1/2024/01/abc1234567.webp',
  type: 'INLINE',
  createdById: 'user-1',
  updatedById: null,
  createdAt: new Date(),
  updatedAt: new Date(),
}

describe('GET /uploads/*', () => {
  it('streams only an image path recorded in the database', async () => {
    mockImage.findFirst.mockResolvedValue({ path: fakeImage.path } as never)
    vi.mocked(readFile).mockResolvedValue({
      Body: Readable.from(Buffer.from('image-bytes')),
    } as never)
    const app = Fastify()
    app.register(serveUploadedImage)
    const res = await app.inject({ method: 'GET', url: `/uploads/${fakeImage.path}` })
    expect(res.statusCode).toBe(200)
    expect(res.headers['content-type']).toBe('image/webp')
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin')
    expect(res.body).toBe('image-bytes')
    expect(readFile).toHaveBeenCalledWith(fakeImage.path, undefined)
    await app.close()
  })

  it('does not read storage for an unknown path', async () => {
    mockImage.findFirst.mockResolvedValue(null)
    const app = Fastify()
    app.register(serveUploadedImage)
    const res = await app.inject({ method: 'GET', url: '/uploads/unknown.webp' })
    expect(res.statusCode).toBe(404)
    expect(readFile).not.toHaveBeenCalled()
    await app.close()
  })

  it('returns 404 when the object no longer exists', async () => {
    mockImage.findFirst.mockResolvedValue({ path: fakeImage.path } as never)
    vi.mocked(readFile).mockRejectedValue(
      Object.assign(new Error('missing'), { name: 'NoSuchKey' }),
    )
    const app = Fastify()
    app.register(serveUploadedImage)
    expect(
      (await app.inject({ method: 'GET', url: `/uploads/${fakeImage.path}` })).statusCode,
    ).toBe(404)
    await app.close()
  })
})

describe('POST /images', () => {
  it('returns 403 for GUEST', async () => {
    const app = buildAuthApp('GUEST')
    const res = await app.inject({
      method: 'POST',
      url: '/images',
      headers: { 'content-type': 'multipart/form-data; boundary=----boundary' },
      payload: '------boundary--',
    })

    expect(res.statusCode).toBe(403)
  })

  it('returns 400 when no file is provided', async () => {
    const app = buildAuthApp('EDITOR')
    const res = await app.inject({
      method: 'POST',
      url: '/images',
      headers: { 'content-type': 'multipart/form-data; boundary=----boundary' },
      payload: '------boundary--',
    })

    expect(res.statusCode).toBe(400)
    expect(res.json().error).toMatch(/no file/i)
  })

  it('returns 400 for invalid MIME type', async () => {
    const boundary = '----testboundary'
    const body =
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="test.txt"\r\n` +
      `Content-Type: text/plain\r\n\r\n` +
      `hello world\r\n` +
      `--${boundary}--`

    const app = buildAuthApp('EDITOR')
    const res = await app.inject({
      method: 'POST',
      url: '/images',
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: body,
    })

    expect(res.statusCode).toBe(400)
    expect(res.json().error).toMatch(/invalid file type/i)
  })

  it('uploads image and returns 201', async () => {
    mockImage.create.mockResolvedValue({
      id: 'img-1',
      url: 'http://localhost:3001/uploads/img-1.webp',
    } as never)

    const boundary = '----testboundary'
    const body = multipartBody(boundary, 'photo.png', 'image/png', await testPng())

    const app = buildAuthApp('EDITOR', 'user-1')
    const res = await app.inject({
      method: 'POST',
      url: '/images',
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: body,
    })

    expect(res.statusCode).toBe(201)
    expect(res.json()).toHaveProperty('id')
    expect(res.json()).toHaveProperty('url')
    expect(mockImage.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          createdById: 'user-1',
          type: 'INLINE',
          width: 40,
          height: 20,
          name: 'photo.png',
        }),
      }),
    )
  })
})

describe('DELETE /images/:id', () => {
  it('allows owner to delete their image', async () => {
    mockImage.findFirst.mockResolvedValue({
      id: 'img-1',
      path: 'uploads/user-1/2024/01/abc.webp',
      createdById: 'user-1',
    } as never)
    mockImage.delete.mockResolvedValue(fakeImage as never)

    const { deleteFile } = await import('../../lib/storage.js')
    const app = buildAuthApp('EDITOR', 'user-1')
    const res = await app.inject({ method: 'DELETE', url: '/images/img-1' })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ message: 'Image deleted successfully' })
    expect(deleteFile).toHaveBeenCalledWith('uploads/user-1/2024/01/abc.webp', undefined)
  })

  it('allows admin to delete any image', async () => {
    mockImage.findFirst.mockResolvedValue({
      id: 'img-1',
      path: 'uploads/other-user/img.webp',
      createdById: 'other-user',
    } as never)
    mockImage.delete.mockResolvedValue(fakeImage as never)

    const app = buildAuthApp('ADMIN', 'admin-1')
    const res = await app.inject({ method: 'DELETE', url: '/images/img-1' })

    expect(res.statusCode).toBe(200)
  })

  it('returns 403 for non-owner non-admin', async () => {
    mockImage.findFirst.mockResolvedValue({
      id: 'img-1',
      path: 'uploads/other-user/img.webp',
      createdById: 'other-user',
    } as never)

    const app = buildAuthApp('EDITOR', 'user-1')
    const res = await app.inject({ method: 'DELETE', url: '/images/img-1' })

    expect(res.statusCode).toBe(403)
  })

  it('returns 404 when image does not exist', async () => {
    mockImage.findFirst.mockResolvedValue(null)

    const app = buildAuthApp('ADMIN')
    const res = await app.inject({ method: 'DELETE', url: '/images/ghost' })

    expect(res.statusCode).toBe(404)
  })
})

describe('GET /images', () => {
  it('returns 403 for GUEST', async () => {
    const res = await buildAuthApp('GUEST').inject({ method: 'GET', url: '/images' })
    expect(res.statusCode).toBe(403)
  })

  it('lists only the caller inline images by default', async () => {
    mockImage.findMany.mockResolvedValue([{ id: 'img-1' }] as never)
    mockImage.count.mockResolvedValue(1)
    const res = await buildAuthApp('EDITOR', 'user-1').inject({
      method: 'GET',
      url: '/images?q=cat&page=2&limit=10',
    })
    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ data: [{ id: 'img-1' }], total: 1, page: 2, limit: 10 })
    expect(mockImage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          type: 'INLINE',
          createdById: 'user-1',
          name: { contains: 'cat', mode: 'insensitive' },
        },
        skip: 10,
        take: 10,
      }),
    )
  })

  it('drops the owner filter for scope=all', async () => {
    mockImage.findMany.mockResolvedValue([])
    mockImage.count.mockResolvedValue(0)
    await buildAuthApp('EDITOR').inject({ method: 'GET', url: '/images?scope=all' })
    expect(mockImage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { type: 'INLINE' } }),
    )
  })
})

describe('PATCH /images/:id', () => {
  it('lets the owner rename', async () => {
    mockImage.findFirst.mockResolvedValue({ id: 'img-1', createdById: 'user-1' } as never)
    mockImage.update.mockResolvedValue({ id: 'img-1', name: 'New' } as never)
    const res = await buildAuthApp('EDITOR', 'user-1').inject({
      method: 'PATCH',
      url: '/images/img-1',
      payload: { name: '  New ' },
    })
    expect(res.statusCode).toBe(200)
    expect(mockImage.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { name: 'New', updatedById: 'user-1' } }),
    )
  })

  it('forbids another editor', async () => {
    mockImage.findFirst.mockResolvedValue({ id: 'img-1', createdById: 'other' } as never)
    const res = await buildAuthApp('EDITOR', 'user-1').inject({
      method: 'PATCH',
      url: '/images/img-1',
      payload: { name: 'New' },
    })
    expect(res.statusCode).toBe(403)
  })

  it('lets an admin rename any image', async () => {
    mockImage.findFirst.mockResolvedValue({ id: 'img-1', createdById: 'other' } as never)
    mockImage.update.mockResolvedValue({ id: 'img-1' } as never)
    const res = await buildAuthApp('ADMIN', 'admin').inject({
      method: 'PATCH',
      url: '/images/img-1',
      payload: { name: 'New' },
    })
    expect(res.statusCode).toBe(200)
  })
})

describe('POST /images/:id/edit', () => {
  async function edit(payload: object, role = 'EDITOR') {
    mockImage.findFirst.mockResolvedValue({
      id: 'img-1',
      name: 'photo.png',
      path: fakeImage.path,
      storageDriver: 's3',
    } as never)
    vi.mocked(readFile).mockResolvedValue({ Body: Readable.from(await testPng()) } as never)
    mockImage.create.mockImplementation(((args: { data: object }) =>
      Promise.resolve({ id: 'img-2', ...args.data })) as never)
    return buildAuthApp(role, 'user-2').inject({
      method: 'POST',
      url: '/images/img-1/edit',
      payload,
    })
  }

  async function storedImage() {
    const { uploadFile } = await import('../../lib/storage.js')
    const buffer = vi.mocked(uploadFile).mock.calls[0][1] as Buffer
    return sharp(buffer)
  }

  it('creates a cropped copy owned by the caller', async () => {
    const res = await edit({ crop: { x: 20, y: 0, width: 20, height: 10 } })
    expect(res.statusCode).toBe(201)
    expect(mockImage.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          parentId: 'img-1',
          createdById: 'user-2',
          name: 'photo (edited)',
          width: 20,
          height: 10,
        }),
      }),
    )
    const { dominant } = await (await storedImage()).stats()
    expect(dominant.b).toBeGreaterThan(200)
    expect(dominant.r).toBeLessThan(50)
  })

  it('rotates before cropping and flips after', async () => {
    const res = await edit({ rotation: 90, flipH: true })
    expect(res.statusCode).toBe(201)
    const meta = await (await storedImage()).metadata()
    expect([meta.width, meta.height]).toEqual([20, 40])
  })

  it('resizes without enlarging', async () => {
    await edit({ resize: { width: 20 } })
    expect((await (await storedImage()).metadata()).width).toBe(20)
  })

  it('clamps a one-pixel rounding overflow', async () => {
    const res = await edit({ crop: { x: 20, y: 0, width: 21, height: 20 } })
    expect(res.statusCode).toBe(201)
    expect((await (await storedImage()).metadata()).width).toBe(20)
  })

  it('rejects a crop outside the image', async () => {
    const res = await edit({ crop: { x: 30, y: 0, width: 20, height: 10 } })
    expect(res.statusCode).toBe(400)
    expect(mockImage.create).not.toHaveBeenCalled()
  })

  it('returns 403 for GUEST', async () => {
    expect((await edit({}, 'GUEST')).statusCode).toBe(403)
  })
})

describe('GET /images/:id/usage', () => {
  it('lists pages that embed the image URL', async () => {
    mockImage.findFirst.mockResolvedValue({ url: fakeImage.url, createdById: 'user-1' } as never)
    mockPage.findMany.mockResolvedValue([
      { id: 'p1', title: 'Intro', slug: 'intro', deletedAt: null },
      { id: 'p2', title: 'Old', slug: 'old', deletedAt: new Date() },
    ] as never)
    const res = await buildAuthApp('EDITOR', 'user-1').inject({
      method: 'GET',
      url: '/images/img-1/usage',
    })
    expect(res.statusCode).toBe(200)
    expect(res.json().pages).toEqual([
      { id: 'p1', title: 'Intro', slug: 'intro', deleted: false },
      { id: 'p2', title: 'Old', slug: 'old', deleted: true },
    ])
  })
})

describe('DELETE /images/:id usage guard', () => {
  beforeEach(() => {
    mockImage.findFirst.mockResolvedValue({
      id: 'img-1',
      url: fakeImage.url,
      type: 'INLINE',
      path: fakeImage.path,
      createdById: 'user-1',
    } as never)
    mockPage.findMany.mockResolvedValue([
      { id: 'p1', title: 'Intro', slug: 'intro', deletedAt: null },
    ] as never)
  })

  it('returns 409 with the pages when the image is in use', async () => {
    const res = await buildAuthApp('EDITOR', 'user-1').inject({
      method: 'DELETE',
      url: '/images/img-1',
    })
    expect(res.statusCode).toBe(409)
    expect(res.json().pages).toHaveLength(1)
    expect(mockImage.delete).not.toHaveBeenCalled()
  })

  it('deletes anyway with force=true', async () => {
    mockImage.delete.mockResolvedValue(fakeImage as never)
    const res = await buildAuthApp('EDITOR', 'user-1').inject({
      method: 'DELETE',
      url: '/images/img-1?force=true',
    })
    expect(res.statusCode).toBe(200)
    expect(mockPage.findMany).not.toHaveBeenCalled()
  })
})
