// Autor: Tým / Společné
// Aplikační služba odhadu: spojuje evidenci a profil s doménovým jádrem.

import type { Database as SqliteDatabase } from 'better-sqlite3'
import type {
  ActiveSessionEstimate,
  ConsumptionEntry,
  Estimation,
  ScenarioItem,
  Simulation,
  UserProfile,
} from '@sobrio/shared'
import type { Dose, Metabolism } from '../domain/bac'
import { caloriesForGrams, ethanolGrams } from '../domain/alcohol'
import { computeEstimation } from '../domain/estimation'
import { getActiveSession, getProfile, listEntries, listSessionEntries } from '../db/store'

export function dosesFromEntries(entries: readonly ConsumptionEntry[]): Dose[] {
  return entries.map((entry) => ({ at: Date.parse(entry.consumedAt), grams: ethanolGrams(entry) }))
}

/** Plánované dávky scénáře jsou relativní k okamžiku výpočtu. */
export function dosesFromScenario(items: readonly ScenarioItem[], at: number): Dose[] {
  return items.map((item) => ({
    at: at + item.offsetMinutes * 60_000,
    grams: ethanolGrams(item),
  }))
}

export function metabolismOf(profile: UserProfile): Metabolism {
  return {
    weightKg: profile.weightKg,
    sex: profile.sex,
    eliminationRatePerHour: profile.eliminationRatePerHour,
    absorptionMinutes: profile.absorptionMinutes,
  }
}

/** Souhrn aktivní seance pro kartu odhadu; `null`, když žádná neběží. */
export function activeSessionEstimate(db: SqliteDatabase): ActiveSessionEstimate | null {
  const session = getActiveSession(db)
  if (!session) return null
  const entries = listSessionEntries(db, session.id)
  const grams = entries.reduce((sum, entry) => sum + ethanolGrams(entry), 0)
  return {
    id: session.id,
    startedAt: session.startedAt,
    drinks: entries.length,
    grams,
    calories: caloriesForGrams(grams),
  }
}

export type EstimationOptions = {
  /** Okamžik výpočtu v ISO 8601; výchozí je teď. */
  at?: string
  historyHours?: number
  horizonHours?: number
}

export function estimateFromDatabase(
  db: SqliteDatabase,
  options: EstimationOptions = {},
): Estimation {
  const profile = getProfile(db)
  return computeEstimation({
    doses: dosesFromEntries(listEntries(db)),
    metabolism: metabolismOf(profile),
    targetPromile: profile.targetPromile,
    at: options.at === undefined ? Date.now() : Date.parse(options.at),
    historyHours: options.historyHours,
    horizonHours: options.horizonHours,
    activeSession: activeSessionEstimate(db),
  })
}

export type SimulationInput = {
  at?: string
  items: readonly ScenarioItem[]
  assumedWeightKg: number | null
  assumedEliminationRate: number | null
  absorptionMinutes: number | null
  targetPromile: number | null
  historyHours: number | null
  horizonHours: number | null
}

/**
 * What-if: reálná evidence doplněná plánovanými dávkami. Předpoklady scénáře
 * přepisují profil jen pro tento výpočet, uložená data zůstávají nedotčená.
 */
export function simulateScenario(db: SqliteDatabase, input: SimulationInput): Simulation {
  const profile = getProfile(db)
  const at = input.at === undefined ? Date.now() : Date.parse(input.at)
  const historyHours = input.historyHours ?? undefined
  const horizonHours = input.horizonHours ?? undefined

  const baseline = computeEstimation({
    doses: dosesFromEntries(listEntries(db)),
    metabolism: metabolismOf(profile),
    targetPromile: profile.targetPromile,
    at,
    historyHours,
    horizonHours,
    activeSession: activeSessionEstimate(db),
  })

  const metabolism: Metabolism = {
    ...metabolismOf(profile),
    weightKg: input.assumedWeightKg ?? profile.weightKg,
    eliminationRatePerHour: input.assumedEliminationRate ?? profile.eliminationRatePerHour,
    absorptionMinutes: input.absorptionMinutes ?? profile.absorptionMinutes,
  }
  const targetPromile = input.targetPromile ?? profile.targetPromile

  const scenario = computeEstimation({
    doses: [...dosesFromEntries(listEntries(db)), ...dosesFromScenario(input.items, at)],
    metabolism,
    targetPromile,
    at,
    historyHours,
    horizonHours,
    activeSession: activeSessionEstimate(db),
  })

  return {
    at: new Date(at).toISOString(),
    baseline,
    scenario,
    delta: {
      promile: scenario.promile - baseline.promile,
      peakPromile: scenario.peakPromile - baseline.peakPromile,
      minutesUntilSober:
        scenario.minutesUntilSober === null || baseline.minutesUntilSober === null
          ? null
          : scenario.minutesUntilSober - baseline.minutesUntilSober,
      soberAt: scenario.soberAt,
    },
  }
}
