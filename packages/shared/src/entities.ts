// Autor: Tým / Společné
// Entity datového modelu — jeden zdroj pravdy pro API i oba klienty.

import { z } from 'zod'

export const timestampSchema = z.iso.datetime({ offset: true })

export const sexSchema = z.enum(['m', 'f', 'x'])
export type Sex = z.infer<typeof sexSchema>

export const drinkCatalogItemSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(80),
  volumeMl: z.number().int().positive(),
  abvPercent: z.number().min(0).max(100),
  iconKey: z.string().min(1),
  isFavorite: z.boolean(),
  isCustom: z.boolean(),
  createdAt: timestampSchema,
})
export type DrinkCatalogItem = z.infer<typeof drinkCatalogItemSchema>

export const consumptionEntrySchema = z.object({
  id: z.uuid(),
  catalogItemId: z.uuid().nullable(),
  label: z.string().min(1).max(80),
  volumeMl: z.number().int().positive(),
  abvPercent: z.number().min(0).max(100),
  consumedAt: timestampSchema,
  sessionId: z.uuid(),
  note: z.string().max(280).nullable(),
})
export type ConsumptionEntry = z.infer<typeof consumptionEntrySchema>

export const drinkingSessionSchema = z.object({
  id: z.uuid(),
  startedAt: timestampSchema,
  endedAt: timestampSchema.nullable(),
  name: z.string().min(1).max(60).nullable(),
})
export type DrinkingSession = z.infer<typeof drinkingSessionSchema>

export const userProfileSchema = z.object({
  id: z.string(),
  weightKg: z.number().positive(),
  sex: sexSchema,
  age: z.number().int().min(18).max(120),
  eliminationRatePerHour: z.number().min(0.1).max(0.2).default(0.15),
  absorptionMinutes: z.number().int().min(10).max(120).default(30),
  targetPromile: z.number().min(0).max(1).default(0),
  weeklyAlcoholLimitGrams: z.number().positive().nullable(),
  soberDaysTargetPerWeek: z.number().int().min(0).max(7).nullable(),
})
export type UserProfile = z.infer<typeof userProfileSchema>

export const scenarioItemSchema = z.object({
  volumeMl: z.number().int().positive(),
  abvPercent: z.number().min(0).max(100),
  offsetMinutes: z.number().int().min(0),
})
export type ScenarioItem = z.infer<typeof scenarioItemSchema>

export const scenarioSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(60),
  assumedWeightKg: z.number().positive().nullable(),
  assumedEliminationRate: z.number().min(0.1).max(0.2).nullable(),
  items: z.array(scenarioItemSchema).min(1),
  createdAt: timestampSchema,
})
export type Scenario = z.infer<typeof scenarioSchema>
