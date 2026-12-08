// Autor: Tým / Společné
// Statistiky spotřeby: denní rozpad, týdenní agregace a plnění limitů.

import type { FastifyInstance } from 'fastify'
import {
  weeklyStatsQuerySchema,
  type ConsumptionEntry,
  type StatsSummary,
  type WeeklyStats,
} from '@sobrio/shared'
import {
  buildStatsIndex,
  DEFAULT_STATS_DAYS,
  MAX_STATS_DAYS,
  statsSummary,
  weeklyStats,
  type StatsEntry,
} from '../domain/stats'
import { resolveTimeZone } from '../domain/time'
import { ethanolGrams } from '../domain/alcohol'
import { countSessions, getProfile, listEntries } from '../db/store'
import type { RouteContext } from '../context'

const DAY_MS = 86_400_000

function statsEntries(entries: readonly ConsumptionEntry[]): StatsEntry[] {
  return entries.map((entry) => ({
    at: Date.parse(entry.consumedAt),
    grams: ethanolGrams(entry),
  }))
}

export function statsRoutes(app: FastifyInstance, context: RouteContext) {
  const { db } = context

  app.get('/api/stats/weekly', async (request): Promise<WeeklyStats> => {
    const query = weeklyStatsQuerySchema.parse(request.query)
    const timeZone = resolveTimeZone()
    const to = query.to === undefined ? Date.now() : Date.parse(query.to)
    const from =
      query.from === undefined
        ? to - DEFAULT_STATS_DAYS * DAY_MS
        : Math.max(Date.parse(query.from), to - MAX_STATS_DAYS * DAY_MS)

    const index = buildStatsIndex(statsEntries(listEntries(db)))
    return weeklyStats(index, from, to, getProfile(db), timeZone)
  })

  app.get('/api/stats/summary', async (): Promise<StatsSummary> => {
    const timeZone = resolveTimeZone()
    const index = buildStatsIndex(statsEntries(listEntries(db)))
    return statsSummary(index, countSessions(db), getProfile(db), Date.now(), timeZone)
  })
}
