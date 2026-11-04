import { FastifyReply } from 'fastify'
import '@fastify/jwt'

declare module 'fastify' {
  interface FastifyRequest {
    externalApiKey?: { id: string; userId: string } | null
  }
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
    requireRole: (
      role: string,
    ) => (request: FastifyRequest, reply: FastifyReply, done: () => void) => void
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { id: string; email: string; role: string; authVersion?: number; purpose?: string }
    user: { id: string; email: string; role: string; authVersion?: number; purpose?: string }
  }
}
