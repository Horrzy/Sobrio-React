// Autor: Tým / Společné
// Seance: historie, pojmenování a uzavření.

import { z } from 'zod'
import { consumptionEntrySchema, drinkingSessionSchema, timestampSchema } from './entities'
import { estimationSchema } from './estimation'

export const sessionSummarySchema = z.object({
  session: drinkingSessionSchema,
  drinks: z.number().int().nonnegative(),
  grams: z.number().nonnegative(),
  calories: z.number().nonnegative(),
  /** Nejvyšší odhad promile během seance (jen orientační, počítá se z evidence). */
  peakPromile: z.number().nonnegative(),
})
export type SessionSummary = z.infer<typeof sessionSummarySchema>

export const sessionListSchema = z.object({
  sessions: z.array(sessionSummarySchema),
  activeSessionId: z.uuid().nullable(),
})
export type SessionList = z.infer<typeof sessionListSchema>

export const sessionDetailSchema = z.object({
  summary: sessionSummarySchema,
  entries: z.array(consumptionEntrySchema),
  estimation: estimationSchema,
})
export type SessionDetail = z.infer<typeof sessionDetailSchema>

export const updateSessionRequestSchema = z.object({
  name: z.string().min(1).max(60).nullable().optional(),
  startedAt: timestampSchema.optional(),
})
export type UpdateSessionRequest = z.infer<typeof updateSessionRequestSchema>

export const closeSessionRequestSchema = z.object({
  name: z.string().min(1).max(60).nullable().optional(),
  endedAt: timestampSchema.optional(),
})
export type CloseSessionRequest = z.infer<typeof closeSessionRequestSchema>

export const sessionResponseSchema = z.object({
  session: sessionSummarySchema,
})
export type SessionResponse = z.infer<typeof sessionResponseSchema>
