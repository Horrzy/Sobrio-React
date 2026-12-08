// Autor: Tým / Společné
// Historie seancí: přehled, pojmenování a uzavření.

import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import {
  closeSessionRequestSchema,
  updateSessionRequestSchema,
  type SessionDetail,
  type SessionList,
  type SessionResponse,
} from '@sobrio/shared'
import { conflict, notFound } from '../errors'
import {
  closeSession,
  getActiveSession,
  getSession,
  listSessions,
  updateSession,
} from '../db/store'
import { sessionDetail, sessionSummary } from '../services/sessions'
import type { RouteContext } from '../context'

const idParamsSchema = z.object({ id: z.uuid() })

export function sessionsRoutes(app: FastifyInstance, context: RouteContext) {
  const { db, hub } = context

  app.get('/api/sessions', async (): Promise<SessionList> => {
    const now = Date.now()
    return {
      sessions: listSessions(db).map((session) => sessionSummary(db, session, now)),
      activeSessionId: getActiveSession(db)?.id ?? null,
    }
  })

  app.get('/api/sessions/:id', async (request): Promise<SessionDetail> => {
    const { id } = idParamsSchema.parse(request.params)
    const session = getSession(db, id)
    if (!session) throw notFound('Seance neexistuje.')
    return sessionDetail(db, session)
  })

  app.patch('/api/sessions/:id', async (request): Promise<SessionResponse> => {
    const { id } = idParamsSchema.parse(request.params)
    const patch = updateSessionRequestSchema.parse(request.body)
    const session = updateSession(db, id, {
      name: patch.name,
      startedAt: patch.startedAt,
    })
    if (!session) throw notFound('Seance neexistuje.')
    hub.publish('session.updated', session.id)
    return { session: sessionSummary(db, session) }
  })

  app.post('/api/sessions/:id/close', async (request): Promise<SessionResponse> => {
    const { id } = idParamsSchema.parse(request.params)
    const input = closeSessionRequestSchema.parse(request.body ?? {})
    const existing = getSession(db, id)
    if (!existing) throw notFound('Seance neexistuje.')
    if (existing.endedAt !== null) throw conflict('Seance už je uzavřená.')

    const session = closeSession(db, id, input.endedAt ?? new Date().toISOString(), input.name)
    if (!session) throw notFound('Seance neexistuje.')
    hub.publish('session.closed', session.id)
    return { session: sessionSummary(db, session) }
  })
}
