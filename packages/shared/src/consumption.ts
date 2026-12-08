// Autor: Tým / Společné
// Požadavky a odpovědi modulů katalogu, evidence a profilu.

import { z } from 'zod'
import {
  consumptionEntrySchema,
  drinkCatalogItemSchema,
  drinkingSessionSchema,
  timestampSchema,
  userProfileSchema,
} from './entities'
import { estimationSchema } from './estimation'

export const catalogListSchema = z.object({
  items: z.array(drinkCatalogItemSchema),
})
export type CatalogList = z.infer<typeof catalogListSchema>

export const catalogItemInputShape = {
  name: z.string().min(1).max(80),
  volumeMl: z.number().int().positive(),
  abvPercent: z.number().min(0).max(100),
  iconKey: z.string().min(1).max(40),
  isFavorite: z.boolean().optional(),
}

// `iconKey` je jen vizuální štítek — klient ho nemusí řešit, server doplní výchozí.
export const createCatalogItemRequestSchema = z.object({
  ...catalogItemInputShape,
  iconKey: catalogItemInputShape.iconKey.default('drink'),
})
export type CreateCatalogItemRequest = z.infer<typeof createCatalogItemRequestSchema>

export const updateCatalogItemRequestSchema = z.object(catalogItemInputShape).partial()
export type UpdateCatalogItemRequest = z.infer<typeof updateCatalogItemRequestSchema>

export const catalogItemResponseSchema = z.object({
  item: drinkCatalogItemSchema,
})
export type CatalogItemResponse = z.infer<typeof catalogItemResponseSchema>

export const catalogDeletionResponseSchema = z.object({
  deletedId: z.uuid(),
})
export type CatalogDeletionResponse = z.infer<typeof catalogDeletionResponseSchema>

export const createEntryRequestSchema = z.object({
  catalogItemId: z.uuid().nullable().optional(),
  label: z.string().min(1).max(80).optional(),
  volumeMl: z.number().int().positive().optional(),
  abvPercent: z.number().min(0).max(100).optional(),
  consumedAt: timestampSchema.optional(),
  note: z.string().max(280).nullable().optional(),
})
export type CreateEntryRequest = z.infer<typeof createEntryRequestSchema>

export const updateEntryRequestSchema = z.object({
  label: z.string().min(1).max(80).optional(),
  volumeMl: z.number().int().positive().optional(),
  abvPercent: z.number().min(0).max(100).optional(),
  consumedAt: timestampSchema.optional(),
  note: z.string().max(280).nullable().optional(),
})
export type UpdateEntryRequest = z.infer<typeof updateEntryRequestSchema>

// Mutace záznamu vrací celý agregát, aby klient nemusel dotazovat znovu.
export const entryMutationResponseSchema = z.object({
  entry: consumptionEntrySchema,
  session: drinkingSessionSchema,
  estimation: estimationSchema,
})
export type EntryMutationResponse = z.infer<typeof entryMutationResponseSchema>

export const entryDeletionResponseSchema = z.object({
  deletedId: z.uuid(),
  estimation: estimationSchema,
})
export type EntryDeletionResponse = z.infer<typeof entryDeletionResponseSchema>

export const profileResponseSchema = z.object({
  profile: userProfileSchema,
})
export type ProfileResponse = z.infer<typeof profileResponseSchema>

export const updateProfileRequestSchema = z.object({
  weightKg: z.number().positive().optional(),
  sex: z.enum(['m', 'f', 'x']).optional(),
  age: z.number().int().min(18).max(120).optional(),
  eliminationRatePerHour: z.number().min(0.1).max(0.2).optional(),
  absorptionMinutes: z.number().int().min(10).max(120).optional(),
  targetPromile: z.number().min(0).max(1).optional(),
  weeklyAlcoholLimitGrams: z.number().positive().nullable().optional(),
  soberDaysTargetPerWeek: z.number().int().min(0).max(7).nullable().optional(),
})
export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>
