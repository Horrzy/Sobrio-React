// Autor: Tým / Společné
// Kontrakt odhadu promile: aktuální stav, křivka a what-if simulace.

import { z } from 'zod'
import { alcoholBandIdSchema } from './bands'
import { scenarioItemSchema, timestampSchema } from './entities'

export const curvePointSchema = z.object({
  at: timestampSchema,
  promile: z.number().nonnegative(),
})
export type CurvePoint = z.infer<typeof curvePointSchema>

export const activeSessionEstimateSchema = z.object({
  id: z.uuid(),
  startedAt: timestampSchema,
  drinks: z.number().int().nonnegative(),
  grams: z.number().nonnegative(),
  calories: z.number().nonnegative(),
})
export type ActiveSessionEstimate = z.infer<typeof activeSessionEstimateSchema>

export const estimationSchema = z.object({
  at: timestampSchema,
  from: timestampSchema,
  to: timestampSchema,
  historyHours: z.number().nonnegative(),
  horizonHours: z.number().positive(),
  promile: z.number().nonnegative(),
  peakPromile: z.number().nonnegative(),
  band: alcoholBandIdSchema,
  targetPromile: z.number().nonnegative(),
  soberAt: timestampSchema.nullable(),
  minutesUntilSober: z.number().int().nonnegative().nullable(),
  curve: z.array(curvePointSchema),
  activeSession: activeSessionEstimateSchema.nullable(),
})
export type Estimation = z.infer<typeof estimationSchema>

export const estimationQuerySchema = z.object({
  at: timestampSchema.optional(),
  historyHours: z.coerce.number().nonnegative().optional(),
  horizonHours: z.coerce.number().positive().optional(),
})
export type EstimationQuery = z.infer<typeof estimationQuerySchema>

export const simulationRequestSchema = z.object({
  at: timestampSchema.optional(),
  items: z.array(scenarioItemSchema).min(1),
  assumedWeightKg: z.number().positive().nullable().optional(),
  assumedEliminationRate: z.number().min(0.1).max(0.2).nullable().optional(),
  absorptionMinutes: z.number().int().min(10).max(120).nullable().optional(),
  targetPromile: z.number().min(0).max(1).nullable().optional(),
  historyHours: z.number().nonnegative().nullable().optional(),
  horizonHours: z.number().positive().nullable().optional(),
})
export type SimulationRequest = z.infer<typeof simulationRequestSchema>

export const simulationDeltaSchema = z.object({
  promile: z.number(),
  peakPromile: z.number(),
  minutesUntilSober: z.number().int().nullable(),
  soberAt: timestampSchema.nullable(),
})
export type SimulationDelta = z.infer<typeof simulationDeltaSchema>

export const simulationSchema = z.object({
  at: timestampSchema,
  baseline: estimationSchema,
  scenario: estimationSchema,
  delta: simulationDeltaSchema,
})
export type Simulation = z.infer<typeof simulationSchema>
