// Autor: Tým / Společné

import type { FastifyInstance } from 'fastify'
import type { HealthResponse } from '@sobrio/shared'

export async function healthRoutes(app: FastifyInstance) {
  app.get('/api/health', async (): Promise<HealthResponse> => {
    return { status: 'ok', service: 'sobrio-server' }
  })
}
