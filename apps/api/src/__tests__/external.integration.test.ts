import { randomUUID } from 'node:crypto'

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import Fastify, { type FastifyInstance } from 'fastify'
import cookie from '@fastify/cookie'

import { env } from '../config/env.js'
import { prisma } from '../lib/prisma.js'
import authPlugin from '../plugins/auth.js'
import { registerRoutes } from '../routes/index.js'
import { generateApiKey, hashApiKey } from '../lib/api-keys.js'

vi.mock('../lib/queue.js', () => ({
  emailQueue: { add: vi.fn() },
  imageQueue: { add: vi.fn() },
  imageAuditQueue: { add: vi.fn(), getJob: vi.fn() },
}))
vi.mock('../lib/redis.js', () => ({
  redis: { get: vi.fn().mockResolvedValue(null), set: vi.fn(), del: vi.fn(), getdel: vi.fn() },
}))

const enabled = process.env.RUN_EXTERNAL_DB_TESTS === '1'
const prefix = `external-${randomUUID()}`
const originalPolicy = env.ENFORCE_CONTENT_ACCESS
let app: FastifyInstance
const users: Record<string, { id: string; token: string }> = {}
let subjectId: string,
  projectId: string,
  sectionId: string,
  pageId: string,
  keyId: string,
  secret: string
const internal = (
  actor: string,
  path: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  payload?: object,
) =>
  app.inject({
    url: '/api/v2' + path,
    method,
    headers: { authorization: `Bearer ${users[actor].token}` },
    ...(payload ? { payload } : {}),
  })
const external = (
  path: string,
  token = secret,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' = 'GET',
) =>
  app.inject({
    url: '/api/v2/external' + path,
    method,
    headers: { authorization: `Bearer ${token}` },
  })
const projectPath = () => `/projects/${projectId}`
const pagePath = () => `${projectPath()}/pages/${pageId}`
const pagesPath = () => `${projectPath()}/sections/${sectionId}/pages`
async function createKey(actor = 'owner', ids = [projectId]) {
  const result = await internal(actor, '/users/me/api-keys', 'POST', {
    name: ' Documentation ',
    projectIds: ids,
  })
  expect(result.statusCode, result.body).toBe(201)
  return result.json()
}
async function makePage(overrides: object = {}) {
  const slug = `${prefix}-${randomUUID()}`
  return prisma.page.create({
    data: {
      title: slug,
      slug,
      content: '<p>Hello</p>',
      projectId,
      sectionId,
      createdById: users.owner.id,
      updatedById: users.owner.id,
      ownedById: users.owner.id,
      ...overrides,
    },
  })
}

