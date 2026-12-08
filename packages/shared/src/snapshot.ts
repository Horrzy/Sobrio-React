// Autor: Tým / Společné
// Agregovaný počáteční stav klienta a události pro SSE.

import { z } from 'zod'
import {
  consumptionEntrySchema,
  drinkCatalogItemSchema,
  drinkingSessionSchema,
  scenarioSchema,
  timestampSchema,
  userProfileSchema,
} from './entities'
import { estimationSchema } from './estimation'

export const snapshotSchema = z.object({
  generatedAt: timestampSchema,
  profile: userProfileSchema,
  activeSession: drinkingSessionSchema.nullable(),
  entries: z.array(consumptionEntrySchema),
  catalog: z.array(drinkCatalogItemSchema),
  scenarios: z.array(scenarioSchema),
  estimation: estimationSchema,
})
export type Snapshot = z.infer<typeof snapshotSchema>

export const eventTypeSchema = z.enum([
  'entry.created',
  'entry.updated',
  'entry.deleted',
  'catalog.created',
  'catalog.updated',
  'catalog.deleted',
  'profile.updated',
  'session.created',
  'session.updated',
  'session.closed',
  'session.deleted',
  'scenario.created',
  'scenario.updated',
  'scenario.deleted',
])
export type EventType = z.infer<typeof eventTypeSchema>

// SSE zpráva nese jen to, co se změnilo; klient si zbytek dotáhne přes snapshot.
// `id` je identifikátor změněného zdroje (profil nemá UUID, proto jen neprázdný string).
export const serverEventSchema = z.object({
  type: eventTypeSchema,
  id: z.string().min(1),
  at: timestampSchema,
})
export type ServerEvent = z.infer<typeof serverEventSchema>
