import { FastifyInstance } from 'fastify'
import type { ActivityType, Prisma, ResourceType } from '@prisma/client'

import { prisma } from '../../lib/prisma.js'

type ActivitiesQuery = {
  page?: string
  limit?: string
  resourceType?: ResourceType
  type?: ActivityType
  from?: string
  to?: string
}
type UserIdParams = { id: string }

export async function fetchActivities(fastify: FastifyInstance) {
  fastify.get<{ Querystring: ActivitiesQuery & { userId?: string } }>(
    '/activities',
    async (req, reply) => {
      if (req.user.role !== 'ADMIN') {
        return reply.status(403).send({ error: 'Admin role required' })
      }

      return readActivities(req.query, req.query.userId ? { userId: req.query.userId } : {})
    },
  )
}

export async function fetchUserActivities(fastify: FastifyInstance) {
  fastify.get<{ Params: UserIdParams; Querystring: ActivitiesQuery & { search?: string } }>(
    '/users/:id/activities',
    async (req, reply) => {
      const { id } = req.params
      const targetId = id === 'me' ? req.user.id : id

      const isOwn = targetId === req.user.id
      const isAdmin = req.user.role === 'ADMIN'

      if (!isOwn && !isAdmin) {
        return reply.status(403).send({ error: 'Forbidden' })
      }

      const where: Prisma.ActivityWhereInput = { userId: targetId }
      const search = req.query.search?.trim()
      if (search) {
        const match = { contains: search.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' as const }
        where.OR = [
          { details: match },
          { page: { title: match } },
          { project: { name: match } },
          { section: { title: match } },
          { subject: { name: match } },
        ]
      }

      return readActivities(req.query, where)
    },
  )
}

async function readActivities(
  { page = '1', limit = '20', resourceType, type, from, to }: ActivitiesQuery,
  where: Prisma.ActivityWhereInput,
) {
  const pageNumber = parseInt(page)
  const take = parseInt(limit)
  if (resourceType) where.resourceType = resourceType
  if (type) where.type = type

  const fromDate = from ? new Date(from) : null
  const toDate = to ? new Date(to) : null
  const gte = fromDate && !isNaN(fromDate.getTime()) ? fromDate : undefined
  const lte = toDate && !isNaN(toDate.getTime()) ? toDate : undefined
  if (gte || lte) where.createdAt = { gte, lte }

  const [activities, total] = await Promise.all([
    prisma.activity.findMany({
      where,
      include: {
        user: { select: { id: true, name: true } },
        subject: { select: { name: true } },
        page: { select: { title: true } },
        project: { select: { name: true } },
        section: { select: { title: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (pageNumber - 1) * take,
      take,
    }),
    prisma.activity.count({ where }),
  ])

  return { activities, total, page: pageNumber, limit: take }
}

export async function logActivity(
  userId: string,
  type: ActivityType,
  resourceType: ResourceType,
  data: { pageId?: string; projectId?: string; sectionId?: string },
  details?: string,
  ip?: string,
): Promise<void> {
  await prisma.activity.create({
    data: { userId, type, resourceType, details, ip, ...data },
  })
}
