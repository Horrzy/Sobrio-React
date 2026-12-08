// Autor: Tým / Společné
// Uložené what-if scénáře — jen pojmenované vstupy pro simulaci, žádná evidence.

import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import {
  createScenarioRequestSchema,
  updateScenarioRequestSchema,
  type ScenarioDeletionResponse,
  type ScenarioList,
  type ScenarioResponse,
} from '@sobrio/shared'
import { notFound } from '../errors'
import {
  deleteScenario,
  insertScenario,
  listScenarios,
  updateScenario,
} from '../db/store'
import type { RouteContext } from '../context'

const idParamsSchema = z.object({ id: z.uuid() })

export function scenarioRoutes(app: FastifyInstance, context: RouteContext) {
  const { db, hub } = context

  app.get('/api/scenarios', async (): Promise<ScenarioList> => ({ items: listScenarios(db) }))

  app.post('/api/scenarios', async (request, reply): Promise<ScenarioResponse> => {
    const input = createScenarioRequestSchema.parse(request.body)
    const scenario = insertScenario(db, {
      name: input.name,
      assumedWeightKg: input.assumedWeightKg ?? null,
      assumedEliminationRate: input.assumedEliminationRate ?? null,
      items: input.items,
    })
    hub.publish('scenario.created', scenario.id)
    reply.status(201)
    return { scenario }
  })

  app.patch('/api/scenarios/:id', async (request): Promise<ScenarioResponse> => {
    const { id } = idParamsSchema.parse(request.params)
    const patch = updateScenarioRequestSchema.parse(request.body)
    const scenario = updateScenario(db, id, patch)
    if (!scenario) throw notFound('Scénář neexistuje.')
    hub.publish('scenario.updated', scenario.id)
    return { scenario }
  })

  app.delete('/api/scenarios/:id', async (request): Promise<ScenarioDeletionResponse> => {
    const { id } = idParamsSchema.parse(request.params)
    if (!deleteScenario(db, id)) throw notFound('Scénář neexistuje.')
    hub.publish('scenario.deleted', id)
    return { deletedId: id }
  })
}
