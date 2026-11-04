import type { FastifyInstance } from 'fastify'
import { CreateApiKeySchema, ExternalPaginationSchema } from 'shared/schemas'

import { prisma } from '../../lib/prisma.js'
import { adminTransaction, apiError } from '../../lib/admin-transaction.js'
import { apiKeySelect, apiKeySummary, generateApiKey } from '../../lib/api-keys.js'

export async function apiKeyRoutes(app: FastifyInstance) {
  app.addHook('preHandler', async (req, reply) => {
    reply.header('Cache-Control', 'private, no-store')
    if (!['EDITOR', 'ADMIN'].includes(req.user.role))
      throw apiError(403, 'Editor or Admin role required')
  })
  // Dedicated selector: includes owned projects even under a private ancestor.
  app.get('/users/me/api-keys/projects', async (req) => {
    const { page, limit } = ExternalPaginationSchema.parse(req.query)
    const where = { userId: req.user.id, deletedAt: null }
    const [projects, total] = await prisma.$transaction([
      prisma.project.findMany({
        where,
        select: { id: true, name: true, slug: true },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.project.count({ where }),
    ])
    return { projects, total, page, limit }
  })
  app.get('/users/me/api-keys', async (req) => ({
    apiKeys: (
      await prisma.apiKey.findMany({
        where: { userId: req.user.id },
        select: apiKeySelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      })
    ).map(apiKeySummary),
  }))
  app.post('/users/me/api-keys', async (req, reply) => {
    const { name, projectIds } = CreateApiKeySchema.parse(req.body)
    const { secret, secretHash, prefix } = generateApiKey()
    const key = await adminTransaction(async (tx) => {
      const count = await tx.project.count({
        where: { id: { in: projectIds }, userId: req.user.id, deletedAt: null },
      })
      if (count !== projectIds.length) throw apiError(404, 'Project not found')
      return tx.apiKey.create({
        data: {
          name,
          userId: req.user.id,
          secretHash,
          prefix,
          projects: { create: projectIds.map((projectId) => ({ projectId })) },
        },
        select: apiKeySelect,
      })
    })
    return reply.code(201).send({ apiKey: apiKeySummary(key), secret })
  })
  app.delete<{ Params: { id: string } }>('/users/me/api-keys/:id', async (req, reply) => {
    const key = await prisma.apiKey.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      select: { id: true },
    })
    if (!key) throw apiError(404, 'API key not found')
    await prisma.apiKey.updateMany({
      where: { id: key.id, userId: req.user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    })
    return reply.code(204).send()
  })
}
