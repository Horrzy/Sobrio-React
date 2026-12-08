// Autor: Tým / Společné
// Sestavení odhadu z evidence a profilu — jediná cesta, kterou vzniká `Estimation`.

import {
  bandForPromile,
  DEFAULT_HISTORY_HOURS,
  DEFAULT_HORIZON_HOURS,
  MAX_HISTORY_HOURS,
  MAX_HORIZON_HOURS,
  SOBER_SEARCH_LIMIT_HOURS,
  type ActiveSessionEstimate,
  type Estimation,
  type UserProfile,
} from '@sobrio/shared'
import { buildBacCurve, minutesUntilAtMost, MINUTE_MS, type Dose } from './bac'

export type EstimationInput = {
  doses: readonly Dose[]
  metabolism: Pick<UserProfile, 'weightKg' | 'sex' | 'eliminationRatePerHour' | 'absorptionMinutes'>
  targetPromile: number
  /** Okamžik výpočtu „teď“ v milisekundách. */
  at: number
  historyHours?: number
  horizonHours?: number
  activeSession?: ActiveSessionEstimate | null
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value))

export function computeEstimation(input: EstimationInput): Estimation {
  const { metabolism, targetPromile, at } = input
  const historyHours = clamp(input.historyHours ?? DEFAULT_HISTORY_HOURS, 0, MAX_HISTORY_HOURS)
  const horizonHours = clamp(input.horizonHours ?? DEFAULT_HORIZON_HOURS, 1 / 60, MAX_HORIZON_HOURS)
  const from = at - historyHours * 3_600_000
  const to = at + horizonHours * 3_600_000

  const curve = buildBacCurve({
    doses: input.doses,
    metabolism,
    from,
    to,
    searchUntil: at + SOBER_SEARCH_LIMIT_HOURS * 3_600_000,
  })

  const minutesUntilSober = minutesUntilAtMost(curve, at, targetPromile, SOBER_SEARCH_LIMIT_HOURS)
  const promile = curve.promileAt(at)

  return {
    at: new Date(at).toISOString(),
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    historyHours,
    horizonHours,
    promile,
    peakPromile: curve.peak.promile,
    band: bandForPromile(promile).id,
    targetPromile,
    soberAt:
      minutesUntilSober === null ? null : new Date(at + minutesUntilSober * MINUTE_MS).toISOString(),
    minutesUntilSober,
    curve: curve.points.map((point) => ({
      at: new Date(point.at).toISOString(),
      promile: point.promile,
    })),
    activeSession: input.activeSession ?? null,
  }
}
