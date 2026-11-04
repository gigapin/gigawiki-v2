import { createHash, randomBytes } from 'node:crypto'

import type { Prisma } from '@prisma/client'
import type { ApiKeySummary } from 'shared'

export const apiKeySelect = {
  id: true,
  name: true,
  prefix: true,
  createdAt: true,
  revokedAt: true,
  projects: { select: { projectId: true }, orderBy: { projectId: 'asc' } },
} satisfies Prisma.ApiKeySelect

export function apiKeySummary(
  key: Prisma.ApiKeyGetPayload<{ select: typeof apiKeySelect }>,
): ApiKeySummary {
  const { projects, createdAt, revokedAt, ...fields } = key
  return {
    ...fields,
    createdAt: createdAt.toISOString(),
    revokedAt: revokedAt?.toISOString() ?? null,
    projectIds: projects.map((grant) => grant.projectId),
  }
}
export function hashApiKey(secret: string) {
  return createHash('sha256').update(secret).digest('hex')
}
export function generateApiKey() {
  const secret = `gwk_${randomBytes(32).toString('base64url')}`
  return { secret, secretHash: hashApiKey(secret), prefix: secret.slice(0, 12) }
}
