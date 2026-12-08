// Autor: Tým / Společné
// Uložené what-if scénáře — neovlivňují reálnou evidenci.

import { z } from 'zod'
import { scenarioItemSchema, scenarioSchema } from './entities'

export const scenarioListSchema = z.object({
  items: z.array(scenarioSchema),
})
export type ScenarioList = z.infer<typeof scenarioListSchema>

export const createScenarioRequestSchema = z.object({
  name: z.string().min(1).max(60),
  assumedWeightKg: z.number().positive().nullable().optional(),
  assumedEliminationRate: z.number().min(0.1).max(0.2).nullable().optional(),
  items: z.array(scenarioItemSchema).min(1),
})
export type CreateScenarioRequest = z.infer<typeof createScenarioRequestSchema>

// PATCH po polích; prázdný objekt je platný (nic se nezmění).
export const updateScenarioRequestSchema = z.object({
  name: z.string().min(1).max(60).optional(),
  assumedWeightKg: z.number().positive().nullable().optional(),
  assumedEliminationRate: z.number().min(0.1).max(0.2).nullable().optional(),
  items: z.array(scenarioItemSchema).min(1).optional(),
})
export type UpdateScenarioRequest = z.infer<typeof updateScenarioRequestSchema>

export const scenarioResponseSchema = z.object({
  scenario: scenarioSchema,
})
export type ScenarioResponse = z.infer<typeof scenarioResponseSchema>

export const scenarioDeletionResponseSchema = z.object({
  deletedId: z.uuid(),
})
export type ScenarioDeletionResponse = z.infer<typeof scenarioDeletionResponseSchema>
