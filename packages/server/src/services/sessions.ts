// Autor: Tým / Společné
// Souhrn a detail seance — součty z evidence a špička promile v okně seance.

import type { Database as SqliteDatabase } from 'better-sqlite3'
import type {
  DrinkingSession,
  Estimation,
  SessionDetail,
  SessionSummary,
} from '@sobrio/shared'
import { MAX_HISTORY_HOURS } from '@sobrio/shared'
import { caloriesForGrams, ethanolGrams } from '../domain/alcohol'
import { buildBacCurve, MINUTE_MS } from '../domain/bac'
import { computeEstimation } from '../domain/estimation'
import { getProfile, listEntries, listSessionEntries } from '../db/store'
import {
  activeSessionEstimate,
  dosesFromEntries,
  metabolismOf,
} from './estimation'

/** Špička za okno seance: od `startedAt` do `endedAt` (u běžící seance do `now`). */
export function sessionSummary(
  db: SqliteDatabase,
  session: DrinkingSession,
  now = Date.now(),
): SessionSummary {
  const entries = listSessionEntries(db, session.id)
  const grams = entries.reduce((sum, entry) => sum + ethanolGrams(entry), 0)
  const from = Date.parse(session.startedAt)
  const to = Math.max(session.endedAt === null ? now : Date.parse(session.endedAt), from + MINUTE_MS)

  const curve = buildBacCurve({
    doses: dosesFromEntries(listEntries(db)),
    metabolism: metabolismOf(getProfile(db)),
    from,
    to,
    searchUntil: to,
  })

  return {
    session,
    drinks: entries.length,
    grams,
    calories: caloriesForGrams(grams),
    peakPromile: curve.peak.promile,
  }
}

/** Detail dopočítá odhad k okamžiku konce seance (u běžící seance k `now`). */
export function sessionDetail(
  db: SqliteDatabase,
  session: DrinkingSession,
  now = Date.now(),
): SessionDetail {
  const profile = getProfile(db)
  const at = session.endedAt === null ? now : Date.parse(session.endedAt)
  const historyHours = Math.min(
    MAX_HISTORY_HOURS,
    Math.max(0, (at - Date.parse(session.startedAt)) / 3_600_000),
  )

  const estimation: Estimation = computeEstimation({
    doses: dosesFromEntries(listEntries(db)),
    metabolism: metabolismOf(profile),
    targetPromile: profile.targetPromile,
    at,
    historyHours,
    activeSession: session.endedAt === null ? activeSessionEstimate(db) : null,
  })

  return {
    summary: sessionSummary(db, session, now),
    entries: listSessionEntries(db, session.id),
    estimation,
  }
}
