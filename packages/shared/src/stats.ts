// Autor: Tým / Společné
// Statistiky spotřeby: denní rozpad, týdenní agregace a plnění limitů.

import { z } from 'zod'
import { timestampSchema } from './entities'

export const dayStatSchema = z.object({
  /** Lokální datum ve tvaru YYYY-MM-DD. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  grams: z.number().nonnegative(),
  calories: z.number().nonnegative(),
  drinks: z.number().int().nonnegative(),
  sober: z.boolean(),
})
export type DayStat = z.infer<typeof dayStatSchema>

export const trendDirectionSchema = z.enum(['up', 'down', 'flat'])
export type TrendDirection = z.infer<typeof trendDirectionSchema>

export const weeklyBucketSchema = z.object({
  /** Pondělí daného ISO týdne ve tvaru YYYY-MM-DD. */
  weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isoWeek: z.number().int().min(1).max(53),
  isoYear: z.number().int(),
  from: timestampSchema,
  to: timestampSchema,
  grams: z.number().nonnegative(),
  calories: z.number().nonnegative(),
  drinks: z.number().int().nonnegative(),
  drinkingDays: z.number().int().nonnegative(),
  soberDays: z.number().int().nonnegative(),
  weeklyLimitGrams: z.number().positive().nullable(),
  limitUsagePercent: z.number().nonnegative().nullable(),
  limitExceeded: z.boolean().nullable(),
  soberDaysTarget: z.number().int().min(0).max(7).nullable(),
  soberDaysTargetMet: z.boolean().nullable(),
  trend: z.object({
    direction: trendDirectionSchema,
    gramsDelta: z.number(),
    drinksDelta: z.number().int(),
    previousGrams: z.number().nonnegative(),
    previousDrinks: z.number().int().nonnegative(),
  }),
})
export type WeeklyBucket = z.infer<typeof weeklyBucketSchema>

export const weeklyStatsSchema = z.object({
  from: timestampSchema,
  to: timestampSchema,
  timeZone: z.string(),
  days: z.array(dayStatSchema),
  weeks: z.array(weeklyBucketSchema),
  totals: z.object({
    grams: z.number().nonnegative(),
    calories: z.number().nonnegative(),
    drinks: z.number().int().nonnegative(),
    drinkingDays: z.number().int().nonnegative(),
    soberDays: z.number().int().nonnegative(),
  }),
})
export type WeeklyStats = z.infer<typeof weeklyStatsSchema>

export const weeklyStatsQuerySchema = z.object({
  from: timestampSchema.optional(),
  to: timestampSchema.optional(),
})
export type WeeklyStatsQuery = z.infer<typeof weeklyStatsQuerySchema>

export const statsSummarySchema = z.object({
  timeZone: z.string(),
  firstEntryAt: timestampSchema.nullable(),
  totals: z.object({
    grams: z.number().nonnegative(),
    calories: z.number().nonnegative(),
    drinks: z.number().int().nonnegative(),
    sessions: z.number().int().nonnegative(),
    drinkingDays: z.number().int().nonnegative(),
  }),
  averages: z.object({
    gramsPerWeek: z.number().nonnegative(),
    drinksPerWeek: z.number().nonnegative(),
    gramsPerDrinkingDay: z.number().nonnegative(),
  }),
  currentWeek: weeklyBucketSchema,
  recentWeeks: z.array(weeklyBucketSchema),
  streaks: z.object({
    soberDays: z.number().int().nonnegative(),
    drinkingDays: z.number().int().nonnegative(),
  }),
})
export type StatsSummary = z.infer<typeof statsSummarySchema>