describe.skipIf(!enabled)('external API on disposable PostgreSQL', () => {
  beforeAll(async () => {
    if (new URL(env.DATABASE_URL).pathname !== '/gigawiki_test')
      throw new Error('Use a disposable gigawiki_test database')
    app = Fastify()
    app.setErrorHandler((error, _req, reply) => {
      const value = error as { issues?: unknown; statusCode?: number; message?: string }
      return reply
        .code(value.issues ? 400 : (value.statusCode ?? 500))
        .send({ error: value.message })
    })
    await app.register(cookie)
    await app.register(authPlugin)
    registerRoutes(app)
    await app.ready()
    for (const [name, role] of Object.entries({
      owner: 'EDITOR',
      other: 'EDITOR',
      admin: 'ADMIN',
      guest: 'GUEST',
    } as const)) {
      const user = await prisma.user.create({
        data: {
          name,
          slug: `${prefix}-${name}`,
          email: `${prefix}-${name}@example.invalid`,
          password: 'unused-test-only',
          role,
        },
      })
      users[name] = {
        id: user.id,
        token: app.jwt.sign({ id: user.id, role, email: user.email, authVersion: 0 }),
      }
    }
  })
  beforeEach(async () => {
    env.ENFORCE_CONTENT_ACCESS = true
    await prisma.apiKey.deleteMany({
      where: { userId: { in: Object.values(users).map((u) => u.id) } },
    })
    await prisma.page.deleteMany({ where: { slug: { startsWith: prefix } } })
    await prisma.subject.deleteMany({ where: { slug: { startsWith: prefix } } })
    await prisma.user.update({
      where: { id: users.owner.id },
      data: { role: 'EDITOR', mustChangePassword: false },
    })
    const id = `${prefix}-${randomUUID()}`
    subjectId = (
      await prisma.subject.create({ data: { name: id, slug: id, userId: users.owner.id } })
    ).id
    projectId = (
      await prisma.project.create({
        data: { name: id, slug: id, userId: users.owner.id, subjectId },
      })
    ).id
    sectionId = (await prisma.section.create({ data: { title: id, slug: id, projectId } })).id
    pageId = (await makePage()).id
    const created = await createKey()
    keyId = created.apiKey.id
    secret = created.secret
  })
  afterAll(async () => {
    if (!enabled) return
    env.ENFORCE_CONTENT_ACCESS = originalPolicy
    if (app) await app.close()
    await prisma.page.deleteMany({ where: { slug: { startsWith: prefix } } })
    await prisma.subject.deleteMany({ where: { slug: { startsWith: prefix } } })
    await prisma.user.deleteMany({ where: { slug: { startsWith: prefix } } })
    await prisma.$disconnect()
  })
  it('stores only a hash, lists metadata, revokes immediately and idempotently', async () => {
    expect(secret).toMatch(/^gwk_[A-Za-z0-9_-]{43}$/)
    const row = await prisma.apiKey.findUniqueOrThrow({ where: { id: keyId } })
    expect(row.secretHash).toBe(hashApiKey(secret))
    expect(JSON.stringify(row)).not.toContain(secret)
    const listed = await internal('owner', '/users/me/api-keys')
    expect(listed.json().apiKeys[0]).toMatchObject({
      id: keyId,
      name: 'Documentation',
      projectIds: [projectId],
      revokedAt: null,
    })
    expect(listed.body).not.toContain(secret)
    expect(listed.body).not.toContain(row.secretHash)
    expect((await external('/projects')).statusCode).toBe(200)
    expect((await internal('owner', `/users/me/api-keys/${keyId}`, 'DELETE')).statusCode).toBe(204)
    expect((await external('/projects')).statusCode).toBe(401)
    expect((await internal('owner', `/users/me/api-keys/${keyId}`, 'DELETE')).statusCode).toBe(204)
  })
  it.each(['other', 'admin'])('isolates key management even for %s', async (actor) => {
    expect((await internal(actor, '/users/me/api-keys')).json().apiKeys).toEqual([])
    expect((await internal(actor, `/users/me/api-keys/${keyId}`, 'DELETE')).statusCode).toBe(404)
    expect(
      (await internal(actor, '/users/me/api-keys', 'POST', { name: 'x', projectIds: [projectId] }))
        .statusCode,
    ).toBe(404)
  })
  it.each([
    { name: '', projectIds: ['x'] },
    { name: 'x', projectIds: [] },
    { name: 'x', projectIds: ['x', 'x'] },
    { name: 'x'.repeat(101), projectIds: ['x'] },
  ])('rejects invalid key input %j', async (payload) => {
    expect((await internal('owner', '/users/me/api-keys', 'POST', payload)).statusCode).toBe(400)
  })
  it('rejects guests, missing credentials and JWTs on external reads', async () => {
    for (const path of ['/users/me/api-keys', '/users/me/api-keys/projects'])
      expect((await internal('guest', path)).statusCode).toBe(403)
    expect(
      (
        await internal('guest', '/users/me/api-keys', 'POST', {
          name: 'x',
          projectIds: [projectId],
        })
      ).statusCode,
    ).toBe(403)
    for (const token of ['', 'gwk_invalid', users.owner.token])
      expect((await external('/projects', token)).statusCode).toBe(401)
    expect((await app.inject({ url: '/api/v2/external/projects' })).statusCode).toBe(401)
  })
  it('rejects API keys on internal reads, management and writes', async () => {
    for (const path of ['/projects', '/users/me/api-keys', `/pages/${prefix}`]) {
      expect(
        (
          await app.inject({
            url: '/api/v2' + path,
            headers: { authorization: `Bearer ${secret}` },
          })
        ).statusCode,
      ).toBe(401)
    }
    const result = await app.inject({
      method: 'POST',
      url: '/api/v2/projects',
      headers: { authorization: `Bearer ${secret}` },
      payload: { name: 'No write', subjectId },
    })
    expect(result.statusCode).toBe(401)
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'] as const)
      expect((await external(pagePath(), secret, method)).statusCode).toBe(404)
  })
  it('returns full sanitized HTML and safe metadata without writing views or activities', async () => {
    await prisma.project.update({
      where: { id: projectId },
      data: { descriptionFormat: 'html', description: '<p>Description</p><script>bad()</script>' },
    })
    await prisma.page.update({
      where: { id: pageId },
      data: {
        content:
          '<h2>Guide</h2><table><tbody><tr><td>Cell</td></tr></tbody></table><img src="https://example.invalid/image.webp"><pre><code>let x = 1</code></pre><script>bad()</script>',
      },
    })
    await prisma.tag.create({ data: { name: 'guide', userId: users.owner.id, pageId } })
    const before = {
      views: await prisma.view.count(),
      activities: await prisma.activity.count(),
      page: await prisma.page.findUnique({ where: { id: pageId } }),
    }
    const project = await external(projectPath())
    expect(project.statusCode).toBe(200)
    expect(project.json().description).toBe('<p>Description</p>')
    expect(project.json()).not.toHaveProperty('userId')
    const result = await external(pagePath())
    expect(result.statusCode, result.body).toBe(200)
    expect(result.json().contentHtml).toContain('<table>')
    expect(result.json().contentHtml).toContain('https://example.invalid/image.webp')
    expect(result.json().contentHtml).toContain('<code>')
    expect(result.json().contentHtml).not.toContain('script')
    expect(result.json().tags).toEqual([expect.objectContaining({ name: 'guide' })])
    expect(result.json()).not.toHaveProperty('ownedById')
    expect(result.json()).not.toHaveProperty('content')
    expect(result.headers['cache-control']).toBe('private, no-store')
    const head = await external(pagePath(), secret, 'HEAD')
    expect(head.statusCode).toBe(200)
    expect(head.body).toBe('')
    expect(await prisma.view.count()).toBe(before.views)
    expect(await prisma.activity.count()).toBe(before.activities)
    expect(await prisma.page.findUnique({ where: { id: pageId } })).toEqual(before.page)
  })
  it.each([true, false])(
    'enforces visibility for Editor/Admin with global policy=%s',
    async (policy) => {
      env.ENFORCE_CONTENT_ACCESS = policy
      for (const role of ['EDITOR', 'ADMIN'] as const) {
        await prisma.user.update({ where: { id: users.owner.id }, data: { role } })
        for (const [model, id, data] of [
          ['subject', subjectId, { visibility: 'PRIVATE' }],
          ['subject', subjectId, { deletedAt: new Date() }],
          ['project', projectId, { visibility: 'PRIVATE' }],
          ['project', projectId, { deletedAt: new Date() }],
          ['section', sectionId, { visibility: 'PRIVATE' }],
          ['section', sectionId, { deletedAt: new Date() }],
          ['page', pageId, { visibility: 'PRIVATE' }],
          ['page', pageId, { restricted: true }],
          ['page', pageId, { isDraft: true }],
          ['page', pageId, { deletedAt: new Date() }],
        ] as const) {
          const update = async (value: object) => {
            // Each delegate has a different input union; this helper is only for fixture edits.
            await (
              prisma[model].update as unknown as (args: {
                where: { id: string }
                data: object
              }) => Promise<unknown>
            )({ where: { id }, data: value })
          }
          await update(data)
          expect(
            (await external(pagePath())).statusCode,
            `${role}/${model}/${JSON.stringify(data)}`,
          ).toBe(404)
          const listed = await external(pagesPath())
          if (model === 'page') expect(listed.json()).toMatchObject({ pages: [], total: 0 })
          else expect(listed.statusCode).toBe(404)
          if (model === 'subject' || model === 'project') {
            expect((await external('/projects')).json()).toMatchObject({ projects: [], total: 0 })
            expect((await external(projectPath())).statusCode).toBe(404)
          }
          if (model === 'section')
            expect((await external(`${projectPath()}/sections`)).json()).toMatchObject({
              sections: [],
              total: 0,
            })
          await update({
            visibility: 'PUBLIC',
            deletedAt: null,
            ...(model === 'page' ? { restricted: false, isDraft: false } : {}),
          })
          expect((await external(pagePath())).statusCode).toBe(200)
        }
      }
    },
  )
  it('paginates all levels and rejects invalid pagination', async () => {
    const p2 = await prisma.project.create({
      data: {
        name: prefix + '-second',
        slug: prefix + '-second',
        subjectId,
        userId: users.owner.id,
      },
    })
    const key = await createKey('owner', [projectId, p2.id])
    const s2 = await prisma.section.create({
      data: { title: 'Second', slug: prefix + '-second', projectId },
    })
    const second = await makePage()
    const projects = [
      await external('/projects?limit=1', key.secret),
      await external('/projects?limit=1&page=2', key.secret),
    ]
    expect(new Set(projects.map((r) => r.json().projects[0].id)).size).toBe(2)
    expect(projects[0].json().total).toBe(2)
    const sections = [
      await external(`${projectPath()}/sections?limit=1`),
      await external(`${projectPath()}/sections?limit=1&page=2`),
    ]
    expect(new Set(sections.map((r) => r.json().sections[0].id))).toEqual(
      new Set([sectionId, s2.id]),
    )
    const pages = [
      await external(`${pagesPath()}?limit=1`),
      await external(`${pagesPath()}?limit=1&page=2`),
    ]
    expect(new Set(pages.map((r) => r.json().pages[0].id))).toEqual(new Set([pageId, second.id]))
    expect((await external(`${pagesPath()}?page=999`)).json()).toMatchObject({
      pages: [],
      total: 2,
    })
    for (const query of ['limit=101', 'page=0', 'page=1.5', 'limit=NaN'])
      expect((await external('/projects?' + query)).statusCode).toBe(400)
  })
  it('rejects unrelated projects and mismatched section/page paths', async () => {
    const other = await prisma.project.create({
      data: { name: prefix + '-other', slug: prefix + '-other', subjectId, userId: users.owner.id },
    })
    expect((await external(`/projects/${other.id}`)).statusCode).toBe(404)
    const key = await createKey('owner', [projectId, other.id])
    expect((await external(`/projects/${other.id}/pages/${pageId}`, key.secret)).statusCode).toBe(
      404,
    )
    expect(
      (await external(`/projects/${other.id}/sections/${sectionId}/pages`, key.secret)).statusCode,
    ).toBe(404)
    // Legacy inconsistent data must not leak through either relation.
    await prisma.page.update({ where: { id: pageId }, data: { projectId: other.id } })
    expect((await external(pagePath(), key.secret)).statusCode).toBe(404)
    expect((await external(`/projects/${other.id}/pages/${pageId}`, key.secret)).statusCode).toBe(
      404,
    )
  })
  it('selector includes owned projects under private ancestors, never others', async () => {
    await prisma.subject.update({ where: { id: subjectId }, data: { visibility: 'PRIVATE' } })
    expect(
      (await internal('owner', '/users/me/api-keys/projects'))
        .json()
        .projects.map((p: { id: string }) => p.id),
    ).toEqual([projectId])
    expect((await internal('other', '/users/me/api-keys/projects')).json().projects).toEqual([])
    expect((await createKey()).apiKey.projectIds).toEqual([projectId])
    expect((await external('/projects')).json().projects).toEqual([])
  })
  it('removes access after project transfer and after account downgrade/password requirement', async () => {
    await prisma.project.update({ where: { id: projectId }, data: { userId: users.other.id } })
    expect((await external(pagePath())).statusCode).toBe(404)
    await prisma.project.update({ where: { id: projectId }, data: { userId: users.owner.id } })
    await prisma.user.update({ where: { id: users.owner.id }, data: { role: 'GUEST' } })
    expect((await external('/projects')).statusCode).toBe(401)
    await prisma.user.update({
      where: { id: users.owner.id },
      data: { role: 'EDITOR', mustChangePassword: true },
    })
    expect((await external('/projects')).statusCode).toBe(401)
  })
  it('cascades deleted projects and accounts without keeping usable keys', async () => {
    const disposable = await prisma.user.create({
      data: {
        name: 'Disposable',
        email: prefix + '-dispose@example.invalid',
        slug: prefix + '-dispose',
        password: 'unused',
        role: 'EDITOR',
      },
    })
    const disposableProject = await prisma.project.create({
      data: {
        name: prefix + '-dispose',
        slug: prefix + '-dispose',
        userId: disposable.id,
        subjectId,
      },
    })
    const generated = generateApiKey()
    const key = await prisma.apiKey.create({
      data: {
        userId: disposable.id,
        name: 'Disposable',
        prefix: generated.prefix,
        secretHash: generated.secretHash,
        projects: { create: { projectId: disposableProject.id } },
      },
    })
    expect((await external('/projects', generated.secret)).json().total).toBe(1)
    await prisma.user.delete({ where: { id: disposable.id } })
    expect((await external('/projects', generated.secret)).statusCode).toBe(401)
    expect(await prisma.apiKey.findUnique({ where: { id: key.id } })).toBeNull()
    expect(await prisma.apiKeyProject.count({ where: { apiKeyId: key.id } })).toBe(0)
    await prisma.page.deleteMany({ where: { projectId } })
    await prisma.project.delete({ where: { id: projectId } })
    expect(await prisma.apiKeyProject.count({ where: { apiKeyId: keyId } })).toBe(0)
    expect((await external('/projects')).json().projects).toEqual([])
  })
  it('renders Tiptap documents without exposing the editor JSON', async () => {
    await prisma.page.update({
      where: { id: pageId },
      data: {
        content: JSON.stringify({
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Tiptap guide' }] }],
        }),
      },
    })
    const result = await external(pagePath())
    expect(result.statusCode).toBe(200)
    expect(result.json().contentHtml).toBe('<p>Tiptap guide</p>')
    expect(result.json()).not.toHaveProperty('content')
  })
})
