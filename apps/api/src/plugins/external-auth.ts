import type { FastifyReply, FastifyRequest } from 'fastify'

import { prisma } from '../lib/prisma.js'
import { hashApiKey } from '../lib/api-keys.js'
import { apiError } from '../lib/admin-transaction.js'

export async function authenticateExternal(request: FastifyRequest, reply: FastifyReply) {
  reply.header('Cache-Control', 'private, no-store')
  const match = /^Bearer (gwk_[A-Za-z0-9_-]{43})$/i.exec(request.headers.authorization ?? '')
  if (!match) throw apiError(401, 'Invalid API key')
  const key = await prisma.apiKey.findUnique({
    where: { secretHash: hashApiKey(match[1]) },
    select: {
      id: true,
      userId: true,
      revokedAt: true,
      user: { select: { role: true, mustChangePassword: true } },
    },
  })
  if (
    !key ||
    key.revokedAt ||
    key.user.mustChangePassword ||
    !['EDITOR', 'ADMIN'].includes(key.user.role)
  )
    throw apiError(401, 'Invalid API key')
  request.externalApiKey = { id: key.id, userId: key.userId }
}
