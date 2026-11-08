import { FastifyInstance } from 'fastify'
import { ImageType } from '@prisma/client'
import sharp from 'sharp'
import { nanoid } from 'nanoid'
import { EditImageSchema, ListImagesQuerySchema, UpdateImageSchema } from 'shared/schemas'

import { prisma } from '../../lib/prisma.js'
import { uploadFile, deleteFile, readFile } from '../../lib/storage.js'
import { env } from '../../config/env.js'

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

type ImageIdParams = { id: string }
type UploadQuery = { type?: string }
type RequestUser = { id: string; role: string }

const libraryImageSelect = {
  id: true,
  name: true,
  url: true,
  width: true,
  height: true,
  size: true,
  parentId: true,
  createdAt: true,
  createdBy: { select: { id: true, name: true } },
} as const

async function storeWebp(
  pipeline: sharp.Sharp,
  user: RequestUser,
  meta: { name: string; type: ImageType; parentId?: string },
) {
  const { data, info } = await pipeline.webp({ quality: 80 }).toBuffer({
    resolveWithObject: true,
  })
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const key = `uploads/${user.id}/${year}/${month}/${nanoid(10)}.webp`

  await uploadFile(key, data, 'image/webp')

  return prisma.image.create({
    data: {
      name: meta.name || key,
      url: `${env.API_URL.replace(/\/$/, '')}/uploads/${key}`,
      path: key,
      storageDriver: env.STORAGE_DRIVER,
      type: meta.type,
      width: info.width,
      height: info.height,
      size: info.size,
      parentId: meta.parentId,
      createdById: user.id,
    },
    select: libraryImageSelect,
  })
}

async function readImageBuffer(path: string, driver: string) {
  const file = await readFile(path, driver as 's3' | 'local')
  if (!file.Body) throw Object.assign(new Error('Image not found'), { name: 'NoSuchKey' })
  const chunks: Buffer[] = []
  for await (const chunk of file.Body as AsyncIterable<Uint8Array>) chunks.push(Buffer.from(chunk))
  return Buffer.concat(chunks)
}

// Pages embed images by absolute URL; match the same encodings the image audit accepts.
async function findImageUsage(url: string) {
  const escaped = url.replaceAll('&', '&amp;')
  const pages = await prisma.page.findMany({
    where: {
      OR: [
        { content: { contains: url } },
        ...(escaped !== url ? [{ content: { contains: escaped } }] : []),
      ],
    },
    select: { id: true, title: true, slug: true, deletedAt: true },
    orderBy: { title: 'asc' },
  })
  return pages.map(({ deletedAt, ...page }) => ({ ...page, deleted: deletedAt !== null }))
}

function canManage(image: { createdById: string }, user: RequestUser) {
  return image.createdById === user.id || user.role === 'ADMIN'
}

// Uploaded assets follow the existing public-read storage policy. Resolve only
// paths recorded in the database rather than exposing arbitrary bucket keys.
export async function serveUploadedImage(fastify: FastifyInstance) {
  fastify.get<{ Params: { '*': string } }>('/uploads/*', async (req, reply) => {
    const image = await prisma.image.findFirst({
      where: { path: req.params['*'] },
      select: { path: true, storageDriver: true },
    })
    if (!image) return reply.status(404).send({ error: 'Image not found' })
    try {
      const file = await readFile(image.path, image.storageDriver as 's3' | 'local')
      if (!file.Body) return reply.status(404).send({ error: 'Image not found' })
      return reply
        .type('image/webp')
        .header('X-Content-Type-Options', 'nosniff')
        .header('Cross-Origin-Resource-Policy', 'cross-origin')
        .send(file.Body)
    } catch (error) {
      if (error instanceof Error && error.name === 'NoSuchKey')
        return reply.status(404).send({ error: 'Image not found' })
      throw error
    }
  })
}

export async function uploadImage(fastify: FastifyInstance) {
  fastify.post<{ Querystring: UploadQuery }>('/images', async (req, reply) => {
    if (req.user.role === 'GUEST') {
      return reply.status(403).send({ error: 'Editor or Admin role required' })
    }

    const data = await req.file()
    if (!data) {
      return reply.status(400).send({ error: 'No file provided' })
    }

    if (!ALLOWED_MIME.includes(data.mimetype)) {
      return reply.status(400).send({ error: 'Invalid file type. Allowed: jpeg, png, webp, gif' })
    }

    const imageType = (req.query.type?.toUpperCase() as ImageType) ?? ImageType.INLINE
    const buffer = await data.toBuffer()

    const resized =
      imageType === ImageType.AVATAR
        ? sharp(buffer).resize(200, 200, { fit: 'cover' })
        : sharp(buffer).resize({ width: 2000, withoutEnlargement: true })

    const image = await storeWebp(resized, req.user, {
      name: data.filename ?? '',
      type: imageType,
    })

    return reply.status(201).send(image)
  })
}

