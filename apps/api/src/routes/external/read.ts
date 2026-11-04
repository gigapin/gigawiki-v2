import type { Prisma } from '@prisma/client'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { ExternalPaginationSchema } from 'shared/schemas'
import type { ExternalPage, ExternalPageSummary, ExternalProject, ExternalSection } from 'shared'
import { sanitizeContent, wikiHTML } from 'wiki-content/server'

import { prisma } from '../../lib/prisma.js'
import { apiError } from '../../lib/admin-transaction.js'
import { authenticateExternal } from '../../plugins/external-auth.js'

// These predicates deliberately do not use session roles or ENFORCE_CONTENT_ACCESS.
function projectWhere(req: FastifyRequest): Prisma.ProjectWhereInput {
  const key = req.externalApiKey!
  return {
    userId: key.userId,
    visibility: 'PUBLIC',
    deletedAt: null,
    subject: { is: { visibility: 'PUBLIC', deletedAt: null } },
    apiKeyGrants: {
      some: {
        apiKeyId: key.id,
        apiKey: {
          is: {
            revokedAt: null,
            userId: key.userId,
            user: { is: { role: { in: ['EDITOR', 'ADMIN'] }, mustChangePassword: false } },
          },
        },
      },
    },
  }
}
function sectionWhere(req: FastifyRequest, projectId: string): Prisma.SectionWhereInput {
  return { projectId, visibility: 'PUBLIC', deletedAt: null, project: { is: projectWhere(req) } }
}
function pageWhere(req: FastifyRequest, projectId: string): Prisma.PageWhereInput {
  return {
    projectId,
    visibility: 'PUBLIC',
    deletedAt: null,
    isDraft: false,
    restricted: false,
    project: { is: projectWhere(req) },
    section: { is: sectionWhere(req, projectId) },
  }
}
const dates = { createdAt: true, updatedAt: true } as const
const tagSelect = { id: true, name: true } as const
const projectSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  descriptionFormat: true,
  ...dates,
  subject: { select: { id: true, name: true, slug: true } },
  image: { select: { id: true, url: true } },
  tags: { where: { pageId: null, sectionId: null, subjectId: null }, select: tagSelect },
} satisfies Prisma.ProjectSelect
const sectionSelect = {
  id: true,
  projectId: true,
  title: true,
  slug: true,
  description: true,
  descriptionFormat: true,
  position: true,
  ...dates,
  tags: { where: { pageId: null, projectId: null, subjectId: null }, select: tagSelect },
} satisfies Prisma.SectionSelect
const pageSelect = {
  id: true,
  projectId: true,
  sectionId: true,
  title: true,
  slug: true,
  position: true,
  publishedAt: true,
  ...dates,
  tags: { where: { sectionId: null, projectId: null, subjectId: null }, select: tagSelect },
} satisfies Prisma.PageSelect
function description<T extends { description: string | null; descriptionFormat: string }>(row: T) {
  const descriptionFormat = row.descriptionFormat === 'html' ? ('html' as const) : ('text' as const)
  return {
    ...row,
    descriptionFormat,
    description:
      row.description === null
        ? null
        : descriptionFormat === 'html'
          ? sanitizeContent(row.description)
          : row.description,
  }
}
function dated<T extends { createdAt: Date; updatedAt: Date }>(row: T) {
  return { ...row, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() }
}
function pageDTO(row: Prisma.PageGetPayload<{ select: typeof pageSelect }>): ExternalPageSummary {
  return { ...dated(row), publishedAt: row.publishedAt?.toISOString() ?? null }
}
function pagination(req: FastifyRequest) {
  const { page, limit } = ExternalPaginationSchema.parse(req.query)
  return { page, limit, skip: (page - 1) * limit, take: limit }
}
type ProjectParams = { projectId: string }
type SectionParams = ProjectParams & { sectionId: string }
type PageParams = ProjectParams & { pageId: string }

export async function externalReadRoutes(app: FastifyInstance) {
  app.decorateRequest('externalApiKey', null)
  app.addHook('onRequest', async (_req, reply) => {
    reply.header('Cache-Control', 'private, no-store')
  })
  app.addHook('preHandler', authenticateExternal)
  app.get('/projects', async (req) => {
    const { page, limit, skip, take } = pagination(req)
    const where = projectWhere(req)
    const [rows, total] = await prisma.$transaction([
      prisma.project.findMany({
        where,
        select: projectSelect,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip,
        take,
      }),
      prisma.project.count({ where }),
    ])
    const projects: ExternalProject[] = rows.map((row) => description(dated(row)))
    return { projects, total, page, limit }
  })
  app.get<{ Params: ProjectParams }>('/projects/:projectId', async (req) => {
    const row = await prisma.project.findFirst({
      where: { AND: [projectWhere(req), { id: req.params.projectId }] },
      select: projectSelect,
    })
    if (!row) throw apiError(404, 'Project not found')
    return description(dated(row)) satisfies ExternalProject
  })
  app.get<{ Params: ProjectParams }>('/projects/:projectId/sections', async (req) => {
    const { projectId } = req.params
    const { page, limit, skip, take } = pagination(req)
    const parent = await prisma.project.findFirst({
      where: { AND: [projectWhere(req), { id: projectId }] },
      select: { id: true },
    })
    if (!parent) throw apiError(404, 'Project not found')
    const where = sectionWhere(req, projectId)
    const [rows, total] = await prisma.$transaction([
      prisma.section.findMany({
        where,
        select: sectionSelect,
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
        skip,
        take,
      }),
      prisma.section.count({ where }),
    ])
    const sections: ExternalSection[] = rows.map((row) => description(dated(row)))
    return { sections, total, page, limit }
  })
  app.get<{ Params: SectionParams }>(
    '/projects/:projectId/sections/:sectionId/pages',
    async (req) => {
      const { projectId, sectionId } = req.params
      const { page, limit, skip, take } = pagination(req)
      const parent = await prisma.section.findFirst({
        where: { AND: [sectionWhere(req, projectId), { id: sectionId }] },
        select: { id: true },
      })
      if (!parent) throw apiError(404, 'Section not found')
      const where = { ...pageWhere(req, projectId), sectionId }
      const [rows, total] = await prisma.$transaction([
        prisma.page.findMany({
          where,
          select: pageSelect,
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          skip,
          take,
        }),
        prisma.page.count({ where }),
      ])
      return { pages: rows.map(pageDTO), total, page, limit }
    },
  )
  app.get<{ Params: PageParams }>('/projects/:projectId/pages/:pageId', async (req) => {
    const row = await prisma.page.findFirst({
      where: { ...pageWhere(req, req.params.projectId), id: req.params.pageId },
      select: { ...pageSelect, content: true },
    })
    if (!row) throw apiError(404, 'Page not found')
    const { content, ...summary } = row
    return { ...pageDTO(summary), contentHtml: wikiHTML(content) } satisfies ExternalPage
  })
}
