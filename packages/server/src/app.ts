// Autor: Tým / Společné
// Sestavení Fastify aplikace

import Fastify from 'fastify'
import cors from '@fastify/cors'
import type { Database as SqliteDatabase } from 'better-sqlite3'
import { openDatabase } from './db'
import { registerErrorHandling } from './errors'
import { createEventHub, eventRoutes } from './sse'
import { catalogRoutes } from './modules/catalog'
import { entriesRoutes } from './modules/entries'
import { estimationRoutes } from './modules/estimation'
import { profileRoutes } from './modules/profile'
import { scenarioRoutes } from './modules/scenarios'
import { sessionsRoutes } from './modules/sessions'
import { snapshotRoutes } from './modules/snapshot'
import { statsRoutes } from './modules/stats'
import { healthRoutes } from './routes/health'

export type BuildAppOptions = {
  /** Vlastní DB (testy ji předají jako `:memory:`), jinak se otevře soubor z `SOBRIO_DB`. */
  db?: SqliteDatabase
  logger?: boolean
}

export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({ logger: options.logger ?? true })
  const db = options.db ?? openDatabase()
  const hub = createEventHub()
  const context = { db, hub }

  // Klienti vyvíjené na jiných portech (5173, 5174) volají API přímo při vývoji bez proxy.
  app.register(cors, { origin: true })

  registerErrorHandling(app)
  app.register(healthRoutes)
  app.register(snapshotRoutes, context)
  app.register(catalogRoutes, context)
  app.register(entriesRoutes, context)
  app.register(profileRoutes, context)
  app.register(estimationRoutes, context)
  app.register(sessionsRoutes, context)
  app.register(statsRoutes, context)
  app.register(scenarioRoutes, context)
  app.register(eventRoutes, hub)

  app.addHook('onClose', async () => {
    hub.close()
    db.close()
  })

  return app
}
