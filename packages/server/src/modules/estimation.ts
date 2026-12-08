// Autor: Tým / Společné
// Odhad promile a what-if simulace — obojí přes stejné doménové jádro.

import type { FastifyInstance } from 'fastify'
import {
  estimationQuerySchema,
  simulationRequestSchema,
  type Estimation,
  type Simulation,
} from '@sobrio/shared'
import { estimateFromDatabase, simulateScenario } from '../services/estimation'
import type { RouteContext } from '../context'

export function estimationRoutes(app: FastifyInstance, context: RouteContext) {
  const { db } = context

  app.get('/api/estimation', async (request): Promise<Estimation> => {
    const query = estimationQuerySchema.parse(request.query)
    return estimateFromDatabase(db, {
      at: query.at,
      historyHours: query.historyHours,
      horizonHours: query.horizonHours,
    })
  })

  app.post('/api/simulation/evaluate', async (request): Promise<Simulation> => {
    const input = simulationRequestSchema.parse(request.body)
    return simulateScenario(db, {
      at: input.at,
      items: input.items,
      assumedWeightKg: input.assumedWeightKg ?? null,
      assumedEliminationRate: input.assumedEliminationRate ?? null,
      absorptionMinutes: input.absorptionMinutes ?? null,
      targetPromile: input.targetPromile ?? null,
      historyHours: input.historyHours ?? null,
      horizonHours: input.horizonHours ?? null,
    })
  })
}
