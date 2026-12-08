// Autor: Tým / Společné
// Profil: metabolické parametry i limity a cíle, PATCH po polích.

import type { FastifyInstance } from 'fastify'
import {
  updateProfileRequestSchema,
  type ProfileResponse,
} from '@sobrio/shared'
import { getProfile, updateProfile } from '../db/store'
import type { RouteContext } from '../context'

export function profileRoutes(app: FastifyInstance, context: RouteContext) {
  const { db, hub } = context

  app.get('/api/profile', async (): Promise<ProfileResponse> => ({ profile: getProfile(db) }))

  app.patch('/api/profile', async (request): Promise<ProfileResponse> => {
    const patch = updateProfileRequestSchema.parse(request.body)
    const profile = updateProfile(db, patch)
    hub.publish('profile.updated', profile.id)
    return { profile }
  })
}
