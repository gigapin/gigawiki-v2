import { FastifyInstance } from 'fastify'
import { z } from 'zod'

import { prisma } from '../../lib/prisma.js'

type PaginationQuery = { page?: string; limit?: string; resource?: string }
type ToggleFavoriteBody = {
  pageId?: string
  projectId?: string
  sectionId?: string
}

export async function fetchFavorites(fastify: FastifyInstance) {
  fastify.get<{ Querystring: PaginationQuery }>('/favorites', async (req, reply) => {
    const parsed = z
      .object({
        page: z.coerce.number().int().min(1).max(1000000).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        resource: z.enum(['all', 'page']).default('all'),
      })
      .safeParse(req.query)
    if (!parsed.success) return reply.status(400).send({ error: 'Invalid favorites query' })
    const { page, limit, resource } = parsed.data
    const skip = (page - 1) * limit
    const where = { userId: req.user.id, ...(resource === 'page' ? { pageId: { not: null } } : {}) }

    const [favorites, total] = await Promise.all([
      prisma.favorite.findMany({
        where,
        include: {
          page: { select: { id: true, title: true, slug: true } },
          project: { select: { id: true, name: true, slug: true } },
          section: {
            select: { id: true, title: true, slug: true, project: { select: { slug: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.favorite.count({ where }),
    ])

    return reply.status(200).send({ favorites, total, page, limit })
  })
}

export async function toggleFavorite(fastify: FastifyInstance) {
  fastify.post<{ Body: ToggleFavoriteBody }>('/favorites', async (req, reply) => {
    const { pageId, projectId, sectionId } = req.body
    const userId = req.user.id

    const targets = [pageId, projectId, sectionId].filter(Boolean)
    if (targets.length !== 1) {
      return reply
        .status(400)
        .send({ error: 'Exactly one of pageId, projectId, or sectionId is required' })
    }

    let existing: { id: string } | null = null

    if (pageId) {
      existing = await prisma.favorite.findUnique({
        where: { userId_pageId: { userId, pageId } },
        select: { id: true },
      })
    } else if (projectId) {
      existing = await prisma.favorite.findUnique({
        where: { userId_projectId: { userId, projectId } },
        select: { id: true },
      })
    } else if (sectionId) {
      existing = await prisma.favorite.findUnique({
        where: { userId_sectionId: { userId, sectionId } },
        select: { id: true },
      })
    }

    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } })
      return reply.status(200).send({ favorited: false })
    }

    await prisma.favorite.create({
      data: { userId, pageId, projectId, sectionId },
    })

    return reply.status(200).send({ favorited: true })
  })
}