export async function listImages(fastify: FastifyInstance) {
  fastify.get('/images', async (req, reply) => {
    if (req.user.role === 'GUEST') {
      return reply.status(403).send({ error: 'Editor or Admin role required' })
    }
    const { scope, q, page, limit } = ListImagesQuerySchema.parse(req.query)
    const where = {
      type: ImageType.INLINE,
      ...(scope === 'mine' ? { createdById: req.user.id } : {}),
      ...(q ? { name: { contains: q, mode: 'insensitive' as const } } : {}),
    }
    const [images, total] = await Promise.all([
      prisma.image.findMany({
        where,
        select: libraryImageSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.image.count({ where }),
    ])
    return reply.status(200).send({ data: images, total, page, limit })
  })
}

export async function updateImage(fastify: FastifyInstance) {
  fastify.patch<{ Params: ImageIdParams }>('/images/:id', async (req, reply) => {
    const { name } = UpdateImageSchema.parse(req.body)
    const image = await prisma.image.findFirst({
      where: { id: req.params.id },
      select: { id: true, createdById: true },
    })
    if (!image) return reply.status(404).send({ error: 'Image not found' })
    if (!canManage(image, req.user)) return reply.status(403).send({ error: 'Forbidden' })

    const updated = await prisma.image.update({
      where: { id: image.id },
      data: { name, updatedById: req.user.id },
      select: libraryImageSelect,
    })
    return reply.status(200).send(updated)
  })
}

export async function editImage(fastify: FastifyInstance) {
  fastify.post<{ Params: ImageIdParams }>('/images/:id/edit', async (req, reply) => {
    if (req.user.role === 'GUEST') {
      return reply.status(403).send({ error: 'Editor or Admin role required' })
    }
    const edit = EditImageSchema.parse(req.body)
    const image = await prisma.image.findFirst({
      where: { id: req.params.id, type: ImageType.INLINE },
      select: { id: true, name: true, path: true, storageDriver: true },
    })
    if (!image) return reply.status(404).send({ error: 'Image not found' })

    let source: Buffer
    try {
      source = await readImageBuffer(image.path, image.storageDriver)
    } catch (error) {
      if (error instanceof Error && error.name === 'NoSuchKey')
        return reply.status(404).send({ error: 'Image not found' })
      throw error
    }

    // Rotate first: the crop rectangle is expressed in the rotated bounding box,
    // which is what the client cropper reports.
    const rotated = await sharp(source)
      .rotate(edit.rotation, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer({ resolveWithObject: true })

    let pipeline = sharp(rotated.data)
    if (edit.crop) {
      // The cropper and sharp may round the rotated bounding box differently by a pixel.
      const { width: maxW, height: maxH } = rotated.info
      const { x, y } = edit.crop
      if (
        x >= maxW ||
        y >= maxH ||
        x + edit.crop.width > maxW + 2 ||
        y + edit.crop.height > maxH + 2
      ) {
        return reply.status(400).send({ error: 'Crop area is outside the image' })
      }
      const width = Math.min(edit.crop.width, maxW - x)
      const height = Math.min(edit.crop.height, maxH - y)
      pipeline = pipeline.extract({ left: x, top: y, width, height })
    }
    if (edit.flipH) pipeline = pipeline.flop()
    if (edit.flipV) pipeline = pipeline.flip()
    if (edit.resize)
      pipeline = pipeline.resize({ width: edit.resize.width, withoutEnlargement: true })

    const derived = await storeWebp(pipeline, req.user, {
      name: `${image.name.replace(/\.[a-z0-9]+$/i, '')} (edited)`,
      type: ImageType.INLINE,
      parentId: image.id,
    })
    return reply.status(201).send(derived)
  })
}

export async function imageUsage(fastify: FastifyInstance) {
  fastify.get<{ Params: ImageIdParams }>('/images/:id/usage', async (req, reply) => {
    const image = await prisma.image.findFirst({
      where: { id: req.params.id },
      select: { url: true, createdById: true },
    })
    if (!image) return reply.status(404).send({ error: 'Image not found' })
    if (!canManage(image, req.user)) return reply.status(403).send({ error: 'Forbidden' })
    return reply.status(200).send({ pages: await findImageUsage(image.url) })
  })
}

export async function deleteImage(fastify: FastifyInstance) {
  fastify.delete<{ Params: ImageIdParams; Querystring: { force?: string } }>(
    '/images/:id',
    async (req, reply) => {
      const { id } = req.params

      const image = await prisma.image.findFirst({
        where: { id },
        select: {
          id: true,
          url: true,
          type: true,
          path: true,
          createdById: true,
          storageDriver: true,
        },
      })

      if (!image) {
        return reply.status(404).send({ error: 'Image not found' })
      }

      const isOwner = image.createdById === req.user.id
      const isAdmin = req.user.role === 'ADMIN'

      if (!isOwner && !isAdmin) {
        return reply.status(403).send({ error: 'Forbidden' })
      }

      if (image.type === ImageType.INLINE && req.query.force !== 'true') {
        const pages = await findImageUsage(image.url)
        if (pages.length > 0) {
          return reply.status(409).send({ error: 'Image is used by pages', pages })
        }
      }

      await deleteFile(image.path, image.storageDriver as 's3' | 'local')
      await prisma.image.delete({ where: { id } })

      return reply.status(200).send({ message: 'Image deleted successfully' })
    },
  )
}
