// Autor: Tým / Společné
// Agregovaný počáteční stav klienta — jeden dotaz místo pěti.

import type { FastifyInstance } from 'fastify'
import type { Snapshot } from '@sobrio/shared'
import { getActiveSession, getProfile, listCatalog, listEntries, listScenarios } from '../db/store'
import { estimateFromDatabase } from '../services/estimation'
import type { RouteContext } from '../context'

export function snapshotRoutes(app: FastifyInstance, context: RouteContext) {
  const { db } = context

  app.get('/api/snapshot', async (): Promise<Snapshot> => {
    const at = Date.now()
    return {
      generatedAt: new Date(at).toISOString(),
      profile: getProfile(db),
      activeSession: getActiveSession(db),
      entries: listEntries(db),
      catalog: listCatalog(db),
      scenarios: listScenarios(db),
      estimation: estimateFromDatabase(db, { at: new Date(at).toISOString() }),
    }
  })
}
